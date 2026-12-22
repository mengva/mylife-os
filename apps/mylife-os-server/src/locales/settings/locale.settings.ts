import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side settings messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    profileNotFound: 'Your account was not found.',
    profileUpdated: 'Profile saved.',
    preferencesUpdated: 'Preferences saved.',
    auditLogNotFound: 'This activity record was not found.',
    backupExported: 'Backup file is ready.',
    auditProfileUpdated: 'Updated profile',
    auditPreferencesUpdated: 'Updated preferences',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    profileNotFound: 'ບໍ່ພົບບັນຊີຂອງທ່ານ.',
    profileUpdated: 'ບັນທຶກໂປຣໄຟລ໌ແລ້ວ.',
    preferencesUpdated: 'ບັນທຶກການຕັ້ງຄ່າແລ້ວ.',
    auditLogNotFound: 'ບໍ່ພົບບັນທຶກກິດຈະກຳນີ້.',
    backupExported: 'ໄຟລ໌ສຳຮອງຂໍ້ມູນພ້ອມແລ້ວ.',
    auditProfileUpdated: 'ແກ້ໄຂໂປຣໄຟລ໌',
    auditPreferencesUpdated: 'ແກ້ໄຂການຕັ້ງຄ່າ',
  },
} satisfies Record<Locale, Record<string, string>>;

export type SettingsMessageKey = keyof typeof messages.en;

export const getSettingsMessage = (locale: Locale | undefined, key: SettingsMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
