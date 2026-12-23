// Test helpers for the trash handlers (not a test file itself).

type Answer = (args: Record<string, unknown>) => unknown;

/**
 * A fake database client that records every call ("model.method", args) and answers from `answers`.
 * Unanswered reads find nothing; writes succeed.
 */
export const fakeDb = (answers: Record<string, Answer> = {}) => {
    const calls: [string, Record<string, unknown>][] = [];
    const db = new Proxy(
        {},
        {
            get: (_target, model: string) =>
                new Proxy(
                    {},
                    {
                        get: (_inner, method: string) => async (args: Record<string, unknown>) => {
                            const name = `${model}.${method}`;
                            calls.push([name, args]);
                            if (answers[name]) return answers[name](args);
                            if (method === "findMany") return [];
                            if (method === "count") return 0;
                            if (method.startsWith("find")) return null;
                            return {};
                        },
                    }
                ),
        }
    );
    const names = () => calls.map(([name]) => name);
    const writes = () => names().filter((name) => !/\.(find|count|aggregate)/.test(name));
    const args = (name: string) => calls.filter(([n]) => n === name).map(([, a]) => a);
    return { db: db as never, calls, names, writes, args };
};

export const errorOf = async (promise: Promise<unknown>) => {
    try {
        await promise;
        return null;
    } catch (error) {
        return error as { code?: string; message?: string };
    }
};
