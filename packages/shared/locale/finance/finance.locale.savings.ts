import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance savings feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    contributionNotZero: "Contribution cannot be 0",
    accountAmountRequired: "The account and the goal use different currencies. Enter the amount in the currency of the account too",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    contributionNotZero: "ຈຳນວນເງິນອອມຕ້ອງບໍ່ເປັນ 0",
    accountAmountRequired: "ບັນຊີ ແລະ ເປົ້າໝາຍໃຊ້ສະກຸນເງິນຕ່າງກັນ. ກະລຸນາໃສ່ຈຳນວນເງິນເປັນສະກຸນເງິນຂອງບັນຊີນຳ",
};

const enLabels = {
    goalTitle: "Goal name",
    targetAmount: "Target amount",
    targetDate: "Target date",
    contributionAmount: "Contribution amount",
    accountAmount: "Amount on the account",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    goalTitle: "ຊື່ເປົ້າໝາຍ",
    targetAmount: "ຈຳນວນເງິນເປົ້າໝາຍ",
    targetDate: "ວັນທີເປົ້າໝາຍ",
    contributionAmount: "ຈຳນວນເງິນອອມ",
    accountAmount: "ຈຳນວນເງິນໃນບັນຊີ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
