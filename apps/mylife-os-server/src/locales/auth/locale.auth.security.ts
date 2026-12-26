import type { Locale } from '@/server/server/trpc/trpc.context';

const DEFAULT_LOCALE = "en" as Locale;

type Params = Record<string, string | number>;

const SECURITY_MESSAGES: Record<
    Locale,
    {
        authRateLimited: string; // {minutes}
        tooManyRequests: string;
        tokenRefreshed: string;
    }
> = {
    lo: {
        authRateLimited: "ມີການພະຍາຍາມຢັ້ງຢືນຕົວຕົນຫຼາຍເກີນໄປ ກະລຸນາລອງໃໝ່ອີກຄັ້ງໃນອີກ {minutes} ນາທີ.",
        tooManyRequests: "ມີການຮ້ອງຂໍຫຼາຍເກີນໄປ.",
        tokenRefreshed: "ໂທເຄັນຖືກຕໍ່ອາຍຸອອກໄປອີກໄລຍະໜຶ່ງແລ້ວ.",
    },
    en: {
        authRateLimited: "Too many authentication attempts. Please try again in {minutes} minutes.",
        tooManyRequests: "Too many requests.",
        tokenRefreshed: "Token has been extended for another period.",
    },
    th: {
        authRateLimited: "พยายามยืนยันตัวตนมากเกินไป กรุณาลองใหม่ในอีก {minutes} นาที",
        tooManyRequests: "มีการส่งคำขอมากเกินไป",
        tokenRefreshed: "ต่ออายุโทเค็นออกไปอีกระยะหนึ่งแล้ว",
    },
    zh: {
        authRateLimited: "验证尝试次数过多，请在 {minutes} 分钟后重试。",
        tooManyRequests: "请求过多。",
        tokenRefreshed: "令牌有效期已延长。",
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