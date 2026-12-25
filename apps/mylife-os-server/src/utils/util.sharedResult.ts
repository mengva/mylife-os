/**
 * Runs `load` at most once per `ttlMs`: calls that arrive while it runs, or shortly after,
 * get the same result. A failed load is not kept, so the next call tries again.
 */
export const shareResult = <T>(load: () => Promise<T>, ttlMs: number): (() => Promise<T>) => {
    let running: Promise<T> | null = null;
    let last: { value: T; at: number } | null = null;

    return () => {
        if (last && performance.now() - last.at < ttlMs) return Promise.resolve(last.value);
        running ??= load()
            .then((value) => {
                last = { value, at: performance.now() };
                return value;
            })
            .finally(() => {
                running = null;
            });
        return running;
    };
};
