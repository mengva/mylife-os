// Plain auth values and helpers (no Zod, no translated text).

export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

export const normalizeLaoMobile = (val: string): string => {
    const cleaned = val.replace(/[\s\-\(\)]/g, "");

    if (/^\+85620\d{8}$/.test(cleaned)) {
        return cleaned;
    }

    if (/^85620\d{8}$/.test(cleaned)) {
        return `+${cleaned}`;
    }

    if (/^020\d{8}$/.test(cleaned)) {
        return `+856${cleaned.slice(1)}`;
    }

    if (/^20\d{8}$/.test(cleaned)) {
        return `+856${cleaned}`;
    }

    if (/^\d{8}$/.test(cleaned)) {
        return `+85620${cleaned}`;
    }

    return cleaned;
};
