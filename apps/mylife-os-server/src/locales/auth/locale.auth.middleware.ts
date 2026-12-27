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
    th: {
        alreadyAuthenticated: "คุณเข้าสู่ระบบอยู่แล้ว กรุณาออกจากระบบก่อนเข้าสู่ระบบอีกครั้ง",
        invalidTokenSignInAgain: "โทเค็นยืนยันตัวตนไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่",
        invalidOrExpiredToken: "โทเค็นยืนยันตัวตนไม่ถูกต้องหรือหมดอายุแล้ว",
        tokenMissing: "ไม่พบโทเค็นยืนยันตัวตน",
        fingerprintMissing: "ไม่พบลายนิ้วมือของอุปกรณ์",
        deviceMismatchSession: "เซสชันไม่ถูกต้อง: ตรวจพบว่าอุปกรณ์ไม่ตรงกัน กรุณาเข้าสู่ระบบใหม่",
        accountGone: "บัญชีผู้ใช้ไม่มีอยู่แล้วหรือไม่ได้เปิดใช้งาน",
        deviceNotTrusted: "อุปกรณ์นี้ไม่ได้รับความเชื่อถืออีกต่อไป กรุณาเข้าสู่ระบบใหม่",
        mustBeLoggedIn: "คุณต้องเข้าสู่ระบบก่อน",
        noPermission: "คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้",
        internalError: "เกิดข้อผิดพลาดที่เซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง",
    },
    zh: {
        alreadyAuthenticated: "您已登录，请先登出再重新登录。",
        invalidTokenSignInAgain: "身份验证令牌无效，请重新登录。",
        invalidOrExpiredToken: "身份验证令牌无效或已过期。",
        tokenMissing: "缺少身份验证令牌。",
        fingerprintMissing: "缺少设备指纹。",
        deviceMismatchSession: "会话无效：检测到设备不匹配，请重新登录。",
        accountGone: "用户账户已不存在或未启用。",
        deviceNotTrusted: "该设备已不再受信任，请重新登录。",
        mustBeLoggedIn: "您必须先登录。",
        noPermission: "您没有权限访问此资源。",
        internalError: "服务器出错了，请重试。",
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