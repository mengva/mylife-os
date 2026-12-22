
/**
 * Generate a browser fingerprint using SHA-256.
 *
 * IMPORTANT:
 * This fingerprint is a risk signal only.
 * Never use it as cryptographic proof of device identity.
 */
/**
 * Simple hash function for string inputs.
 * Uses a simple polynomial rolling hash approach.
 */
export function simpleHash(input: string): string {
    let hash = 0
    if (input.length === 0) {
        return String(hash)
    }
    for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i)
            // Convert to unsigned 32-bit integer
            ; (hash = (hash << 5) - hash + char), (hash &= hash >> 16)
    }
    // Return as hex string
    return Math.abs(hash).toString(16)
}

export async function getBrowserFingerprint(): Promise<string> {
    if (
        typeof window === "undefined" ||
        typeof navigator === "undefined" ||
        !window.crypto?.subtle
    ) {
        throw new Error("Web Crypto API is not available");
    }

    const components: string[] = [];

    // 1. Browser information
    components.push(`userAgent:${navigator.userAgent}`);
    components.push(`language:${navigator.language}`);

    // 2. Screen size and devicePixelRatio are NOT used: they change when the
    //    user zooms the page or moves the window to another monitor, which
    //    would break the strict server-side fingerprint match and sign the user out.

    // 3. Timezone
    components.push(
        `timezone:${Intl.DateTimeFormat().resolvedOptions().timeZone}`
    );

    // 4. Hardware information
    components.push(
        `cores:${navigator.hardwareConcurrency ?? "unknown"}`
    );

    // 5. Canvas fingerprint
    try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        if (ctx) {
            canvas.width = 200;
            canvas.height = 50;

            ctx.textBaseline = "top";
            ctx.font = "14px Arial";

            ctx.fillStyle = "#f60";
            ctx.fillRect(125, 1, 62, 20);

            ctx.fillStyle = "#069";
            ctx.fillText("MeejFingerprint#2026!", 2, 15);

            components.push(`canvas:${canvas.toDataURL()}`);
        } else {
            components.push("canvas:unavailable");
        }
    } catch {
        components.push("canvas:unavailable");
    }

    // 6. Combine all components
    const rawString = components.join("\n");

    // 7. Generate SHA-256
    const encoded = new TextEncoder().encode(rawString);

    const digest = await window.crypto.subtle.digest(
        "SHA-256",
        encoded
    );

    return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}
