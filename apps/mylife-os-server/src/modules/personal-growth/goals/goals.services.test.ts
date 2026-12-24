import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ GoalsServices: Goals, resolveGoalState }, { GoalsRepository: Repo }, { TrashServices }] = await Promise.all([
    import("./goals.services"),
    import("./goals.repository"),
    import("@/server/modules/settings/trash/trash.services"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const DB = { db: true };
const at = new Date("2026-12-01T00:00:00.000Z");
const earlier = new Date("2026-11-20T08:00:00.000Z");

const goal = (extra: Record<string, unknown> = {}) => ({
    id: "g1", userId: USER, title: "Run 10 km", description: null, status: "IN_PROGRESS", startDate: null, targetDate: null,
    completedAt: null, progress: 40, createdAt: at, updatedAt: at, ...extra,
});

const { patch, restore } = createPatcher();

/** Repo.transaction runs the handler with DB; writes echo their data back as a goal. */
const goalWrites = () => {
    patch(Repo, "transaction", async (handler: (db: unknown) => unknown) => handler(DB));
    type Goal = ReturnType<typeof goal>;
    // Typed with the db client the service passes as the last argument.
    const create = mock<(data: Record<string, unknown>, db?: unknown) => Promise<Goal>>(async (data) => goal({ ...data, id: "g1" }));
    const update = mock<(id: string, data: Record<string, unknown>, db?: unknown) => Promise<Goal>>(async (id, data) => goal({ ...data, id }));
    const createLog = mock(async () => ({}));
    patch(Repo, "create", create);
    patch(Repo, "update", update);
    patch(Repo, "createLog", createLog);
    return { create, update, createLog };
};

afterEach(restore);

describe("resolveGoalState", () => {
    it("starts a goal as soon as it has progress", () => {
        expect(resolveGoalState("NOT_STARTED", 10, null)).toEqual({ status: "IN_PROGRESS", progress: 10, completedAt: null });
        expect(resolveGoalState("NOT_STARTED", 0, null).status).toBe("NOT_STARTED");
    });

    it("completes at 100% and sets the completion time", () => {
        const state = resolveGoalState("IN_PROGRESS", 100, null);
        expect(state.status).toBe("COMPLETED");
        expect(state.completedAt).toBeInstanceOf(Date);
    });

    it("moves progress to 100% when the user marks a goal completed", () => {
        expect(resolveGoalState("COMPLETED", 60, { status: "IN_PROGRESS", completedAt: null })).toMatchObject({
            status: "COMPLETED",
            progress: 100,
        });
    });

    it("sends a completed goal back to in progress when progress drops below 100%", () => {
        expect(resolveGoalState("COMPLETED", 80, { status: "COMPLETED", completedAt: earlier })).toEqual({
            status: "IN_PROGRESS",
            progress: 80,
            completedAt: null,
        });
    });

    it("keeps the first completion time while the goal stays completed", () => {
        expect(resolveGoalState("COMPLETED", 100, { status: "COMPLETED", completedAt: earlier }).completedAt).toBe(earlier);
    });

    it("never changes a cancelled goal, whatever the progress", () => {
        expect(resolveGoalState("CANCELLED", 100, null)).toEqual({ status: "CANCELLED", progress: 100, completedAt: null });
    });
});

describe("goals: create and update", () => {
    it("logs the starting progress of a new goal", async () => {
        const { create, createLog } = goalWrites();

        const dto = await Goals.create(actor, { title: "Read 12 books", status: "NOT_STARTED", progress: 25, description: "  " } as never);

        expect(create.mock.calls[0]).toEqual([expect.objectContaining({ userId: USER, status: "IN_PROGRESS", progress: 25, description: null }), DB]);
        expect(createLog).toHaveBeenCalledWith({ goalId: "g1", previousProgress: 0, progress: 25, status: "IN_PROGRESS" }, DB);
        expect(dto.status).toBe("IN_PROGRESS");
    });

    it("writes no log for a new goal at 0%", async () => {
        const { createLog } = goalWrites();

        await Goals.create(actor, { title: "Learn Lao script", status: "NOT_STARTED", progress: 0 } as never);

        expect(createLog).not.toHaveBeenCalled();
    });

    it("logs only when an edit changes the progress", async () => {
        const { createLog } = goalWrites();
        patch(Repo, "findById", async () => goal());

        await Goals.update(actor, { id: "g1", title: "Run 12 km", status: "IN_PROGRESS", progress: 40 } as never);
        expect(createLog).not.toHaveBeenCalled();

        await Goals.update(actor, { id: "g1", title: "Run 12 km", status: "IN_PROGRESS", progress: 70 } as never);
        expect(createLog).toHaveBeenCalledWith({ goalId: "g1", previousProgress: 40, progress: 70, status: "IN_PROGRESS" }, DB);
    });

    it("is NOT_FOUND when the goal is not the caller's", async () => {
        const { update } = goalWrites();
        const findById = mock(async () => null);
        patch(Repo, "findById", findById);

        expect((await errorOf(Goals.update(actor, { id: "g9", title: "x", status: "IN_PROGRESS", progress: 1 } as never)))?.code).toBe("NOT_FOUND");
        expect(findById).toHaveBeenCalledWith(USER, "g9", DB);
        expect(update).not.toHaveBeenCalled();
    });
});

describe("goals: progress updates", () => {
    it("records the old and new progress with the note, and completes at 100%", async () => {
        const { update, createLog } = goalWrites();
        patch(Repo, "findById", async () => goal());

        const dto = await Goals.updateProgress(actor, { id: "g1", progress: 100, note: " finished! " } as never);

        expect(update.mock.calls[0]?.[1]).toMatchObject({ status: "COMPLETED", progress: 100 });
        expect(createLog).toHaveBeenCalledWith(
            { goalId: "g1", previousProgress: 40, progress: 100, status: "COMPLETED", note: "finished!" },
            DB
        );
        expect(dto.status).toBe("COMPLETED");
    });

    it("does nothing when neither the progress nor a note is new", async () => {
        const { update, createLog } = goalWrites();
        patch(Repo, "findById", async () => goal());

        const dto = await Goals.updateProgress(actor, { id: "g1", progress: 40, note: "   " } as never);

        expect(update).not.toHaveBeenCalled();
        expect(createLog).not.toHaveBeenCalled();
        expect(dto.progress).toBe(40);
    });

    it("keeps a cancelled goal cancelled when progress is logged", async () => {
        const { update } = goalWrites();
        patch(Repo, "findById", async () => goal({ status: "CANCELLED" }));

        await Goals.updateProgress(actor, { id: "g1", progress: 100 } as never);

        expect(update.mock.calls[0]?.[1]).toMatchObject({ status: "CANCELLED", completedAt: null });
    });
});

describe("goals: delete", () => {
    it("moves the goal to the trash, or is NOT_FOUND when it is not the caller's", async () => {
        const trash = mock(async (_user: string, _entity: string, id: string) => (id === "g1" ? "trash-1" : null));
        patch(TrashServices, "trash", trash);

        expect(await Goals.remove(actor, "g1")).toEqual({ id: "g1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(USER, "goal", "g1");
        expect((await errorOf(Goals.remove(actor, "g9")))?.code).toBe("NOT_FOUND");
    });
});
