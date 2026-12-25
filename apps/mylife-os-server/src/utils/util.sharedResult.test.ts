import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "./util.testHelpers";
import { shareResult } from "./util.sharedResult";

const { patch, restore } = createPatcher();
afterEach(restore);

const setClock = (ms: number) => patch(performance, "now", () => ms);

describe("shareResult", () => {
    it("loads once for calls at the same time and shortly after", async () => {
        setClock(0);
        let count = 0;
        const load = mock(async () => ++count);
        const get = shareResult(load, 2_000);
        expect(await Promise.all([get(), get(), get()])).toEqual([1, 1, 1]);
        setClock(1_999);
        expect(await get()).toBe(1);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it("loads again when the result is too old", async () => {
        setClock(0);
        let count = 0;
        const get = shareResult(async () => ++count, 2_000);
        await get();
        setClock(2_000);
        expect(await get()).toBe(2);
    });

    it("does not keep an error", async () => {
        let count = 0;
        const get = shareResult(async () => {
            if (++count === 1) throw new Error("down");
            return count;
        }, 2_000);
        expect(await errorOf(get())).toMatchObject({ message: "down" });
        expect(await get()).toBe(2);
    });
});
