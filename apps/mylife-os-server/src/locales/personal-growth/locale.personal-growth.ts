import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side personal-growth messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    goalNotFound: 'Goal was not found.',
    goalCreated: 'Goal created.',
    goalUpdated: 'Goal saved.',
    goalDeleted: 'Goal moved to the trash.',
    goalProgressSaved: 'Progress saved.',
    habitNotFound: 'Habit was not found.',
    habitCreated: 'Habit created.',
    habitDeleted: 'Habit moved to the trash.',
    habitPaused: 'Habit paused.',
    habitResumed: 'Habit resumed.',
    habitPausedLocked: 'Resume this habit before ticking days.',
    habitDateBeforeStart: 'This day is before the habit started.',
    habitLogSaved: 'Saved.',
    learningNotFound: 'Learning record was not found.',
    learningCreated: 'Learning saved.',
    learningDeleted: 'Learning record moved to the trash.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    goalNotFound: 'ບໍ່ພົບເປົ້າໝາຍ.',
    goalCreated: 'ສ້າງເປົ້າໝາຍແລ້ວ.',
    goalUpdated: 'ບັນທຶກເປົ້າໝາຍແລ້ວ.',
    goalDeleted: 'ຍ້າຍເປົ້າໝາຍໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    goalProgressSaved: 'ບັນທຶກຄວາມຄືບໜ້າແລ້ວ.',
    habitNotFound: 'ບໍ່ພົບນິໄສ.',
    habitCreated: 'ສ້າງນິໄສແລ້ວ.',
    habitDeleted: 'ຍ້າຍນິໄສໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    habitPaused: 'ພັກນິໄສແລ້ວ.',
    habitResumed: 'ສືບຕໍ່ນິໄສແລ້ວ.',
    habitPausedLocked: 'ກະລຸນາສືບຕໍ່ນິໄສນີ້ກ່ອນໝາຍມື້.',
    habitDateBeforeStart: 'ມື້ນີ້ຢູ່ກ່ອນວັນເລີ່ມນິໄສ.',
    habitLogSaved: 'ບັນທຶກແລ້ວ.',
    learningNotFound: 'ບໍ່ພົບບັນທຶກການຮຽນ.',
    learningCreated: 'ບັນທຶກການຮຽນແລ້ວ.',
    learningDeleted: 'ຍ້າຍບັນທຶກການຮຽນໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type PersonalGrowthMessageKey = keyof typeof messages.en;

export const getPersonalGrowthMessage = (locale: Locale | undefined, key: PersonalGrowthMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
