import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance debts feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    paymentExceedsRemaining: "Payment cannot be more than the amount still owed",
    accountAmountRequired: "The account and the debt use different currencies. Enter the amount in the currency of the account too",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    paymentExceedsRemaining: "ຈຳນວນທີ່ຊຳລະຕ້ອງບໍ່ເກີນຍອດໜີ້ທີ່ຍັງເຫຼືອ",
    accountAmountRequired: "ບັນຊີ ແລະ ໜີ້ໃຊ້ສະກຸນເງິນຕ່າງກັນ. ກະລຸນາໃສ່ຈຳນວນເງິນເປັນສະກຸນຂອງບັນຊີນຳ",
};

const enLabels = {
    personName: "Person name",
    debtTitle: "Title",
    principalAmount: "Amount",
    dueDate: "Due date",
    paymentAmount: "Payment amount",
    accountAmount: "Amount in the account",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    personName: "ຊື່ບຸກຄົນ",
    debtTitle: "ຫົວຂໍ້",
    principalAmount: "ຈຳນວນເງິນ",
    dueDate: "ວັນຄົບກຳນົດ",
    paymentAmount: "ຈຳນວນເງິນທີ່ຊຳລະ",
    accountAmount: "ຈຳນວນເງິນໃນບັນຊີ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
