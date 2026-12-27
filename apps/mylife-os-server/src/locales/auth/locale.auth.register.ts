import type { Locale } from '@/server/server/trpc/trpc.context';

// Server messages for self-registration (/register), en + lo + th + zh.
const messages = {
  en: {
    registrationClosed: 'Registration is closed. Please ask an administrator to create your account.',
    codeSent: 'We sent a 6-digit code to your email. Enter it to create your account.',
    codeResent: 'A new code has been sent.',
    codeInvalid: 'The code is incorrect or has expired.',
    emailTaken: 'This email already has an account. Please sign in instead.',
    phoneTaken: 'This phone number is already used by another account. Please go back and use a different number.',
    // Shown under the inputs: the email / phone is already registered (checked before any code is sent).
    emailRegistered: 'This email address is already registered.',
    phoneRegistered: 'This phone number is already registered.',
    detailsRegistered: 'Please change the email address or phone number that is already registered.',
    registered: 'Your account has been created. Welcome to MyLife OS!',
    auditRegistered: 'Created account (self-registration)',
  },
  lo: {
    registrationClosed: 'ປິດການລົງທະບຽນແລ້ວ. ກະລຸນາໃຫ້ຜູ້ດູແລລະບົບສ້າງບັນຊີໃຫ້ທ່ານ.',
    codeSent: 'ເຮົາໄດ້ສົ່ງລະຫັດ 6 ຕົວເລກໄປຫາອີເມວຂອງທ່ານແລ້ວ. ກະລຸນາໃສ່ລະຫັດເພື່ອສ້າງບັນຊີ.',
    codeResent: 'ສົ່ງລະຫັດໃໝ່ແລ້ວ.',
    codeInvalid: 'ລະຫັດບໍ່ຖືກຕ້ອງ ຫຼື ໝົດອາຍຸແລ້ວ.',
    emailTaken: 'ອີເມວນີ້ມີບັນຊີແລ້ວ. ກະລຸນາເຂົ້າສູ່ລະບົບແທນ.',
    phoneTaken: 'ເບີໂທນີ້ຖືກໃຊ້ກັບບັນຊີອື່ນແລ້ວ. ກະລຸນາກັບໄປໃຊ້ເບີອື່ນ.',
    emailRegistered: 'ອີເມວນີ້ຖືກລົງທະບຽນແລ້ວ.',
    phoneRegistered: 'ເບີໂທນີ້ຖືກລົງທະບຽນແລ້ວ.',
    detailsRegistered: 'ກະລຸນາປ່ຽນອີເມວ ຫຼື ເບີໂທທີ່ຖືກລົງທະບຽນແລ້ວ.',
    registered: 'ສ້າງບັນຊີຂອງທ່ານແລ້ວ. ຍິນດີຕ້ອນຮັບສູ່ MyLife OS!',
    auditRegistered: 'ສ້າງບັນຊີ (ລົງທະບຽນເອງ)',
  },
  th: {
    registrationClosed: 'ปิดรับการลงทะเบียนแล้ว กรุณาให้ผู้ดูแลระบบสร้างบัญชีให้คุณ',
    codeSent: 'เราได้ส่งรหัส 6 หลักไปที่อีเมลของคุณแล้ว กรุณาใส่รหัสเพื่อสร้างบัญชี',
    codeResent: 'ส่งรหัสใหม่แล้ว',
    codeInvalid: 'รหัสไม่ถูกต้องหรือหมดอายุแล้ว',
    emailTaken: 'อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบแทน',
    phoneTaken: 'เบอร์โทรศัพท์นี้ถูกใช้กับบัญชีอื่นแล้ว กรุณากลับไปใช้เบอร์อื่น',
    emailRegistered: 'อีเมลนี้ลงทะเบียนแล้ว',
    phoneRegistered: 'เบอร์โทรศัพท์นี้ลงทะเบียนแล้ว',
    detailsRegistered: 'กรุณาเปลี่ยนอีเมลหรือเบอร์โทรศัพท์ที่ลงทะเบียนไว้แล้ว',
    registered: 'สร้างบัญชีของคุณแล้ว ยินดีต้อนรับสู่ MyLife OS!',
    auditRegistered: 'สร้างบัญชี (ลงทะเบียนเอง)',
  },
  zh: {
    registrationClosed: '注册已关闭，请联系管理员为您创建账户。',
    codeSent: '我们已向您的邮箱发送 6 位验证码，请输入以创建账户。',
    codeResent: '新的验证码已发送。',
    codeInvalid: '验证码不正确或已过期。',
    emailTaken: '该邮箱已有账户，请直接登录。',
    phoneTaken: '该电话号码已被其他账户使用，请返回并使用其他号码。',
    emailRegistered: '该邮箱已注册。',
    phoneRegistered: '该电话号码已注册。',
    detailsRegistered: '请更改已注册的邮箱或电话号码。',
    registered: '您的账户已创建，欢迎使用 MyLife OS！',
    auditRegistered: '创建账户（自助注册）',
  },
} satisfies Record<Locale, Record<string, string>>;

export type AuthRegisterMessageKey = keyof typeof messages.en;

export const getAuthRegisterMessage = (locale: Locale | undefined, key: AuthRegisterMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
