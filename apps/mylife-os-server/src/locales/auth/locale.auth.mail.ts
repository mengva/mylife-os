import type { Locale } from '@/server/server/trpc/trpc.context';

const DEFAULT_LOCALE = 'en' as Locale;

/** The auth emails that carry a one-time code. */
export type AuthMailKind = 'deviceVerification' | 'signInCode' | 'passwordReset' | 'registerCode';

/** Auth emails without a code (notices). */
export type AuthNoticeMailKind = 'registerExisting' | 'passwordChanged';

type AuthMailText = {
  subject: string;
  heading: string;
  intro: string;
  expires: string; // {minutes}
  ignore: string;
};

type AuthMailCommon = {
  codeLabel: string;
  footer: string;
};

const AUTH_MAIL_TEXT: Record<Locale, Record<AuthMailKind, AuthMailText>> = {
  en: {
    deviceVerification: {
      subject: 'MyLife OS: verify your new device',
      heading: 'Verify your device',
      intro: 'Someone signed in to your MyLife OS account from a new device. Enter this code to confirm it was you:',
      expires: 'This code expires in {minutes} minutes.',
      ignore: 'If this was not you, do not share this code and change your password right away.',
    },
    signInCode: {
      subject: 'MyLife OS: your sign-in code',
      heading: 'Your sign-in code',
      intro: 'Use this code to sign in to your MyLife OS account:',
      expires: 'This code expires in {minutes} minutes.',
      ignore: 'If you did not try to sign in, you can ignore this email.',
    },
    passwordReset: {
      subject: 'MyLife OS: reset your password',
      heading: 'Reset your password',
      intro: 'We received a request to reset the password for your MyLife OS account. Enter this code to set a new password:',
      expires: 'This code expires in {minutes} minutes.',
      ignore: 'If you did not request a password reset, you can ignore this email. Your password will not change.',
    },
    registerCode: {
      subject: 'MyLife OS: confirm your email',
      heading: 'Confirm your email',
      intro: 'Thanks for signing up for MyLife OS. Enter this code to confirm your email and create your account:',
      expires: 'This code expires in {minutes} minutes.',
      ignore: 'If you did not sign up, you can ignore this email. No account will be created.',
    },
  },
  lo: {
    deviceVerification: {
      subject: 'MyLife OS: ຢືນຢັນອຸປະກອນໃໝ່ຂອງທ່ານ',
      heading: 'ຢືນຢັນອຸປະກອນຂອງທ່ານ',
      intro: 'ມີການເຂົ້າສູ່ລະບົບບັນຊີ MyLife OS ຂອງທ່ານຈາກອຸປະກອນໃໝ່. ກະລຸນາໃສ່ລະຫັດນີ້ເພື່ອຢືນຢັນວ່າແມ່ນທ່ານ:',
      expires: 'ລະຫັດນີ້ຈະໝົດອາຍຸໃນ {minutes} ນາທີ.',
      ignore: 'ຖ້າບໍ່ແມ່ນທ່ານ, ຢ່າແບ່ງປັນລະຫັດນີ້ໃຫ້ໃຜ ແລະ ກະລຸນາປ່ຽນລະຫັດຜ່ານທັນທີ.',
    },
    signInCode: {
      subject: 'MyLife OS: ລະຫັດເຂົ້າສູ່ລະບົບຂອງທ່ານ',
      heading: 'ລະຫັດເຂົ້າສູ່ລະບົບຂອງທ່ານ',
      intro: 'ໃຊ້ລະຫັດນີ້ເພື່ອເຂົ້າສູ່ລະບົບບັນຊີ MyLife OS ຂອງທ່ານ:',
      expires: 'ລະຫັດນີ້ຈະໝົດອາຍຸໃນ {minutes} ນາທີ.',
      ignore: 'ຖ້າທ່ານບໍ່ໄດ້ພະຍາຍາມເຂົ້າສູ່ລະບົບ, ທ່ານສາມາດລະເລີຍອີເມວນີ້ໄດ້.',
    },
    passwordReset: {
      subject: 'MyLife OS: ຕັ້ງລະຫັດຜ່ານໃໝ່',
      heading: 'ຕັ້ງລະຫັດຜ່ານໃໝ່',
      intro: 'ເຮົາໄດ້ຮັບຄຳຂໍຕັ້ງລະຫັດຜ່ານໃໝ່ສຳລັບບັນຊີ MyLife OS ຂອງທ່ານ. ກະລຸນາໃສ່ລະຫັດນີ້ເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່:',
      expires: 'ລະຫັດນີ້ຈະໝົດອາຍຸໃນ {minutes} ນາທີ.',
      ignore: 'ຖ້າທ່ານບໍ່ໄດ້ຂໍຕັ້ງລະຫັດຜ່ານໃໝ່, ທ່ານສາມາດລະເລີຍອີເມວນີ້ໄດ້. ລະຫັດຜ່ານຂອງທ່ານຈະບໍ່ປ່ຽນ.',
    },
    registerCode: {
      subject: 'MyLife OS: ຢືນຢັນອີເມວຂອງທ່ານ',
      heading: 'ຢືນຢັນອີເມວຂອງທ່ານ',
      intro: 'ຂອບໃຈທີ່ລົງທະບຽນ MyLife OS. ກະລຸນາໃສ່ລະຫັດນີ້ເພື່ອຢືນຢັນອີເມວ ແລະ ສ້າງບັນຊີຂອງທ່ານ:',
      expires: 'ລະຫັດນີ້ຈະໝົດອາຍຸໃນ {minutes} ນາທີ.',
      ignore: 'ຖ້າທ່ານບໍ່ໄດ້ລົງທະບຽນ, ທ່ານສາມາດລະເລີຍອີເມວນີ້ໄດ້. ຈະບໍ່ມີການສ້າງບັນຊີ.',
    },
  },
  th: {
    deviceVerification: {
      subject: 'MyLife OS: ยืนยันอุปกรณ์ใหม่ของคุณ',
      heading: 'ยืนยันอุปกรณ์ของคุณ',
      intro: 'มีการเข้าสู่ระบบบัญชี MyLife OS ของคุณจากอุปกรณ์ใหม่ กรุณาใส่รหัสนี้เพื่อยืนยันว่าเป็นคุณ:',
      expires: 'รหัสนี้จะหมดอายุใน {minutes} นาที',
      ignore: 'หากไม่ใช่คุณ อย่าบอกรหัสนี้กับใครและกรุณาเปลี่ยนรหัสผ่านทันที',
    },
    signInCode: {
      subject: 'MyLife OS: รหัสเข้าสู่ระบบของคุณ',
      heading: 'รหัสเข้าสู่ระบบของคุณ',
      intro: 'ใช้รหัสนี้เพื่อเข้าสู่ระบบบัญชี MyLife OS ของคุณ:',
      expires: 'รหัสนี้จะหมดอายุใน {minutes} นาที',
      ignore: 'หากคุณไม่ได้พยายามเข้าสู่ระบบ คุณไม่ต้องสนใจอีเมลนี้',
    },
    passwordReset: {
      subject: 'MyLife OS: ตั้งรหัสผ่านใหม่',
      heading: 'ตั้งรหัสผ่านใหม่',
      intro: 'เราได้รับคำขอตั้งรหัสผ่านใหม่สำหรับบัญชี MyLife OS ของคุณ กรุณาใส่รหัสนี้เพื่อตั้งรหัสผ่านใหม่:',
      expires: 'รหัสนี้จะหมดอายุใน {minutes} นาที',
      ignore: 'หากคุณไม่ได้ขอตั้งรหัสผ่านใหม่ คุณไม่ต้องสนใจอีเมลนี้ รหัสผ่านของคุณจะไม่เปลี่ยน',
    },
    registerCode: {
      subject: 'MyLife OS: ยืนยันอีเมลของคุณ',
      heading: 'ยืนยันอีเมลของคุณ',
      intro: 'ขอบคุณที่ลงทะเบียน MyLife OS กรุณาใส่รหัสนี้เพื่อยืนยันอีเมลและสร้างบัญชีของคุณ:',
      expires: 'รหัสนี้จะหมดอายุใน {minutes} นาที',
      ignore: 'หากคุณไม่ได้ลงทะเบียน คุณไม่ต้องสนใจอีเมลนี้ จะไม่มีการสร้างบัญชี',
    },
  },
  zh: {
    deviceVerification: {
      subject: 'MyLife OS：验证您的新设备',
      heading: '验证您的设备',
      intro: '有人从新设备登录了您的 MyLife OS 账户。请输入此验证码以确认是您本人：',
      expires: '此验证码将在 {minutes} 分钟后过期。',
      ignore: '如果不是您本人操作，请勿分享此验证码，并立即更改密码。',
    },
    signInCode: {
      subject: 'MyLife OS：您的登录验证码',
      heading: '您的登录验证码',
      intro: '请使用此验证码登录您的 MyLife OS 账户：',
      expires: '此验证码将在 {minutes} 分钟后过期。',
      ignore: '如果您没有尝试登录，可以忽略此邮件。',
    },
    passwordReset: {
      subject: 'MyLife OS：重置您的密码',
      heading: '重置您的密码',
      intro: '我们收到了重置您 MyLife OS 账户密码的请求。请输入此验证码以设置新密码：',
      expires: '此验证码将在 {minutes} 分钟后过期。',
      ignore: '如果您没有请求重置密码，可以忽略此邮件。您的密码不会更改。',
    },
    registerCode: {
      subject: 'MyLife OS：确认您的邮箱',
      heading: '确认您的邮箱',
      intro: '感谢您注册 MyLife OS。请输入此验证码以确认邮箱并创建您的账户：',
      expires: '此验证码将在 {minutes} 分钟后过期。',
      ignore: '如果您没有注册，可以忽略此邮件。不会创建任何账户。',
    },
  },
};

type AuthNoticeMailText = {
  subject: string;
  heading: string;
  intro: string;
  ignore: string;
};

const AUTH_NOTICE_MAIL_TEXT: Record<Locale, Record<AuthNoticeMailKind, AuthNoticeMailText>> = {
  en: {
    registerExisting: {
      subject: 'MyLife OS: you already have an account',
      heading: 'You already have an account',
      intro: 'Someone tried to create a new MyLife OS account with this email. This email already has an account, so no new account was created. You can sign in, or use "Forgot password" if you do not remember your password.',
      ignore: 'If this was not you, you can ignore this email. Your account has not changed.',
    },
    passwordChanged: {
      subject: 'MyLife OS: your password was changed',
      heading: 'Your password was changed',
      intro: 'The password of your MyLife OS account was changed, and your other devices were signed out.',
      ignore: 'If this was not you, choose "Forgot password" on the sign-in page now to set a new password, then remove devices you do not know in your profile.',
    },
  },
  lo: {
    registerExisting: {
      subject: 'MyLife OS: ທ່ານມີບັນຊີແລ້ວ',
      heading: 'ທ່ານມີບັນຊີແລ້ວ',
      intro: 'ມີຄົນພະຍາຍາມສ້າງບັນຊີ MyLife OS ໃໝ່ດ້ວຍອີເມວນີ້. ອີເມວນີ້ມີບັນຊີຢູ່ແລ້ວ ຈຶ່ງບໍ່ໄດ້ສ້າງບັນຊີໃໝ່. ທ່ານສາມາດເຂົ້າສູ່ລະບົບ ຫຼື ໃຊ້ "ລືມລະຫັດຜ່ານ" ຖ້າຈື່ລະຫັດຜ່ານບໍ່ໄດ້.',
      ignore: 'ຖ້າບໍ່ແມ່ນທ່ານ, ທ່ານສາມາດລະເລີຍອີເມວນີ້ໄດ້. ບັນຊີຂອງທ່ານບໍ່ມີການປ່ຽນແປງ.',
    },
    passwordChanged: {
      subject: 'MyLife OS: ລະຫັດຜ່ານຂອງທ່ານຖືກປ່ຽນແລ້ວ',
      heading: 'ລະຫັດຜ່ານຂອງທ່ານຖືກປ່ຽນແລ້ວ',
      intro: 'ລະຫັດຜ່ານຂອງບັນຊີ MyLife OS ຂອງທ່ານຖືກປ່ຽນແລ້ວ ແລະ ອຸປະກອນອື່ນຂອງທ່ານອອກຈາກລະບົບແລ້ວ.',
      ignore: 'ຖ້າບໍ່ແມ່ນທ່ານ, ໃຫ້ເລືອກ "ລືມລະຫັດຜ່ານ" ໃນໜ້າເຂົ້າສູ່ລະບົບດຽວນີ້ ເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່ ແລ້ວລຶບອຸປະກອນທີ່ທ່ານບໍ່ຮູ້ຈັກອອກໃນໂປຣໄຟລ໌ຂອງທ່ານ.',
    },
  },
  th: {
    registerExisting: {
      subject: 'MyLife OS: คุณมีบัญชีอยู่แล้ว',
      heading: 'คุณมีบัญชีอยู่แล้ว',
      intro: 'มีคนพยายามสร้างบัญชี MyLife OS ใหม่ด้วยอีเมลนี้ อีเมลนี้มีบัญชีอยู่แล้ว จึงไม่ได้สร้างบัญชีใหม่ คุณสามารถเข้าสู่ระบบ หรือใช้ "ลืมรหัสผ่าน" หากจำรหัสผ่านไม่ได้',
      ignore: 'หากไม่ใช่คุณ คุณไม่ต้องสนใจอีเมลนี้ บัญชีของคุณไม่มีการเปลี่ยนแปลง',
    },
    passwordChanged: {
      subject: 'MyLife OS: รหัสผ่านของคุณถูกเปลี่ยนแล้ว',
      heading: 'รหัสผ่านของคุณถูกเปลี่ยนแล้ว',
      intro: 'รหัสผ่านของบัญชี MyLife OS ของคุณถูกเปลี่ยนแล้ว และอุปกรณ์อื่นของคุณออกจากระบบแล้ว',
      ignore: 'หากไม่ใช่คุณ ให้เลือก "ลืมรหัสผ่าน" ในหน้าเข้าสู่ระบบทันทีเพื่อตั้งรหัสผ่านใหม่ แล้วนำอุปกรณ์ที่คุณไม่รู้จักออกในโปรไฟล์ของคุณ',
    },
  },
  zh: {
    registerExisting: {
      subject: 'MyLife OS：您已有账户',
      heading: '您已有账户',
      intro: '有人尝试使用此邮箱创建新的 MyLife OS 账户。该邮箱已有账户，因此没有创建新账户。您可以直接登录；如果忘记密码，请使用“忘记密码”。',
      ignore: '如果不是您本人操作，可以忽略此邮件。您的账户没有任何更改。',
    },
    passwordChanged: {
      subject: 'MyLife OS：您的密码已更改',
      heading: '您的密码已更改',
      intro: '您的 MyLife OS 账户密码已更改，其他设备已登出。',
      ignore: '如果不是您本人操作，请立即在登录页面选择“忘记密码”设置新密码，然后在个人资料中移除您不认识的设备。',
    },
  },
};

const AUTH_MAIL_COMMON: Record<Locale, AuthMailCommon> = {
  en: {
    codeLabel: 'Your code',
    footer: 'MyLife OS · Plan your days, build habits and track every kip.',
  },
  lo: {
    codeLabel: 'ລະຫັດຂອງທ່ານ',
    footer: 'MyLife OS · ວາງແຜນແຕ່ລະມື້, ສ້າງນິໄສ ແລະ ຕິດຕາມທຸກກີບ.',
  },
  th: {
    codeLabel: 'รหัสของคุณ',
    footer: 'MyLife OS · วางแผนแต่ละวัน สร้างนิสัย และติดตามทุกกีบ',
  },
  zh: {
    codeLabel: '您的验证码',
    footer: 'MyLife OS · 规划每一天，培养好习惯，记录每一笔基普。',
  },
};

const interpolate = (template: string, params: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );

/** All text for one auth email, already translated and interpolated. */
export const getAuthMailText = (
  locale: Locale | undefined,
  kind: AuthMailKind,
  params: { minutes: number }
) => {
  const resolved = locale && AUTH_MAIL_TEXT[locale] ? locale : DEFAULT_LOCALE;
  const text = AUTH_MAIL_TEXT[resolved][kind];
  return {
    lang: resolved,
    ...AUTH_MAIL_COMMON[resolved],
    ...text,
    expires: interpolate(text.expires, params),
  };
};

/** All text for one auth notice email (no code), already translated. */
export const getAuthNoticeMailText = (locale: Locale | undefined, kind: AuthNoticeMailKind) => {
  const resolved = locale && AUTH_NOTICE_MAIL_TEXT[locale] ? locale : DEFAULT_LOCALE;
  return {
    lang: resolved,
    ...AUTH_MAIL_COMMON[resolved],
    ...AUTH_NOTICE_MAIL_TEXT[resolved][kind],
  };
};
