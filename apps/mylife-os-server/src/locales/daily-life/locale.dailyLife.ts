import type { Locale } from '@/server/server/trpc/trpc.context';

const messages = {
  en: {
    invalidInput: 'The submitted data is invalid.',
    activitiesLoaded: 'Activities loaded successfully.',
    activityCreated: 'Activity created successfully.',
    activityUpdated: 'Activity updated successfully.',
    activityDeleted: 'Activity moved to the trash.',
    categoriesLoaded: 'Activity categories loaded successfully.',
    activityNotFound: 'Activity was not found.',
    categoryNotFound: 'Activity category was not found.',
    journalLoaded: 'Journal entries loaded successfully.',
    journalSaved: 'Journal entry saved successfully.',
    journalDeleted: 'Journal entry moved to the trash.',
    moodSaved: 'Mood saved successfully.',
    activityCompleted: 'Activity marked as completed.',
    activityReopened: 'Activity marked as not completed.',
    categoryCreated: 'Activity category created successfully.',
    categoryExists: 'An activity category with this name already exists.',
    journalNotFound: 'No journal entry for this day.',
    serverError: 'Something went wrong. Please try again.',
  },
  lo: {
    invalidInput: 'ຂໍ້ມູນທີ່ສົ່ງມາບໍ່ຖືກຕ້ອງ.',
    activitiesLoaded: 'ດຶງກິດຈະກຳສຳເລັດ.',
    activityCreated: 'ສ້າງກິດຈະກຳສຳເລັດ.',
    activityUpdated: 'ແກ້ໄຂກິດຈະກຳສຳເລັດ.',
    activityDeleted: 'ຍ້າຍກິດຈະກຳໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    categoriesLoaded: 'ດຶງໝວດໝູ່ກິດຈະກຳສຳເລັດ.',
    activityNotFound: 'ບໍ່ພົບກິດຈະກຳ.',
    categoryNotFound: 'ບໍ່ພົບໝວດໝູ່ກິດຈະກຳ.',
    journalLoaded: 'ດຶງບັນທຶກປະຈຳວັນສຳເລັດ.',
    journalSaved: 'ບັນທຶກປະຈຳວັນສຳເລັດ.',
    journalDeleted: 'ຍ້າຍບັນທຶກປະຈຳວັນໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    moodSaved: 'ບັນທຶກອາລົມສຳເລັດ.',
    activityCompleted: 'ໝາຍກິດຈະກຳວ່າສຳເລັດແລ້ວ.',
    activityReopened: 'ໝາຍກິດຈະກຳວ່າຍັງບໍ່ສຳເລັດ.',
    categoryCreated: 'ສ້າງໝວດໝູ່ກິດຈະກຳສຳເລັດ.',
    categoryExists: 'ມີໝວດໝູ່ກິດຈະກຳຊື່ນີ້ແລ້ວ.',
    journalNotFound: 'ບໍ່ມີບັນທຶກປະຈຳວັນຂອງມື້ນີ້.',
    serverError: 'ມີບາງຢ່າງຜິດພາດ. ກະລຸນາລອງໃໝ່.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type DailyLifeMessageKey = keyof typeof messages.en;

export const getDailyLifeMessage = (
  locale: Locale | undefined,
  key: DailyLifeMessageKey
): string => messages[locale ?? 'en'][key] ?? messages.en[key];
