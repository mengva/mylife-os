import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import {
    DEFAULT_CURRENCY_CODE,
    type ZodValidationAddSavingsContribution,
    type ZodValidationCreateSavingsGoal,
    type ZodValidationDeleteSavingsContribution,
    type ZodValidationDeleteSavingsGoal,
    type ZodValidationGetSavingsGoal,
    type ZodValidationListSavingsGoals,
    type ZodValidationUpdateSavingsGoal,
} from "@workspace/shared/schema/finance";
import {
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    optionalDateOnly,
    requireCurrencyAmounts,
    requireOfferedCurrency,
    sumAmounts,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    totalsByCurrency,
    type DecimalAmount,
    type FinanceActor,
} from "../finance.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceSavingsRepository as Repo, type SavingsGoalRow } from "./savings.repository";
import type { SavingsContributionDto, SavingsGoalDetailDto, SavingsGoalDto, SavingsSummaryDto } from "./savings.type";

const toGoalDto = (row: SavingsGoalRow, saved: number): SavingsGoalDto => {
    const target = toNumberAmount(row.targetAmount);
    return {
        id: row.id,
        title: row.title,
        description: row.description,
        currencyCode: row.currencyCode,
        targetAmount: target,
        targetDate: toDateOnly(row.targetDate),
        isCompleted: row.isCompleted,
        savedAmount: saved,
        contributionCount: row._count.contributions,
        progress: target > 0 ? Math.max(0, Math.min(100, Math.round((saved / target) * 100))) : 0,
        createdAt: row.createdAt.toISOString(),
    };
};

export class FinanceSavingsServices {
    static async list(actor: FinanceActor, input: ZodValidationListSavingsGoals): Promise<SavingsSummaryDto> {
        const [rows, sums] = await Promise.all([
            Repo.findGoals(actor.userId, input.includeCompleted ?? true),
            Repo.sumByGoal(actor.userId),
        ]);
        const savedByGoal = new Map(sums.map((s) => [s.savingsGoalId, toNumberAmount(s._sum.amount)]));
        const goals = rows.map((row) => toGoalDto(row, savedByGoal.get(row.id) ?? 0));
        return {
            goals,
            totals: totalsByCurrency(goals, (rows) => ({
                saved: sumAmounts(rows.map((g) => g.savedAmount)),
                target: sumAmounts(rows.map((g) => g.targetAmount)),
            })),
            completedCount: goals.filter((g) => g.isCompleted).length,
        };
    }

    private static async requireGoal(actor: FinanceActor, savingsGoalId: string, db?: Prisma.TransactionClient) {
        const goal = await Repo.findGoal(actor.userId, savingsGoalId, db);
        if (!goal) return financeError(actor, "savingsGoalNotFound", "NOT_FOUND");
        return goal;
    }

    static async get(actor: FinanceActor, input: ZodValidationGetSavingsGoal): Promise<SavingsGoalDetailDto> {
        const goal = await this.requireGoal(actor, input.savingsGoalId);
        const contributions = await Repo.findContributions(goal.id);
        const saved = sumAmounts(contributions.map((c) => toNumberAmount(c.amount)));
        return {
            ...toGoalDto(goal, saved),
            contributions: contributions.map(
                (c): SavingsContributionDto => ({
                    id: c.id,
                    amount: toNumberAmount(c.amount),
                    note: c.note,
                    contributedAt: toDateOnly(c.contributedAt) ?? "",
                })
            ),
        };
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateSavingsGoal): Promise<SavingsGoalDto> {
        const currencyCode = input.currencyCode ?? DEFAULT_CURRENCY_CODE;
        requireCurrencyAmounts(actor, currencyCode, [input.targetAmount]);
        const row = await Repo.createGoal({
            userId: actor.userId,
            title: input.title,
            description: emptyToNull(input.description) ?? null,
            currencyCode,
            targetAmount: toDecimalAmount(input.targetAmount),
            targetDate: optionalDateOnly(input.targetDate) ?? null,
        });
        return toGoalDto(row, 0);
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateSavingsGoal): Promise<SavingsGoalDto> {
        const goal = await this.requireGoal(actor, input.savingsGoalId);
        const currencyCode = input.currencyCode ?? goal.currencyCode;
        if (currencyCode !== goal.currencyCode) {
            requireOfferedCurrency(actor, currencyCode);
            // Contributions are in the currency of the goal: changing it would change what they are worth.
            if (goal._count.contributions > 0) return financeError(actor, "savingsCurrencyLocked", "CONFLICT");
        }
        requireCurrencyAmounts(actor, currencyCode, [input.targetAmount ?? toNumberAmount(goal.targetAmount)]);
        const row = await Repo.updateGoal(goal.id, {
            title: input.title,
            description: emptyToNull(input.description),
            currencyCode: input.currencyCode,
            targetAmount: input.targetAmount === undefined ? undefined : toDecimalAmount(input.targetAmount),
            targetDate: optionalDateOnly(input.targetDate),
            isCompleted: input.isCompleted,
        });
        return toGoalDto(row, toNumberAmount(await Repo.sumForGoal(goal.id)));
    }

    /** Moves the goal to the trash with its contributions. `trashItemId` lets the client offer "Undo". */
    static async remove(
        actor: FinanceActor,
        input: ZodValidationDeleteSavingsGoal
    ): Promise<{ id: string; trashItemId: string }> {
        const goal = await this.requireGoal(actor, input.savingsGoalId);
        const trashItemId = await TrashServices.trash(actor.userId, "savingsGoal", goal.id);
        if (!trashItemId) return financeError(actor, "savingsGoalNotFound", "NOT_FOUND");
        return { id: goal.id, trashItemId };
    }

    /** Marks a goal completed when the target is reached, and open again when it drops below. */
    private static async syncCompletion(goalId: string, target: DecimalAmount, tx: Prisma.TransactionClient) {
        const saved = await Repo.sumForGoal(goalId, tx);
        await Repo.updateGoal(goalId, { isCompleted: saved.gte(target) }, tx);
    }

    static async addContribution(actor: FinanceActor, input: ZodValidationAddSavingsContribution): Promise<SavingsContributionDto> {
        return prisma.$transaction(async (tx) => {
            const goal = await this.requireGoal(actor, input.savingsGoalId, tx);
            requireCurrencyAmounts(actor, goal.currencyCode, [input.amount]);
            const amount = toDecimalAmount(input.amount);
            if (amount.lt(0)) {
                const saved = await Repo.sumForGoal(goal.id, tx);
                if (saved.plus(amount).lt(0)) return financeError(actor, "withdrawalExceedsSaved", "BAD_REQUEST");
            }
            const row = await Repo.createContribution(
                {
                    savingsGoalId: goal.id,
                    amount,
                    note: emptyToNull(input.note) ?? null,
                    contributedAt: dateOnlyToTimestamp(input.contributedAt),
                },
                tx
            );
            await this.syncCompletion(goal.id, goal.targetAmount, tx);
            return {
                id: row.id,
                amount: toNumberAmount(row.amount),
                note: row.note,
                contributedAt: toDateOnly(row.contributedAt) ?? "",
            };
        });
    }

    /** Moves the contribution to the trash, then updates the goal; `trashItemId` lets the client offer "Undo". */
    static async removeContribution(
        actor: FinanceActor,
        input: ZodValidationDeleteSavingsContribution
    ): Promise<{ id: string; trashItemId: string }> {
        const contribution = await Repo.findContribution(actor.userId, input.savingsContributionId);
        if (!contribution) return financeError(actor, "contributionNotFound", "NOT_FOUND");
        return prisma.$transaction(async (tx) => {
            const goal = await this.requireGoal(actor, contribution.savingsGoalId, tx);
            const trashItemId = await TrashServices.moveToTrash(tx, actor.userId, "savingsContribution", contribution.id);
            if (!trashItemId) return financeError(actor, "contributionNotFound", "NOT_FOUND");
            await this.syncCompletion(goal.id, goal.targetAmount, tx);
            return { id: contribution.id, trashItemId };
        });
    }
}
