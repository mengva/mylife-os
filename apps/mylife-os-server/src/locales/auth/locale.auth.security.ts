import type { Locale } from '@/server/server/trpc/trpc.context';

const DEFAULT_LOCALE = "en" as Locale;

type Params = Record<string, string | number>;

const SECURITY_MESSAGES: Record<
    Locale,
    {
        authRateLimited: string; // {minutes}
        tooManyRequests: string;
        tokenRefreshed: string;
        tokenStillValid: string;
    }
> = {
    lo: {
        authRateLimited:
            "ມີການພະຍາຍາມຢັ້ງຢືນຕົວຕົນຫຼາຍເກີນໄປ ກະລຸນາລອງໃໝ່ອີກຄັ້ງໃນອີກ {minutes} ນາທີ.",
        tooManyRequests: "ມີການຮ້ອງຂໍຫຼາຍເກີນໄປ.",
        tokenRefreshed: "ໂທເຄັນຖືກຕໍ່ອາຍຸອອກໄປອີກໄລຍະໜຶ່ງແລ້ວ.",
        tokenStillValid: "ໂທເຄັນຍັງໃຊ້ໄດ້ຫຼາຍກວ່າ 7 ວັນ.",
    },
    en: {
        authRateLimited:
            "Too many authentication attempts. Please try again in {minutes} minutes.",
        tooManyRequests: "Too many requests.",
        tokenRefreshed: "Token has been extended for another period.",
        tokenStillValid: "Token is still valid for more than 7 days.",
    },
};

const interpolate = (template: string, params?: Params): string => {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match
    );
};

export const getSecurityMessage = (
    locale: Locale | undefined,
    key: keyof (typeof SECURITY_MESSAGES)["en"],
    params?: Params
): string => {
    const table =
        SECURITY_MESSAGES[locale ?? DEFAULT_LOCALE] ?? SECURITY_MESSAGES[DEFAULT_LOCALE];
    return interpolate(table[key], params);
};