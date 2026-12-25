import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance recurring items feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    endBeforeStart: "The end date must be on or after the start date",
    accountAmountRequired: "The account and the recurring item use different currencies. Enter the amount in the currency of the account too",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    endBeforeStart: "ວັນທີສິ້ນສຸດຕ້ອງບໍ່ກ່ອນວັນທີເລີ່ມ",
    accountAmountRequired: "ບັນຊີ ແລະ ລາຍການປະຈຳໃຊ້ສະກຸນເງິນຕ່າງກັນ. ກະລຸນາໃສ່ຈຳນວນເງິນເປັນສະກຸນຂອງບັນຊີນຳ",
};

const enLabels = {
    title: "Name",
    amount: "Amount",
    accountAmount: "Amount in the currency of the account",
    interval: "Repeat interval",
    startDate: "Start date",
    endDate: "End date",
    dueDate: "Due date",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    title: "ຊື່ລາຍການ",
    amount: "ຈຳນວນເງິນ",
    accountAmount: "ຈຳນວນເງິນເປັນສະກຸນຂອງບັນຊີ",
    interval: "ຮອບການເກີດຊ້ຳ",
    startDate: "ວັນທີເລີ່ມ",
    endDate: "ວັນທີສິ້ນສຸດ",
    dueDate: "ວັນຄົບກຳນົດ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
