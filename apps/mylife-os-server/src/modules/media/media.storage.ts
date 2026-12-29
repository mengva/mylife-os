import { v2 as cloudinary } from "cloudinary";
import { env } from "@/server/config/config.env";

// Cloudinary calls for media assets. Credentials are read on each call (not at import),
// so code that only imports this file never needs them.

export type StorageResourceType = "image" | "video" | "raw";

const credentials = () => ({
    cloud_name: env("CLOUDINARY_NAME"),
    api_key: env("CLOUDINARY_API_KEY"),
    api_secret: env("CLOUDINARY_SECRET"),
});

/** A signed upload the browser sends straight to Cloudinary (multipart form). */
export interface SignedUpload {
    url: string;
    /** Form fields to send with the file (field name "file"). */
    fields: Record<string, string>;
}

/** Facts about a stored file, as Cloudinary reports them. */
export interface StoredResource {
    format: string;
    bytes: number;
    width: number | null;
    height: number | null;
    /** Only for the "video" type, where audio is stored: length in seconds, or null when unknown. */
    durationSeconds?: number | null;
}

/** The HTTP status inside a Cloudinary error, if any. */
const httpStatusOf = (error: unknown): number | undefined =>
    (error as { error?: { http_code?: number } })?.error?.http_code ?? (error as { http_code?: number })?.http_code;

/**
 * Cloudinary's delivery type. "authenticated": the file and every size of it open only with
 * a URL signed by us, which never leaves this server. "upload": anyone with the URL.
 */
const deliveryType = (isPrivate: boolean) => (isPrivate ? "authenticated" : "upload");

const IMAGE_FETCH_TIMEOUT_MS = 8_000;

/** A stored file on its way from storage, whole (200) or the part that was asked for (206). */
export interface FileStream {
    status: 200 | 206;
    body: ReadableStream<Uint8Array>;
    contentLength: string | null;
    contentRange: string | null;
}

export class MediaStorage {
    /** Base folder of this app in Cloudinary (CLOUDINARY_FOLDER). */
    static baseFolder(): string {
        return env("CLOUDINARY_FOLDER");
    }

    /**
     * Signs an upload to exactly `publicId`. Cloudinary refuses other formats, and with
     * overwrite=false a second upload cannot replace the file once it exists. A signature
     * is valid for one hour (Cloudinary checks the timestamp).
     */
    static signUpload(publicId: string, resourceType: StorageResourceType, formats: readonly string[], isPrivate = false): SignedUpload {
        const { cloud_name, api_key, api_secret } = credentials();
        const params = {
            public_id: publicId,
            timestamp: String(Math.floor(Date.now() / 1000)),
            allowed_formats: formats.join(","),
            overwrite: "false",
            ...(isPrivate ? { type: deliveryType(true) } : {}),
        };
        const signature = cloudinary.utils.api_sign_request(params, api_secret);
        return {
            url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud_name)}/${resourceType}/upload`,
            fields: { ...params, api_key, signature },
        };
    }

    /** The stored file, or null when nothing was uploaded to `publicId`. */
    static async findResource(publicId: string, resourceType: StorageResourceType, isPrivate = false): Promise<StoredResource | null> {
        try {
            const isTimed = resourceType === "video";
            const resource = await cloudinary.api.resource(publicId, {
                resource_type: resourceType,
                type: deliveryType(isPrivate),
                // Cloudinary only reports the duration together with the media metadata.
                ...(isTimed ? { media_metadata: true } : {}),
                ...credentials(),
            });
            const duration = Number(resource.duration);
            return {
                format: String(resource.format ?? "").toLowerCase(),
                bytes: Number(resource.bytes ?? 0),
                width: typeof resource.width === "number" ? resource.width : null,
                height: typeof resource.height === "number" ? resource.height : null,
                ...(isTimed ? { durationSeconds: duration > 0 ? duration : null } : {}),
            };
        } catch (error) {
            if (httpStatusOf(error) === 404) return null;
            throw error;
        }
    }

    /**
     * Deletes a stored file. A file that is already gone counts as deleted. Looks under both
     * delivery types: rows of old attachments say private although the file was stored public.
     */
    static async destroy(publicId: string, resourceType: StorageResourceType): Promise<void> {
        for (const type of [deliveryType(false), deliveryType(true)]) {
            const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, type, invalidate: true, ...credentials() });
            if (result?.result === "ok") return;
            if (result?.result !== "not found") {
                throw new Error(`Cloudinary destroy failed for ${publicId}: ${String(result?.result)}`);
            }
        }
    }

    /**
     * Makes a public image private; its old URLs stop working (copies in Cloudinary's CDN can
     * live a little longer). True when it is private now, false when it is not stored at all.
     */
    static async makeImagePrivate(publicId: string): Promise<boolean> {
        try {
            await cloudinary.uploader.rename(publicId, publicId, {
                resource_type: "image",
                type: deliveryType(false),
                to_type: deliveryType(true),
                invalidate: true,
                ...credentials(),
            });
            return true;
        } catch (error) {
            if (httpStatusOf(error) !== 404) throw error;
            return (await this.findResource(publicId, "image", true)) !== null;
        }
    }

    /**
     * Reads an image from storage as WebP, to send it on ourselves: "square" crops it to
     * `size` px, "whole" keeps all of it, at most `size` px wide and high. Null when it is not
     * stored. The error never contains the URL (it is signed).
     */
    static async readImage(publicId: string, size: number, isPrivate: boolean, fit: "square" | "whole" = "square"): Promise<ArrayBuffer | null> {
        const url = cloudinary.url(publicId, {
            secure: true,
            ...credentials(),
            type: deliveryType(isPrivate),
            sign_url: isPrivate,
            transformation: [
                { width: size, height: size, ...(fit === "square" ? { crop: "fill", gravity: "auto" } : { crop: "limit" }) },
                { fetch_format: "webp", quality: "auto" },
            ],
        });
        let problem: string;
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS), redirect: "error" });
            if (response.ok && response.headers.get("content-type")?.startsWith("image/webp")) return await response.arrayBuffer();
            await response.body?.cancel();
            if (response.status === 404) return null;
            problem = `Storage answered ${response.status} for an image`;
        } catch (error) {
            // Only its name: the error itself can contain the URL.
            problem = `Storage did not answer (${error instanceof Error ? error.name : "unknown"})`;
        }
        throw new Error(problem);
    }

    /**
     * Opens a stored video to send it on ourselves, as it was uploaded. `range` is the Range header of
     * the browser: it asks for parts, to jump in the video. Null when it is not stored,
     * "range" when it has no such part. The error never contains the URL (it is signed).
     */
    static openVideo(publicId: string, format: string, isPrivate: boolean, range?: string): Promise<FileStream | "range" | null> {
        return this.openOriginal("a video", "video", publicId, format, isPrivate, range);
    }

    /** Opens stored audio as it was uploaded (kept under "video"). Null when it is not stored. */
    static async openAudio(publicId: string, isPrivate: boolean): Promise<FileStream | null> {
        // Without a format, like the player: storage would make a new file of an OGG that is asked for as one.
        const audio = await this.openOriginal("an audio file", "video", publicId, null, isPrivate);
        return audio === "range" ? null : audio; // no part was asked for
    }

    /** Opens a stored image as it was uploaded (readImage makes a smaller WebP copy). Null when it is not stored. */
    static async openImage(publicId: string, format: string | null, isPrivate: boolean): Promise<FileStream | null> {
        const image = await this.openOriginal("an image", "image", publicId, format, isPrivate);
        return image === "range" ? null : image; // no part was asked for
    }

    /** Without a transformation, and in the format it was stored in, storage sends the very same file. */
    private static async openOriginal(
        what: string, resourceType: "image" | "video", publicId: string, format: string | null, isPrivate: boolean, range?: string
    ): Promise<FileStream | "range" | null> {
        const url = cloudinary.url(publicId, {
            secure: true,
            ...credentials(),
            resource_type: resourceType,
            type: deliveryType(isPrivate),
            sign_url: isPrivate,
            ...(format ? { format } : {}),
        });
        // Only for the answer to begin: the file itself may take as long as it plays or downloads.
        const waiting = new AbortController();
        const timer = setTimeout(() => waiting.abort(new DOMException("No answer", "TimeoutError")), IMAGE_FETCH_TIMEOUT_MS);
        let problem: string;
        try {
            const response = await fetch(url, { signal: waiting.signal, redirect: "error", headers: range ? { range } : {} });
            if ((response.status === 200 || response.status === 206) && response.body) {
                return {
                    status: response.status,
                    body: response.body,
                    contentLength: response.headers.get("content-length"),
                    contentRange: response.headers.get("content-range"),
                };
            }
            await response.body?.cancel();
            if (response.status === 404) return null;
            if (response.status === 416) return "range";
            problem = `Storage answered ${response.status} for ${what}`;
        } catch (error) {
            // Only its name: the error itself can contain the URL.
            problem = `Storage did not answer (${error instanceof Error ? error.name : "unknown"})`;
        } finally {
            clearTimeout(timer);
        }
        throw new Error(problem);
    }

    /** Public URL of an image, cropped to a square of `size` px, in the best format for the browser. */
    static imageUrl(publicId: string, size: number): string {
        return cloudinary.url(publicId, {
            secure: true,
            cloud_name: env("CLOUDINARY_NAME"),
            transformation: [
                { width: size, height: size, crop: "fill", gravity: "auto" },
                { fetch_format: "auto", quality: "auto" },
            ],
        });
    }
}
