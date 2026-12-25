import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side settings messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    profileNotFound: 'Your account was not found.',
    profileUpdated: 'Profile saved.',
    avatarUpdated: 'Profile photo saved.',
    avatarRemoved: 'Profile photo removed.',
    preferencesUpdated: 'Preferences saved.',
    auditLogNotFound: 'This activity record was not found.',
    backupExported: 'Backup file is ready.',
    auditProfileUpdated: 'Updated profile',
    auditAvatarUpdated: 'Changed profile photo',
    auditAvatarRemoved: 'Removed profile photo',
    auditPreferencesUpdated: 'Updated preferences',
    trashRestored: 'Restored.',
    trashDeletedForever: 'Deleted forever.',
    trashEmptied: 'Trash emptied.',
    trashItemNotFound: 'This item is no longer in the trash.',
    trashRestoreJournalExists:
      'This day already has a journal entry. Delete that entry first if you want this one back.',
    trashRestoreAccountMissing: 'The account of this transaction no longer exists, so it cannot be restored.',
    trashRestoreTransferAccountMissing:
      'One of the accounts of this transfer no longer exists, so it cannot be restored.',
    trashRestoreCategoryExists:
      'A category with the same name and type already exists. Rename or delete it, then restore this one.',
    trashRestoreDebtAccountMissing:
      'An account used by a payment of this debt no longer exists, so the debt cannot be restored. Restore that account first.',
    trashRestoreSavingsAccountMissing:
      'An account used by a contribution of this goal no longer exists, so the goal cannot be restored. Restore that account first.',
    trashRestoreBudgetMonthMissing:
      'The monthly budget of this line no longer exists, so the line cannot be restored.',
    trashRestoreBudgetCategoryMissing:
      'The category of this budget line is gone. Restore the category first, then this line.',
    trashRestoreBudgetLineExists:
      'This month already has a budget line for this category. Delete or change that one first.',
    trashRestorePaymentDebtMissing: 'The debt of this payment is gone. Restore the debt first, then this payment.',
    trashRestorePaymentDebtNotActive:
      'This payment cannot be restored because its debt is no longer active.',
    trashRestorePaymentExceedsDebt:
      'Restoring this payment would pay more than the debt. Delete or change another payment first.',
    trashRestoreContributionGoalMissing:
      'The savings goal of this contribution is gone. Restore the goal first, then this contribution.',
    trashRestoreContributionExceedsSaved:
      'Restoring this withdrawal would take out more than the goal holds now.',
    trashRestoreCurrencyChanged:
      'An account of this item now uses another currency, so its amount no longer fits. It cannot be restored.',
    trashRestoreParentCurrencyChanged:
      'The debt or savings goal of this item now uses another currency, so its amount no longer fits. It cannot be restored.',
    trashRestoreConflict: 'This item could not be restored because related data has changed.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    profileNotFound: 'ບໍ່ພົບບັນຊີຂອງທ່ານ.',
    profileUpdated: 'ບັນທຶກໂປຣໄຟລ໌ແລ້ວ.',
    avatarUpdated: 'ບັນທຶກຮູບໂປຣໄຟລ໌ແລ້ວ.',
    avatarRemoved: 'ລຶບຮູບໂປຣໄຟລ໌ແລ້ວ.',
    preferencesUpdated: 'ບັນທຶກການຕັ້ງຄ່າແລ້ວ.',
    auditLogNotFound: 'ບໍ່ພົບບັນທຶກກິດຈະກຳນີ້.',
    backupExported: 'ໄຟລ໌ສຳຮອງຂໍ້ມູນພ້ອມແລ້ວ.',
    auditProfileUpdated: 'ແກ້ໄຂໂປຣໄຟລ໌',
    auditAvatarUpdated: 'ປ່ຽນຮູບໂປຣໄຟລ໌',
    auditAvatarRemoved: 'ລຶບຮູບໂປຣໄຟລ໌',
    auditPreferencesUpdated: 'ແກ້ໄຂການຕັ້ງຄ່າ',
    trashRestored: 'ກູ້ຄືນແລ້ວ.',
    trashDeletedForever: 'ລຶບຖາວອນແລ້ວ.',
    trashEmptied: 'ລ້າງຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    trashItemNotFound: 'ລາຍການນີ້ບໍ່ຢູ່ໃນຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    trashRestoreJournalExists: 'ມື້ນີ້ມີບັນທຶກປະຈຳວັນແລ້ວ. ຖ້າຕ້ອງການກູ້ຄືນອັນນີ້, ກະລຸນາລຶບອັນທີ່ມີຢູ່ກ່ອນ.',
    trashRestoreAccountMissing: 'ບັນຊີຂອງລາຍການນີ້ບໍ່ມີແລ້ວ, ຈຶ່ງກູ້ຄືນບໍ່ໄດ້.',
    trashRestoreTransferAccountMissing: 'ບັນຊີໃດໜຶ່ງຂອງການໂອນນີ້ບໍ່ມີແລ້ວ, ຈຶ່ງກູ້ຄືນບໍ່ໄດ້.',
    trashRestoreCategoryExists: 'ມີໝວດໝູ່ທີ່ມີຊື່ ແລະ ປະເພດດຽວກັນແລ້ວ. ກະລຸນາປ່ຽນຊື່ ຫຼື ລຶບອັນນັ້ນກ່ອນ, ແລ້ວຈຶ່ງກູ້ຄືນອັນນີ້.',
    trashRestoreDebtAccountMissing: 'ບັນຊີທີ່ໃຊ້ຊຳລະໜີ້ນີ້ບໍ່ມີແລ້ວ, ຈຶ່ງກູ້ຄືນໜີ້ບໍ່ໄດ້. ກະລຸນາກູ້ຄືນບັນຊີນັ້ນກ່ອນ.',
    trashRestoreSavingsAccountMissing: 'ບັນຊີທີ່ໃຊ້ກັບເງິນອອມຂອງເປົ້າໝາຍນີ້ບໍ່ມີແລ້ວ, ຈຶ່ງກູ້ຄືນເປົ້າໝາຍບໍ່ໄດ້. ກະລຸນາກູ້ຄືນບັນຊີນັ້ນກ່ອນ.',
    trashRestoreBudgetMonthMissing: 'ງົບປະມານເດືອນຂອງລາຍການນີ້ບໍ່ມີແລ້ວ, ຈຶ່ງກູ້ຄືນບໍ່ໄດ້.',
    trashRestoreBudgetCategoryMissing: 'ໝວດໝູ່ຂອງງົບປະມານນີ້ບໍ່ມີແລ້ວ. ກະລຸນາກູ້ຄືນໝວດໝູ່ກ່ອນ, ແລ້ວຈຶ່ງກູ້ຄືນລາຍການນີ້.',
    trashRestoreBudgetLineExists: 'ເດືອນນີ້ມີງົບປະມານຂອງໝວດໝູ່ນີ້ແລ້ວ. ກະລຸນາລຶບ ຫຼື ແກ້ໄຂອັນນັ້ນກ່ອນ.',
    trashRestorePaymentDebtMissing: 'ໜີ້ຂອງການຊຳລະນີ້ບໍ່ມີແລ້ວ. ກະລຸນາກູ້ຄືນໜີ້ກ່ອນ, ແລ້ວຈຶ່ງກູ້ຄືນການຊຳລະນີ້.',
    trashRestorePaymentDebtNotActive: 'ກູ້ຄືນການຊຳລະນີ້ບໍ່ໄດ້ ເພາະໜີ້ບໍ່ໄດ້ຄ້າງຢູ່ແລ້ວ.',
    trashRestorePaymentExceedsDebt: 'ຖ້າກູ້ຄືນການຊຳລະນີ້ຈະຊຳລະເກີນຈຳນວນໜີ້. ກະລຸນາລຶບ ຫຼື ແກ້ໄຂການຊຳລະອື່ນກ່ອນ.',
    trashRestoreContributionGoalMissing: 'ເປົ້າໝາຍເງິນອອມຂອງລາຍການນີ້ບໍ່ມີແລ້ວ. ກະລຸນາກູ້ຄືນເປົ້າໝາຍກ່ອນ, ແລ້ວຈຶ່ງກູ້ຄືນລາຍການນີ້.',
    trashRestoreContributionExceedsSaved: 'ຖ້າກູ້ຄືນການຖອນນີ້ຈະຖອນເກີນຈຳນວນທີ່ອອມໄວ້ຕອນນີ້.',
    trashRestoreCurrencyChanged: 'ບັນຊີຂອງລາຍການນີ້ປ່ຽນໄປໃຊ້ສະກຸນເງິນອື່ນແລ້ວ ຈຳນວນເງິນຈຶ່ງບໍ່ກົງກັນ, ກູ້ຄືນບໍ່ໄດ້.',
    trashRestoreParentCurrencyChanged: 'ໜີ້ ຫຼື ເປົ້າໝາຍເງິນອອມຂອງລາຍການນີ້ປ່ຽນໄປໃຊ້ສະກຸນເງິນອື່ນແລ້ວ ຈຳນວນເງິນຈຶ່ງບໍ່ກົງກັນ, ກູ້ຄືນບໍ່ໄດ້.',
    trashRestoreConflict: 'ກູ້ຄືນລາຍການນີ້ບໍ່ໄດ້ ເພາະຂໍ້ມູນທີ່ກ່ຽວຂ້ອງມີການປ່ຽນແປງ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type SettingsMessageKey = keyof typeof messages.en;

export const getSettingsMessage = (locale: Locale | undefined, key: SettingsMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
