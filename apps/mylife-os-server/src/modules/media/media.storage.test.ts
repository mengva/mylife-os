import { afterEach, describe, expect, it, mock } from "bun:test";
import { v2 as cloudinary } from "cloudinary";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload (fake Cloudinary keys); this loads the shared settings.
await import("@/server/config/config.env");

const { MediaStorage } = await import("./media.storage");

const { patch, restore } = createPatcher();
afterEach(restore);

describe("MediaStorage.signUpload", () => {
    it("signs exactly the upload parameters with the API secret (Cloudinary recomputes it)", () => {
        const { url, fields } = MediaStorage.signUpload("app/song-covers/u/a", "image", ["jpg", "png"]);
        expect(url).toBe("https://api.cloudinary.com/v1_1/test-cloud/image/upload");
        const { signature, api_key, ...signed } = fields;
        expect(signed).toMatchObject({ public_id: "app/song-covers/u/a", allowed_formats: "jpg,png", overwrite: "false" });
        expect(api_key).toBe(process.env.CLOUDINARY_API_KEY!);
        expect(signature).toBe(cloudinary.utils.api_sign_request(signed, process.env.CLOUDINARY_SECRET!));
        expect(Math.abs(Number(signed.timestamp) - Date.now() / 1000)).toBeLessThan(5);
    });
});

describe("MediaStorage.findResource", () => {
    it("returns the stored format, size and dimensions", async () => {
        patch(cloudinary.api, "resource", async () => ({ format: "JPG", bytes: 1234, width: 800, height: 600 }));
        expect(await MediaStorage.findResource("k", "image")).toEqual({ format: "jpg", bytes: 1234, width: 800, height: 600 });
    });

    it("asks for the length of audio, which storage keeps as video", async () => {
        const resource = mock(async () => ({ format: "mp3", bytes: 9, duration: 61.6 }));
        patch(cloudinary.api, "resource", resource);
        expect(await MediaStorage.findResource("k", "video")).toEqual({ format: "mp3", bytes: 9, width: null, height: null, durationSeconds: 61.6 });
        expect(resource.mock.calls[0]).toMatchObject(["k", { resource_type: "video", media_metadata: true }] as never);
    });

    it("returns null when nothing was uploaded (404)", async () => {
        patch(cloudinary.api, "resource", async () => {
            throw { error: { http_code: 404, message: "Resource not found" } };
        });
        expect(await MediaStorage.findResource("k", "image")).toBeNull();
    });

    it("lets other storage errors through", async () => {
        patch(cloudinary.api, "resource", async () => {
            throw { error: { http_code: 500, message: "down" } };
        });
        expect(await errorOf(MediaStorage.findResource("k", "image"))).toMatchObject({ error: { http_code: 500 } });
    });
});

describe("MediaStorage.destroy", () => {
    it("treats a file that is already gone as deleted, and fails on anything else", async () => {
        const destroy = mock(async () => ({ result: "not found" }));
        patch(cloudinary.uploader, "destroy", destroy);
        await MediaStorage.destroy("k", "image");
        expect(destroy.mock.calls[0]).toMatchObject(["k", { resource_type: "image", invalidate: true }] as never);

        patch(cloudinary.uploader, "destroy", async () => ({ result: "error" }));
        expect(await errorOf(MediaStorage.destroy("k", "image"))).not.toBeNull();
    });
});

describe("MediaStorage.imageUrl", () => {
    it("builds a cropped square in an automatic format", () => {
        const url = MediaStorage.imageUrl("app/song-covers/u/a", 160);
        expect(url).toStartWith("https://res.cloudinary.com/test-cloud/image/upload/");
        expect(url).toContain("c_fill,g_auto,h_160,w_160");
        expect(url).toContain("f_auto,q_auto");
        expect(new URL(url).pathname).toEndWith("/app/song-covers/u/a");
    });
});
