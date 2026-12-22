import type { Locale } from '@/server/server/trpc/trpc.context';

const DEFAULT_LOCALE = 'en' as Locale;

/** The three auth emails that carry a one-time code. */
export type AuthMailKind = 'deviceVerification' | 'signInCode' | 'passwordReset';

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
