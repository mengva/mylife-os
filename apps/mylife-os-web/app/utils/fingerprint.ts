/**
 * Utility to generate a unique browser fingerprint hash
 */
export async function getBrowserFingerprint(): Promise<string> {
    const components: string[] = [];

    // 1. User Agent & Language
    components.push(navigator.userAgent);
    components.push(navigator.language);

    // 2. Screen & Display Properties
    components.push(`${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`);
    components.push(`devicePixelRatio:${window.devicePixelRatio}`);

    // 3. Timezone & Locale
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

    // 4. Hardware Concurrency (Number of CPU cores)
    components.push(`cores:${navigator.hardwareConcurrency || "unknown"}`);

    // 5. Canvas Fingerprinting (Hardware/GPU Rendering signature)
    try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (ctx) {
            canvas.width = 200;
            canvas.height = 50;
            ctx.textBaseline = "top";
            ctx.font = "14px 'Arial'";
            ctx.fillStyle = "#f60";
            ctx.fillRect(125, 1, 62, 20);
            ctx.fillStyle = "#069";
            ctx.fillText("MeejFingerprint#2026!", 2, 15);
            components.push(canvas.toDataURL());
        }
    } catch (e) {
        components.push("canvas-failed");
    }

    // 6. Combine all components into a single text string
    const rawString = components.join("||");

    // 7. Hash the string using native Web Crypto API (SHA-256)
    let hash: string;
    try {
        if (typeof crypto !== 'undefined' && crypto.subtle) {
            const encoder = new TextEncoder();
            const data = encoder.encode(rawString);
            const hashBuffer = await crypto.subtle.digest("SHA-256", data);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            hash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
        } else {
            // Fallback: simple hash if Web Crypto not available
            hash = simpleHash(rawString);
        }
    } catch (e) {
        // Hashing failed, use fallback
        hash = simpleHash(rawString);
    }

    return hash ?? "";
}

/** Simple fallback hash when Web Crypto API is not available */
export function simpleHash(str: string): string {
    let hash = 0;
    if (str.length === 0) return "0".padStart(64, "0");
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash | 0; // Convert to 32bit integer
    }
    // Convert to hex and pad to 64 characters
    return Math.abs(hash).toString(16).padStart(64, "0");
}