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
    // change password
    currentPasswordWrong: string;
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
    currentPasswordWrong: 'ລະຫັດຜ່ານປັດຈຸບັນບໍ່ຖືກຕ້ອງ.',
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
    currentPasswordWrong: 'The current password is not correct.',
  },
  th: {
    invalidCredentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    accountLocked: 'บัญชีถูกระงับชั่วคราว กรุณาลองใหม่ภายหลัง',
    serverError: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
    unauthorizedSession: 'ไม่ได้รับอนุญาต: ไม่พบเซสชันหรือเซสชันไม่ถูกต้อง',
    userNotFoundOrInactive: 'ไม่พบผู้ใช้หรือบัญชีไม่ได้เปิดใช้งาน',
    authRequired: 'ต้องเข้าสู่ระบบก่อน',
    sessionExpired: 'เซสชันหมดอายุแล้ว',
    userNotFound: 'ไม่พบผู้ใช้',
    accountUnavailable: 'บัญชีไม่ได้เปิดใช้งานหรือใช้งานไม่ได้',
    deviceInfoRequired: 'ต้องมีข้อมูลอุปกรณ์',
    deviceSecurityInfoRequired: 'ต้องมี User agent และลายนิ้วมือของอุปกรณ์เพื่อยืนยันความปลอดภัย',
    deviceMismatchChallenge: 'อุปกรณ์ไม่ตรงกับคำขอยืนยัน',
    deviceMismatchDetected: 'ตรวจพบว่าอุปกรณ์ไม่ตรงกัน',
    deviceNotFound: 'ไม่พบอุปกรณ์ที่เชื่อถือ',
    otpChallengeInvalid: 'คำขอ OTP ไม่ถูกต้องหรือหมดอายุแล้ว',
    otpChallengeInvalidShort: 'คำขอ OTP ไม่ถูกต้อง',
    otpAlreadyUsed: 'รหัส OTP นี้ถูกใช้แล้ว',
    otpExpired: 'รหัส OTP หมดอายุแล้ว กรุณาขอรหัสใหม่',
    otpMaxAttempts: 'ใส่รหัส OTP ผิดเกินจำนวนที่กำหนด กรุณาขอรหัสใหม่',
    challengeNoLongerValid: 'การยืนยันนี้ใช้ไม่ได้แล้วหรือถูกใช้ไปแล้ว',
    challengeAlreadyCompleted: 'การยืนยันนี้เสร็จสิ้นแล้ว',
    otpResendWait: 'กรุณารอ {seconds} วินาทีก่อนขอรหัส OTP ใหม่',
    codeResendWait: 'กรุณารอ {seconds} วินาทีก่อนขอรหัสใหม่',
    resetCodeInvalid: 'รหัสไม่ถูกต้องหรือหมดอายุแล้ว',
    currentPasswordWrong: 'รหัสผ่านปัจจุบันไม่ถูกต้อง',
  },
  zh: {
    invalidCredentials: '邮箱或密码不正确。',
    accountLocked: '账户已被暂时锁定，请稍后再试。',
    serverError: '出错了，请重试。',
    unauthorizedSession: '未授权：会话缺失或无效。',
    userNotFoundOrInactive: '未找到用户或账户未启用。',
    authRequired: '需要登录。',
    sessionExpired: '会话已过期。',
    userNotFound: '未找到用户。',
    accountUnavailable: '账户未启用或不可用。',
    deviceInfoRequired: '需要设备信息。',
    deviceSecurityInfoRequired: '安全验证需要 User agent 和设备指纹。',
    deviceMismatchChallenge: '设备与验证请求不匹配。',
    deviceMismatchDetected: '检测到设备不匹配。',
    deviceNotFound: '未找到受信任的设备。',
    otpChallengeInvalid: '验证码请求无效或已过期。',
    otpChallengeInvalidShort: '验证码请求无效。',
    otpAlreadyUsed: '该验证码已被使用。',
    otpExpired: '验证码已过期，请重新获取。',
    otpMaxAttempts: '验证码错误次数过多，请重新获取。',
    challengeNoLongerValid: '该验证已失效或已被使用。',
    challengeAlreadyCompleted: '该验证已完成。',
    otpResendWait: '请等待 {seconds} 秒后再获取新的验证码。',
    codeResendWait: '请等待 {seconds} 秒后再获取新的代码。',
    resetCodeInvalid: '验证码不正确或已过期。',
    currentPasswordWrong: '当前密码不正确。',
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
    passwordChanged: string;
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
    passwordChanged: 'ປ່ຽນລະຫັດຜ່ານແລ້ວ. ອຸປະກອນອື່ນອອກຈາກລະບົບແລ້ວ.',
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
    passwordChanged: 'Password changed. Other devices were signed out.',
  },
  th: {
    session: 'โหลดข้อมูลเซสชันสำเร็จ',
    signIn: 'เข้าสู่ระบบสำเร็จ',
    signOut: 'ออกจากระบบสำเร็จ',
    otpRequired: 'ต้องยืนยันด้วยรหัส OTP',
    deviceVerifiedSignIn: 'ยืนยันอุปกรณ์และเข้าสู่ระบบสำเร็จ',
    otpResent: 'ส่งรหัส OTP ใหม่สำเร็จ',
    deviceRevoked: 'ยกเลิกสิทธิ์อุปกรณ์สำเร็จ',
    signInCodeSent: 'ส่งรหัสเข้าสู่ระบบไปที่อีเมลของคุณแล้ว',
    signInCodeResent: 'ส่งรหัสเข้าสู่ระบบใหม่ไปที่อีเมลของคุณแล้ว',
    passwordResetCodeSent: 'หากมีบัญชีของอีเมลนี้ เราได้ส่งรหัสตั้งรหัสผ่านใหม่ไปให้แล้ว',
    passwordResetCodeResent: 'ส่งรหัสตั้งรหัสผ่านใหม่อีกครั้งแล้ว',
    passwordReset: 'เปลี่ยนรหัสผ่านแล้ว กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่',
    passwordChanged: 'เปลี่ยนรหัสผ่านแล้ว อุปกรณ์อื่นออกจากระบบแล้ว',
  },
  zh: {
    session: '会话获取成功。',
    signIn: '登录成功。',
    signOut: '登出成功。',
    otpRequired: '需要验证码验证。',
    deviceVerifiedSignIn: '设备验证并登录成功。',
    otpResent: '验证码重新发送成功。',
    deviceRevoked: '设备已成功撤销。',
    signInCodeSent: '登录验证码已发送到您的邮箱。',
    signInCodeResent: '登录验证码已重新发送到您的邮箱。',
    passwordResetCodeSent: '如果该邮箱已有账户，我们已向其发送重置验证码。',
    passwordResetCodeResent: '新的重置验证码已发送。',
    passwordReset: '密码已更新，请使用新密码登录。',
    passwordChanged: '密码已更改，其他设备已登出。',
  },
};

const interpolate = (template: string, params?: Params): string => {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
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