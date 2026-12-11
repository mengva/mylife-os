import type { Locale } from '@/server/server/trpc/trpc.context';

const messages = {
  en: {
    invalidInput: 'The submitted data is invalid.',
    activitiesLoaded: 'Activities loaded successfully.',
    activityCreated: 'Activity created successfully.',
    activityUpdated: 'Activity updated successfully.',
    activityDeleted: 'Activity deleted successfully.',
    categoriesLoaded: 'Activity categories loaded successfully.',
    activityNotFound: 'Activity was not found.',
    categoryNotFound: 'Activity category was not found.',
    journalLoaded: 'Journal entries loaded successfully.',
    journalSaved: 'Journal entry saved successfully.',
    journalDeleted: 'Journal entry deleted successfully.',
  },
  lo: {
    invalidInput: 'ຂໍ້ມູນທີ່ສົ່ງມາບໍ່ຖືກຕ້ອງ.',
    activitiesLoaded: 'ດຶງກິດຈະກຳສຳເລັດ.',
    activityCreated: 'ສ້າງກິດຈະກຳສຳເລັດ.',
    activityUpdated: 'ແກ້ໄຂກິດຈະກຳສຳເລັດ.',
    activityDeleted: 'ລຶບກິດຈະກຳສຳເລັດ.',
    categoriesLoaded: 'ດຶງໝວດໝູ່ກິດຈະກຳສຳເລັດ.',
    activityNotFound: 'ບໍ່ພົບກິດຈະກຳ.',
    categoryNotFound: 'ບໍ່ພົບໝວດໝູ່ກິດຈະກຳ.',
    journalLoaded: 'ດຶງບັນທຶກປະຈຳວັນສຳເລັດ.',
    journalSaved: 'ບັນທຶກປະຈຳວັນສຳເລັດ.',
    journalDeleted: 'ລຶບບັນທຶກປະຈຳວັນສຳເລັດ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type DailyLifeMessageKey = keyof typeof messages.en;

export const getDailyLifeMessage = (
  locale: Locale | undefined,
  key: DailyLifeMessageKey
): string => messages[locale ?? 'en'][key] ?? messages.en[key];
