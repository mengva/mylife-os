import type { Locale } from '@/server/server/trpc/trpc.context';

// Server messages for self-registration (/register), en + lo.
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
} satisfies Record<Locale, Record<string, string>>;

export type AuthRegisterMessageKey = keyof typeof messages.en;

export const getAuthRegisterMessage = (locale: Locale | undefined, key: AuthRegisterMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
