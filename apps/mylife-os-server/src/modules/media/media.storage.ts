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
    static signUpload(publicId: string, resourceType: StorageResourceType, formats: readonly string[]): SignedUpload {
        const { cloud_name, api_key, api_secret } = credentials();
        const params = {
            public_id: publicId,
            timestamp: String(Math.floor(Date.now() / 1000)),
            allowed_formats: formats.join(","),
            overwrite: "false",
        };
        const signature = cloudinary.utils.api_sign_request(params, api_secret);
        return {
            url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud_name)}/${resourceType}/upload`,
            fields: { ...params, api_key, signature },
        };
    }

    /** The stored file, or null when nothing was uploaded to `publicId`. */
    static async findResource(publicId: string, resourceType: StorageResourceType): Promise<StoredResource | null> {
        try {
            const isTimed = resourceType === "video";
            const resource = await cloudinary.api.resource(publicId, {
                resource_type: resourceType,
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
            const status = (error as { error?: { http_code?: number }; http_code?: number })?.error?.http_code
                ?? (error as { http_code?: number })?.http_code;
            if (status === 404) return null;
            throw error;
        }
    }

    /** Deletes a stored file. A file that is already gone counts as deleted. */
    static async destroy(publicId: string, resourceType: StorageResourceType): Promise<void> {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true, ...credentials() });
        if (result?.result !== "ok" && result?.result !== "not found") {
            throw new Error(`Cloudinary destroy failed for ${publicId}: ${String(result?.result)}`);
        }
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
