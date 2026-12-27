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

const th: Record<ValidationMessageKey, string> = {
    contributionNotZero: "จำนวนเงินออมต้องไม่เป็น 0",
    accountAmountRequired: "บัญชีและเป้าหมายใช้สกุลเงินต่างกัน กรุณาใส่จำนวนเงินในสกุลของบัญชีด้วย",
};

const zh: Record<ValidationMessageKey, string> = {
    contributionNotZero: "储蓄金额不能为 0",
    accountAmountRequired: "账户和目标使用不同的货币，请同时输入以账户货币计算的金额",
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

const thLabels: Record<ValidationLabelKey, string> = {
    goalTitle: "ชื่อเป้าหมาย",
    targetAmount: "จำนวนเงินเป้าหมาย",
    targetDate: "วันที่เป้าหมาย",
    contributionAmount: "จำนวนเงินออม",
    accountAmount: "จำนวนเงินในบัญชี",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    goalTitle: "目标名称",
    targetAmount: "目标金额",
    targetDate: "目标日期",
    contributionAmount: "储蓄金额",
    accountAmount: "账户金额",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
