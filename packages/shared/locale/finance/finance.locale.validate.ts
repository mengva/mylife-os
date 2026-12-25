import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Shared finance validation text (amounts, notes, dates, enums) used by every finance feature.

const en = {
    required: "{label} is required",
    tooLong: "{label} is too long",
    mustBeNumber: "{label} must be a number",
    mustBeInteger: "{label} must be a whole number",
    tooManyDecimals: "{label} can have at most {max} decimals",
    currencyNoDecimals: "Amounts in {currency} cannot have decimals",
    sameCurrencyAmounts: "Both sides use the same currency, so the two amounts must be the same",
    mustBePositive: "{label} must be greater than 0",
    mustNotBeNegative: "{label} cannot be negative",
    tooLarge: "{label} is too large",
    outOfRange: "{label} must be between {min} and {max}",
    invalidOption: "Select a valid {label}",
    invalidDateFormat: "Enter a valid date in YYYY-MM-DD format",
    dateInFuture: "Date cannot be in the future",
    dateRangeInvalid: "The start date must be on or before the end date",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    tooLong: "{label} ຍາວເກີນໄປ",
    mustBeNumber: "{label} ຕ້ອງເປັນຕົວເລກ",
    mustBeInteger: "{label} ຕ້ອງເປັນຈຳນວນເຕັມ",
    tooManyDecimals: "{label} ໃສ່ເລກທົດສະນິຍົມໄດ້ບໍ່ເກີນ {max} ຕຳແໜ່ງ",
    currencyNoDecimals: "ຈຳນວນເງິນ {currency} ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້",
    sameCurrencyAmounts: "ທັງສອງຝ່າຍໃຊ້ສະກຸນເງິນດຽວກັນ ສອງຈຳນວນຈຶ່ງຕ້ອງເທົ່າກັນ",
    mustBePositive: "{label} ຕ້ອງຫຼາຍກວ່າ 0",
    mustNotBeNegative: "{label} ຕ້ອງບໍ່ຕິດລົບ",
    tooLarge: "{label} ໃຫຍ່ເກີນໄປ",
    outOfRange: "{label} ຕ້ອງຢູ່ລະຫວ່າງ {min} ແລະ {max}",
    invalidOption: "ກະລຸນາເລືອກ {label} ໃຫ້ຖືກຕ້ອງ",
    invalidDateFormat: "ກະລຸນາໃສ່ວັນທີໃຫ້ຖືກຕ້ອງ ຮູບແບບ YYYY-MM-DD",
    dateInFuture: "ວັນທີຕ້ອງບໍ່ແມ່ນວັນທີໃນອະນາຄົດ",
    dateRangeInvalid: "ວັນທີເລີ່ມຕ້ອງບໍ່ຫຼັງວັນທີສິ້ນສຸດ",
};

const enLabels = {
    amount: "Amount",
    note: "Note",
    date: "Date",
    fromDate: "Start date",
    toDate: "End date",
    description: "Description",
    search: "Search",
    page: "Page",
    limit: "Page size",
    status: "Status",
    accountType: "Account type",
    categoryType: "Category type",
    transactionType: "Transaction type",
    bucket: "Budget bucket",
    debtDirection: "Debt direction",
    debtStatus: "Debt status",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    amount: "ຈຳນວນເງິນ",
    note: "ໝາຍເຫດ",
    date: "ວັນທີ",
    fromDate: "ວັນທີເລີ່ມ",
    toDate: "ວັນທີສິ້ນສຸດ",
    description: "ລາຍລະອຽດ",
    search: "ຄຳຄົ້ນຫາ",
    page: "ໜ້າ",
    limit: "ຈຳນວນຕໍ່ໜ້າ",
    status: "ສະຖານະ",
    accountType: "ປະເພດບັນຊີ",
    categoryType: "ປະເພດໝວດໝູ່",
    transactionType: "ປະເພດລາຍການ",
    bucket: "ກຸ່ມງົບປະມານ",
    debtDirection: "ປະເພດໜີ້",
    debtStatus: "ສະຖານະໜີ້",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
