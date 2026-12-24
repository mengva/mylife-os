import { afterEach, describe, expect, it } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ toAvatarUrl }, { MediaStorage }] = await Promise.all([import("./media.avatar"), import("./media.storage")]);

const { patch, restore } = createPatcher();
afterEach(restore);

describe("toAvatarUrl", () => {
    it("prefers the uploaded image, sized for where it is shown", () => {
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);
        expect(toAvatarUrl({ avatar: "https://old.example/a.png", avatarAsset: { storageKey: "app/avatars/u/a" } }, 128)).toBe("img:app/avatars/u/a:128");
    });

    it("falls back to the legacy URL, then to null", () => {
        expect(toAvatarUrl({ avatar: "https://old.example/a.png", avatarAsset: null }, 128)).toBe("https://old.example/a.png");
        expect(toAvatarUrl({ avatar: null, avatarAsset: null }, 128)).toBeNull();
        expect(toAvatarUrl(null, 128)).toBeNull();
    });
});
