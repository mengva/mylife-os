import type { Locale } from '@/server/server/trpc/trpc.context';

const DEFAULT_LOCALE = 'en' as Locale;

type Params = Record<string, string | number>;

const AUTH_ERROR_MESSAGES: Record<
  Locale,
  {
    // existing keys
    invalidCredentials: string;
    accountLocked: string;
    serverError: string;
    // session / auth
    unauthorizedSession: string;
    userNotFoundOrInactive: string;
    authRequired: string;
    sessionExpired: string;
    userNotFound: string;
    accountUnavailable: string;
    // device
    deviceInfoRequired: string;
    deviceSecurityInfoRequired: string;
    deviceMismatchChallenge: string;
    deviceMismatchDetected: string;
    deviceNotFound: string;
    // OTP
    otpChallengeInvalid: string;
    otpChallengeInvalidShort: string;
    otpAlreadyUsed: string;
    otpExpired: string;
    otpMaxAttempts: string;
    challengeNoLongerValid: string;
    challengeAlreadyCompleted: string;
    otpResendWait: string; // {seconds}
    codeResendWait: string; // {seconds}
    // reset password
    resetCodeInvalid: string;
  }
> = {
  lo: {
    invalidCredentials: 'ອີເມວ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ.',
    accountLocked: 'ບັນຊີຖືກລະງັບຊົ່ວຄາວ ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.',
    serverError: 'ເກີດຂໍ້ຜິດພາດໃນລະບົບ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.',
    unauthorizedSession: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ: ບໍ່ພົບເຊດຊັນ ຫຼື ເຊດຊັນບໍ່ຖືກຕ້ອງ.',
    userNotFoundOrInactive: 'ບໍ່ພົບຜູ້ໃຊ້ ຫຼື ບັນຊີບໍ່ໄດ້ເປີດໃຊ້ງານ.',
    authRequired: 'ຕ້ອງເຂົ້າສູ່ລະບົບກ່ອນ.',
    sessionExpired: 'ເຊດຊັນໝົດອາຍຸແລ້ວ.',
    userNotFound: 'ບໍ່ພົບຜູ້ໃຊ້.',
    accountUnavailable: 'ບັນຊີບໍ່ໄດ້ເປີດໃຊ້ງານ ຫຼື ບໍ່ສາມາດໃຊ້ງານໄດ້.',
    deviceInfoRequired: 'ຕ້ອງການຂໍ້ມູນອຸປະກອນ.',
    deviceSecurityInfoRequired:
      'ຕ້ອງການ User agent ແລະ ລາຍນິ້ວມືອຸປະກອນ ເພື່ອການຢັ້ງຢືນຄວາມປອດໄພ.',
    deviceMismatchChallenge: 'ອຸປະກອນບໍ່ກົງກັບຄຳຂໍຢັ້ງຢືນ.',
    deviceMismatchDetected: 'ກວດພົບອຸປະກອນບໍ່ກົງກັນ.',
    deviceNotFound: 'ບໍ່ພົບອຸປະກອນທີ່ເຊື່ອຖື.',
    otpChallengeInvalid: 'ຄຳຂໍ OTP ບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸແລ້ວ.',
    otpChallengeInvalidShort: 'ຄຳຂໍ OTP ບໍ່ຖືກຕ້ອງ.',
    otpAlreadyUsed: 'ລະຫັດ OTP ນີ້ຖືກນຳໃຊ້ແລ້ວ.',
    otpExpired: 'ລະຫັດ OTP ໝົດອາຍຸແລ້ວ ກະລຸນາຂໍລະຫັດໃໝ່.',
    otpMaxAttempts: 'ໃສ່ລະຫັດ OTP ຜິດເກີນຈຳນວນທີ່ກຳນົດ ກະລຸນາຂໍລະຫັດໃໝ່.',
    challengeNoLongerValid: 'ການຢັ້ງຢືນນີ້ບໍ່ຖືກຕ້ອງແລ້ວ ຫຼື ຖືກນຳໃຊ້ແລ້ວ.',
    challengeAlreadyCompleted: 'ການຢັ້ງຢືນນີ້ສຳເລັດແລ້ວ.',
    otpResendWait: 'ກະລຸນາລໍຖ້າ {seconds} ວິນາທີ ກ່ອນຂໍລະຫັດ OTP ໃໝ່.',
    codeResendWait: 'ກະລຸນາລໍຖ້າ {seconds} ວິນາທີ ກ່ອນຂໍລະຫັດໃໝ່.',
    resetCodeInvalid: 'ລະຫັດບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸແລ້ວ.',
  },
  en: {
    invalidCredentials: 'Invalid email or password.',
    accountLocked: 'Account is temporarily locked. Please try again later.',
    serverError: 'Something went wrong. Please try again.',
    unauthorizedSession: 'Unauthorized: missing or invalid session.',
    userNotFoundOrInactive: 'User not found or account is inactive.',
    authRequired: 'Authentication required.',
    sessionExpired: 'Session expired.',
    userNotFound: 'User not found.',
    accountUnavailable: 'Account is inactive or unavailable.',
    deviceInfoRequired: 'Device information is required.',
    deviceSecurityInfoRequired:
      'User agent and device fingerprint are required for security verification.',
    deviceMismatchChallenge: 'Device mismatch for verification challenge.',
    deviceMismatchDetected: 'Device mismatch detected.',
    deviceNotFound: 'Trusted device not found.',
    otpChallengeInvalid: 'Invalid or expired OTP challenge.',
    otpChallengeInvalidShort: 'Invalid OTP challenge.',
    otpAlreadyUsed: 'OTP challenge has already been used.',
    otpExpired: 'OTP has expired. Please request a new code.',
    otpMaxAttempts: 'Maximum OTP verification attempts exceeded. Please request a new code.',
    challengeNoLongerValid: 'Challenge is no longer valid or already consumed.',
    challengeAlreadyCompleted: 'Challenge has already been completed.',
    otpResendWait: 'Please wait {seconds} seconds before requesting another OTP.',
    codeResendWait: 'Please wait {seconds} seconds before requesting another code.',
    resetCodeInvalid: 'The code is incorrect or has expired.',
  },
};

const AUTH_SUCCESS_MESSAGES: Record<
  Locale,
  {
    session: string;
    signIn: string;
    signOut: string;
    otpRequired: string;
    deviceVerifiedSignIn: string;
    otpResent: string;
    deviceRevoked: string;
    signInCodeSent: string;
    signInCodeResent: string;
    passwordResetCodeSent: string;
    passwordResetCodeResent: string;
    passwordReset: string;
  }
> = {
  lo: {
    session: 'ດຶງຂໍ້ມູນເຊດຊັນສຳເລັດ.',
    signIn: 'ເຂົ້າສູ່ລະບົບສຳເລັດ.',
    signOut: 'ອອກຈາກລະບົບສຳເລັດ.',
    otpRequired: 'ຕ້ອງຢັ້ງຢືນດ້ວຍລະຫັດ OTP.',
    deviceVerifiedSignIn: 'ຢັ້ງຢືນອຸປະກອນ ແລະ ເຂົ້າສູ່ລະບົບສຳເລັດ.',
    otpResent: 'ສົ່ງລະຫັດ OTP ໃໝ່ສຳເລັດ.',
    deviceRevoked: 'ຖອນສິດອຸປະກອນສຳເລັດ.',
    signInCodeSent: 'ສົ່ງລະຫັດເຂົ້າສູ່ລະບົບໄປຫາອີເມວຂອງທ່ານແລ້ວ.',
    signInCodeResent: 'ສົ່ງລະຫັດເຂົ້າສູ່ລະບົບໃໝ່ໄປຫາອີເມວຂອງທ່ານແລ້ວ.',
    passwordResetCodeSent: 'ຖ້າມີບັນຊີນີ້, ເຮົາໄດ້ສົ່ງລະຫັດຕັ້ງລະຫັດຜ່ານໃໝ່ໄປຫາອີເມວແລ້ວ.',
    passwordResetCodeResent: 'ສົ່ງລະຫັດຕັ້ງລະຫັດຜ່ານໃໝ່ອີກຄັ້ງແລ້ວ.',
    passwordReset: 'ປ່ຽນລະຫັດຜ່ານສຳເລັດ. ກະລຸນາເຂົ້າສູ່ລະບົບດ້ວຍລະຫັດຜ່ານໃໝ່.',
  },
  en: {
    session: 'Get session successfully.',
    signIn: 'Sign in successful.',
    signOut: 'Logged out successfully.',
    otpRequired: 'OTP verification required.',
    deviceVerifiedSignIn: 'Device verified and sign in successful.',
    otpResent: 'OTP resent successfully.',
    deviceRevoked: 'Device revoked successfully.',
    signInCodeSent: 'Sign-in code sent to your email successfully.',
    signInCodeResent: 'Sign-in code resent to your email successfully.',
    passwordResetCodeSent: 'If an account exists for this email, we sent a reset code to it.',
    passwordResetCodeResent: 'A new reset code has been sent.',
    passwordReset: 'Password updated. Please sign in with your new password.',
  },
};

const interpolate = (template: string, params?: Params): string => {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
};

export const resolveLocale = (headerValue?: string | null): Locale => {
  const normalized = headerValue?.toLowerCase().trim();
  if (normalized === 'lo' || normalized?.startsWith('lo')) {
    return 'lo';
  }
  return 'en';
};

export const getAuthErrorMessage = (
  locale: Locale | undefined,
  key: keyof (typeof AUTH_ERROR_MESSAGES)['en'],
  params?: Params
): string => {
  const table = AUTH_ERROR_MESSAGES[locale ?? DEFAULT_LOCALE] ?? AUTH_ERROR_MESSAGES[DEFAULT_LOCALE];
  return interpolate(table[key], params);
};

export const getAuthSuccessMessage = (
  locale: Locale | undefined,
  key: keyof (typeof AUTH_SUCCESS_MESSAGES)['en']
): string => {
  const table =
    AUTH_SUCCESS_MESSAGES[locale ?? DEFAULT_LOCALE] ?? AUTH_SUCCESS_MESSAGES[DEFAULT_LOCALE];
  return table[key];
};