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

describe("private images", () => {
    it("are uploaded as authenticated, inside the signature", () => {
        const { signature, api_key, ...signed } = MediaStorage.signUpload("app/contacts/u/a", "image", ["jpg"], true).fields;
        expect(api_key).toBeTruthy();
        expect(signed.type).toBe("authenticated");
        expect(signature).toBe(cloudinary.utils.api_sign_request(signed, process.env.CLOUDINARY_SECRET!));
        expect(MediaStorage.signUpload("k", "image", ["jpg"]).fields.type).toBeUndefined();
    });

    it("are looked up as authenticated", async () => {
        const resource = mock(async () => ({ format: "jpg", bytes: 1 }));
        patch(cloudinary.api, "resource", resource);
        await MediaStorage.findResource("k", "image", true);
        await MediaStorage.findResource("k", "image");
        expect(resource.mock.calls).toMatchObject([["k", { type: "authenticated" }], ["k", { type: "upload" }]] as never);
    });
});

describe("MediaStorage.makeImagePrivate", () => {
    const notFound = async () => { throw { http_code: 404, message: "not found" }; };

    it("changes the delivery type and clears the CDN", async () => {
        const rename = mock(async () => ({}));
        patch(cloudinary.uploader, "rename", rename);
        expect(await MediaStorage.makeImagePrivate("k")).toBe(true);
        expect(rename.mock.calls[0]).toMatchObject(["k", "k", { type: "upload", to_type: "authenticated", resource_type: "image", invalidate: true }] as never);
    });

    it("accepts a photo that is private already, and reports one that is not stored", async () => {
        patch(cloudinary.uploader, "rename", notFound);
        patch(cloudinary.api, "resource", async () => ({ format: "jpg", bytes: 1 }));
        expect(await MediaStorage.makeImagePrivate("k")).toBe(true);
        patch(cloudinary.api, "resource", notFound);
        expect(await MediaStorage.makeImagePrivate("k")).toBe(false);
    });

    it("lets other storage errors through", async () => {
        patch(cloudinary.uploader, "rename", async () => { throw { http_code: 500 }; });
        expect(await errorOf(MediaStorage.makeImagePrivate("k"))).toMatchObject({ http_code: 500 });
    });
});

describe("MediaStorage.readImage", () => {
    const answer = (status: number, type = "image/webp") => {
        const fetchMock = mock<(url: string) => Promise<Response>>(async () => new Response(new Uint8Array([7]), { status, headers: { "content-type": type } }));
        patch(globalThis, "fetch", fetchMock);
        return fetchMock;
    };

    it("reads a private image with a signed URL and an old one with its public URL", async () => {
        const fetchMock = answer(200);
        expect(new Uint8Array((await MediaStorage.readImage("app/contacts/u/a", 192, true))!)).toEqual(new Uint8Array([7]));
        expect(fetchMock.mock.calls[0]![0]).toMatch(/^https:\/\/res\.cloudinary\.com\/test-cloud\/image\/authenticated\/s--[^/]+--\/c_fill,g_auto,h_192,w_192\/f_webp,q_auto\//);
        await MediaStorage.readImage("app/contacts/u/a", 192, false);
        expect(fetchMock.mock.calls[1]![0]).toContain("/image/upload/c_fill,g_auto,h_192,w_192/");
    });

    it("keeps the whole image when asked, only smaller", async () => {
        const fetchMock = answer(200);
        await MediaStorage.readImage("app/receipts/u/a", 1600, true, "whole");
        expect(fetchMock.mock.calls[0]![0]).toMatch(/\/image\/authenticated\/s--[^/]+--\/c_limit,h_1600,w_1600\/f_webp,q_auto\//);
    });

    it("returns null for a missing image and fails on any other answer", async () => {
        answer(404);
        expect(await MediaStorage.readImage("k", 192, true)).toBeNull();
        answer(500);
        expect(await errorOf(MediaStorage.readImage("k", 192, true))).toMatchObject({ message: "Storage answered 500 for an image" });
        answer(200, "text/html");
        expect(await errorOf(MediaStorage.readImage("k", 192, true))).not.toBeNull();
    });

    it("never puts the signed URL in an error", async () => {
        patch(globalThis, "fetch", async (url: string) => { throw Object.assign(new Error(`cannot reach ${url}`), { path: url }); });
        const error = await errorOf(MediaStorage.readImage("k", 192, true));
        expect(error).not.toBeNull();
        expect(Bun.inspect(error)).not.toContain("s--");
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

describe("MediaStorage.destroy of a private or an old file", () => {
    it("deletes it under the delivery type it was stored with", async () => {
        for (const storedAs of ["upload", "authenticated"]) {
            const destroy = mock(async (_key: string, options: { type: string }) => ({ result: options.type === storedAs ? "ok" : "not found" }));
            patch(cloudinary.uploader, "destroy", destroy);
            await MediaStorage.destroy("k", "image");
            expect(destroy.mock.calls.at(-1)![1].type).toBe(storedAs);
        }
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

const answer = (status: number, headers: Record<string, string> = {}) => {
    const fetched = mock<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response("part", { status, headers }));
    patch(globalThis, "fetch", fetched);
    return fetched;
};

describe("MediaStorage.openImage", () => {
    it("asks for the very file that was uploaded: its own format, and no resizing", async () => {
        const fetched = answer(200, { "content-length": "4" });
        const image = await MediaStorage.openImage("app/gallery-images/u/a", "jpg", true);
        expect(image).toMatchObject({ status: 200, contentLength: "4" });
        expect(await new Response(image!.body).text()).toBe("part");
        expect(fetched.mock.calls[0]![0]).toMatch(/\/image\/authenticated\/s--[^/]+--\/(v1\/)?app\/gallery-images\/u\/a\.jpg(\?|$)/);
        expect(fetched.mock.calls[0]![1].headers).toEqual({});
    });

    it("is null for a missing image, and a failure never shows the URL", async () => {
        answer(404);
        expect(await MediaStorage.openImage("k", null, true)).toBeNull();
        answer(500);
        expect(String(await errorOf(MediaStorage.openImage("k", "png", true)))).toBe("Error: Storage answered 500 for an image");
    });
});

describe("MediaStorage.openAudio", () => {
    it("asks for the very file that was uploaded, like the player does", async () => {
        const fetched = answer(200, { "content-length": "4" });
        expect(await MediaStorage.openAudio("app/song-audios/u/a", false)).toMatchObject({ status: 200, contentLength: "4" });
        expect(fetched.mock.calls[0]![0]).toMatch(/\/video\/upload\/(v1\/)?app\/song-audios\/u\/a(\?|$)/);
        answer(404);
        expect(await MediaStorage.openAudio("k", false)).toBeNull();
        answer(500);
        expect(String(await errorOf(MediaStorage.openAudio("k", false)))).toBe("Error: Storage answered 500 for an audio file");
    });
});

describe("MediaStorage.openVideo", () => {
    it("opens a private video with a signed URL, and passes on the part the browser asks for", async () => {
        const fetched = answer(206, { "content-length": "4", "content-range": "bytes 0-3/10" });
        const video = await MediaStorage.openVideo("app/chat-videos/u/a", "mp4", true, "bytes=0-3");
        expect(video).toMatchObject({ status: 206, contentLength: "4", contentRange: "bytes 0-3/10" });
        const [url, init] = fetched.mock.calls[0]!;
        expect(url).toMatch(/\/video\/authenticated\/s--[^/]+--\/.*app\/chat-videos\/u\/a\.mp4/);
        expect(init.headers).toEqual({ range: "bytes=0-3" });
    });

    it("tells a missing video and a missing part apart from a failure, which never shows the URL", async () => {
        answer(404);
        expect(await MediaStorage.openVideo("k", "mp4", true)).toBeNull();
        answer(416);
        expect(await MediaStorage.openVideo("k", "mp4", true, "bytes=99-")).toBe("range");
        answer(500);
        expect(String(await errorOf(MediaStorage.openVideo("k", "mp4", true)))).toBe("Error: Storage answered 500 for a video");
        patch(globalThis, "fetch", async (url: string) => { throw new Error(`failed: ${url}`); });
        expect(String(await errorOf(MediaStorage.openVideo("k", "mp4", true)))).toBe("Error: Storage did not answer (Error)");
    });
});
