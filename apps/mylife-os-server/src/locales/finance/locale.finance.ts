import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side finance messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    // accounts
    accountCreated: 'Account created successfully.',
    accountUpdated: 'Account updated successfully.',
    accountDeleted: 'Account moved to the trash.',
    accountNotFound: 'Account was not found.',
    accountInactive: 'This account is archived. Choose an active account.',
    accountInUse: 'This account has transactions, transfers or debt payments. Archive it instead of deleting it.',
    // transfers
    transferCreated: 'Transfer saved successfully.',
    transferDeleted: 'Transfer moved to the trash.',
    transferNotFound: 'Transfer was not found.',
    // categories
    categoryCreated: 'Category created successfully.',
    categoryUpdated: 'Category updated successfully.',
    categoryDeleted: 'Category moved to the trash.',
    categoryNotFound: 'Category was not found.',
    categoryNameTaken: 'A category with this name and type already exists.',
    categoryInactive: 'This category is archived. Choose an active category.',
    categoryTypeMismatch: 'The category type must match the transaction type.',
    categoryMustBeExpense: 'Only expense categories can have a budget.',
    categoryHasTransactions: 'This category is used by transactions, so its type cannot change.',
    // transactions
    transactionCreated: 'Transaction saved successfully.',
    transactionUpdated: 'Transaction updated successfully.',
    transactionDeleted: 'Transaction moved to the trash.',
    transactionNotFound: 'Transaction was not found.',
    transactionLinkedToDebt: 'This transaction belongs to a debt payment. Delete the payment from Debts instead.',
    // budgets
    budgetSaved: 'Budget saved successfully.',
    budgetNotFound: 'Budget was not found. Save the monthly budget first.',
    categoryBudgetSaved: 'Category budget saved successfully.',
    categoryBudgetDeleted: 'Budget line moved to the trash.',
    categoryBudgetNotFound: 'Category budget was not found.',
    // savings
    savingsGoalCreated: 'Savings goal created successfully.',
    savingsGoalUpdated: 'Savings goal updated successfully.',
    savingsGoalDeleted: 'Savings goal moved to the trash.',
    savingsGoalNotFound: 'Savings goal was not found.',
    contributionAdded: 'Contribution saved successfully.',
    contributionDeleted: 'Contribution moved to the trash.',
    contributionNotFound: 'Contribution was not found.',
    withdrawalExceedsSaved: 'You cannot withdraw more than the amount saved.',
    // debts
    debtCreated: 'Debt saved successfully.',
    debtUpdated: 'Debt updated successfully.',
    debtDeleted: 'Debt moved to the trash.',
    debtNotFound: 'Debt was not found.',
    debtNotActive: 'Payments can only be added to an active debt.',
    principalBelowPaid: 'The amount cannot be less than what has already been paid.',
    paymentAdded: 'Payment saved successfully.',
    paymentDeleted: 'Payment moved to the trash.',
    paymentNotFound: 'Payment was not found.',
    debtPaymentNote: 'Debt payment: {person}',
    // contacts
    contactCreated: 'Contact saved successfully.',
    contactUpdated: 'Contact updated successfully.',
    contactDeleted: 'Contact deleted.',
    contactNotFound: 'Contact was not found.',
    contactNameTaken: 'You already have a contact with this name.',
    contactPhotoUpdated: 'Contact photo updated.',
    contactPhotoRemoved: 'Contact photo removed.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    accountCreated: 'ສ້າງບັນຊີສຳເລັດ.',
    accountUpdated: 'ແກ້ໄຂບັນຊີສຳເລັດ.',
    accountDeleted: 'ຍ້າຍບັນຊີໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    accountNotFound: 'ບໍ່ພົບບັນຊີ.',
    accountInactive: 'ບັນຊີນີ້ຖືກເກັບໄວ້ແລ້ວ. ກະລຸນາເລືອກບັນຊີທີ່ໃຊ້ງານຢູ່.',
    accountInUse: 'ບັນຊີນີ້ມີລາຍການ, ການໂອນ ຫຼື ການຊຳລະໜີ້ແລ້ວ. ກະລຸນາເກັບບັນຊີໄວ້ແທນການລຶບ.',
    transferCreated: 'ບັນທຶກການໂອນສຳເລັດ.',
    transferDeleted: 'ຍ້າຍການໂອນໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    transferNotFound: 'ບໍ່ພົບການໂອນ.',
    categoryCreated: 'ສ້າງໝວດໝູ່ສຳເລັດ.',
    categoryUpdated: 'ແກ້ໄຂໝວດໝູ່ສຳເລັດ.',
    categoryDeleted: 'ຍ້າຍໝວດໝູ່ໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    categoryNotFound: 'ບໍ່ພົບໝວດໝູ່.',
    categoryNameTaken: 'ມີໝວດໝູ່ຊື່ ແລະ ປະເພດນີ້ແລ້ວ.',
    categoryInactive: 'ໝວດໝູ່ນີ້ຖືກເກັບໄວ້ແລ້ວ. ກະລຸນາເລືອກໝວດໝູ່ທີ່ໃຊ້ງານຢູ່.',
    categoryTypeMismatch: 'ປະເພດໝວດໝູ່ຕ້ອງກົງກັບປະເພດລາຍການ.',
    categoryMustBeExpense: 'ມີແຕ່ໝວດໝູ່ລາຍຈ່າຍເທົ່ານັ້ນທີ່ຕັ້ງງົບປະມານໄດ້.',
    categoryHasTransactions: 'ໝວດໝູ່ນີ້ຖືກໃຊ້ໃນລາຍການແລ້ວ ຈຶ່ງປ່ຽນປະເພດບໍ່ໄດ້.',
    transactionCreated: 'ບັນທຶກລາຍການສຳເລັດ.',
    transactionUpdated: 'ແກ້ໄຂລາຍການສຳເລັດ.',
    transactionDeleted: 'ຍ້າຍລາຍການໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    transactionNotFound: 'ບໍ່ພົບລາຍການ.',
    transactionLinkedToDebt: 'ລາຍການນີ້ເປັນການຊຳລະໜີ້. ກະລຸນາລຶບການຊຳລະຢູ່ໜ້າໜີ້ສິນແທນ.',
    budgetSaved: 'ບັນທຶກງົບປະມານສຳເລັດ.',
    budgetNotFound: 'ບໍ່ພົບງົບປະມານ. ກະລຸນາບັນທຶກງົບປະມານປະຈຳເດືອນກ່ອນ.',
    categoryBudgetSaved: 'ບັນທຶກງົບປະມານໝວດໝູ່ສຳເລັດ.',
    categoryBudgetDeleted: 'ຍ້າຍງົບປະມານໝວດໝູ່ໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    categoryBudgetNotFound: 'ບໍ່ພົບງົບປະມານໝວດໝູ່.',
    savingsGoalCreated: 'ສ້າງເປົ້າໝາຍເງິນອອມສຳເລັດ.',
    savingsGoalUpdated: 'ແກ້ໄຂເປົ້າໝາຍເງິນອອມສຳເລັດ.',
    savingsGoalDeleted: 'ຍ້າຍເປົ້າໝາຍເງິນອອມໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    savingsGoalNotFound: 'ບໍ່ພົບເປົ້າໝາຍເງິນອອມ.',
    contributionAdded: 'ບັນທຶກເງິນອອມສຳເລັດ.',
    contributionDeleted: 'ຍ້າຍລາຍການເງິນອອມໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    contributionNotFound: 'ບໍ່ພົບລາຍການເງິນອອມ.',
    withdrawalExceedsSaved: 'ບໍ່ສາມາດຖອນເກີນຈຳນວນທີ່ອອມໄວ້.',
    debtCreated: 'ບັນທຶກໜີ້ສຳເລັດ.',
    debtUpdated: 'ແກ້ໄຂໜີ້ສຳເລັດ.',
    debtDeleted: 'ຍ້າຍໜີ້ໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    debtNotFound: 'ບໍ່ພົບໜີ້.',
    debtNotActive: 'ເພີ່ມການຊຳລະໄດ້ສະເພາະໜີ້ທີ່ຍັງຄ້າງຢູ່ເທົ່ານັ້ນ.',
    principalBelowPaid: 'ຈຳນວນເງິນຕ້ອງບໍ່ໜ້ອຍກວ່າຈຳນວນທີ່ຊຳລະໄປແລ້ວ.',
    paymentAdded: 'ບັນທຶກການຊຳລະສຳເລັດ.',
    paymentDeleted: 'ຍ້າຍການຊຳລະໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
    paymentNotFound: 'ບໍ່ພົບການຊຳລະ.',
    debtPaymentNote: 'ຊຳລະໜີ້: {person}',
    contactCreated: 'ບັນທຶກຜູ້ຕິດຕໍ່ສຳເລັດ.',
    contactUpdated: 'ແກ້ໄຂຜູ້ຕິດຕໍ່ສຳເລັດ.',
    contactDeleted: 'ລຶບຜູ້ຕິດຕໍ່ແລ້ວ.',
    contactNotFound: 'ບໍ່ພົບຜູ້ຕິດຕໍ່.',
    contactNameTaken: 'ທ່ານມີຜູ້ຕິດຕໍ່ຊື່ນີ້ແລ້ວ.',
    contactPhotoUpdated: 'ປ່ຽນຮູບຜູ້ຕິດຕໍ່ແລ້ວ.',
    contactPhotoRemoved: 'ລຶບຮູບຜູ້ຕິດຕໍ່ແລ້ວ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type FinanceMessageKey = keyof typeof messages.en;

export const getFinanceMessage = (
  locale: Locale | undefined,
  key: FinanceMessageKey,
  params?: Record<string, string | number>
): string => {
  const template = messages[locale ?? 'en']?.[key] ?? messages.en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
};
