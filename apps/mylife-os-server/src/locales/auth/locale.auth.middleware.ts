import { Locale } from "@/server/server/trpc/trpc.context";

const DEFAULT_LOCALE = "en" as Locale;

const AUTH_MIDDLEWARE_MESSAGES: Record<
    Locale,
    {
        alreadyAuthenticated: string;
        invalidTokenSignInAgain: string;
        invalidOrExpiredToken: string;
        tokenMissing: string;
        fingerprintMissing: string;
        deviceMismatchSession: string;
        accountGone: string;
        deviceNotTrusted: string;
        mustBeLoggedIn: string;
        noPermission: string;
        internalError: string;
    }
> = {
    lo: {
        alreadyAuthenticated: "ທ່ານເຂົ້າສູ່ລະບົບແລ້ວ ກະລຸນາອອກຈາກລະບົບກ່ອນທີ່ຈະເຂົ້າສູ່ລະບົບອີກຄັ້ງ.",
        invalidTokenSignInAgain: "ໂທເຄັນຢັ້ງຢືນຕົວຕົນບໍ່ຖືກຕ້ອງ ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່.",
        invalidOrExpiredToken: "ໂທເຄັນຢັ້ງຢືນຕົວຕົນບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸແລ້ວ.",
        tokenMissing: "ບໍ່ພົບໂທເຄັນຢັ້ງຢືນຕົວຕົນ.",
        fingerprintMissing: "ບໍ່ພົບລາຍນິ້ວມືອຸປະກອນ.",
        deviceMismatchSession: "ເຊດຊັນບໍ່ຖືກຕ້ອງ: ກວດພົບອຸປະກອນບໍ່ກົງກັນ ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່.",
        accountGone: "ບັນຊີຜູ້ໃຊ້ບໍ່ມີຢູ່ແລ້ວ ຫຼື ບໍ່ໄດ້ເປີດໃຊ້ງານ.",
        deviceNotTrusted: "ອຸປະກອນນີ້ບໍ່ຖືກເຊື່ອຖືອີກຕໍ່ໄປ ກະລຸນາເຂົ້າສູ່ລະບົບໃໝ່.",
        mustBeLoggedIn: "ທ່ານຕ້ອງເຂົ້າສູ່ລະບົບກ່ອນ.",
        noPermission: "ທ່ານບໍ່ມີສິດເຂົ້າເຖິງຊັບພະຍາກອນນີ້.",
        internalError: "ເກີດຂໍ້ຜິດພາດຢູ່ຝັ່ງເຊີບເວີ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.",
    },
    en: {
        alreadyAuthenticated: "You are already authenticated. Please sign out before trying to sign in again.",
        invalidTokenSignInAgain: "Invalid authentication token. Please sign in again.",
        invalidOrExpiredToken: "Invalid or expired authentication token.",
        tokenMissing: "Authentication token is missing.",
        fingerprintMissing: "Device fingerprint is missing.",
        deviceMismatchSession: "Invalid session: Device mismatch detected. Please login again.",
        accountGone: "User account no longer exists or is inactive.",
        deviceNotTrusted: "Device is no longer trusted. Please sign in again.",
        mustBeLoggedIn: "You must be logged in.",
        noPermission: "You do not have permission to access this resource.",
        internalError: "Something went wrong on the server. Please try again.",
    },
};

export const getAuthMiddlewareMessage = (
    locale: Locale | undefined,
    key: keyof (typeof AUTH_MIDDLEWARE_MESSAGES)["en"]
): string => {
    const table =
        AUTH_MIDDLEWARE_MESSAGES[locale ?? DEFAULT_LOCALE] ??
        AUTH_MIDDLEWARE_MESSAGES[DEFAULT_LOCALE];
    return table[key];
};