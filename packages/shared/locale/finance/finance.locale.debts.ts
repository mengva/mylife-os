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

const th: Record<ValidationMessageKey, string> = {
    paymentExceedsRemaining: "จำนวนที่ชำระต้องไม่เกินยอดหนี้ที่เหลือ",
    accountAmountRequired: "บัญชีและหนี้ใช้สกุลเงินต่างกัน กรุณาใส่จำนวนเงินในสกุลของบัญชีด้วย",
};

const zh: Record<ValidationMessageKey, string> = {
    paymentExceedsRemaining: "还款金额不能超过剩余欠款",
    accountAmountRequired: "账户和债务使用不同的货币，请同时输入以账户货币计算的金额",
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

const thLabels: Record<ValidationLabelKey, string> = {
    personName: "ชื่อบุคคล",
    debtTitle: "หัวข้อ",
    principalAmount: "จำนวนเงิน",
    dueDate: "วันครบกำหนด",
    paymentAmount: "จำนวนเงินที่ชำระ",
    accountAmount: "จำนวนเงินในบัญชี",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    personName: "姓名",
    debtTitle: "标题",
    principalAmount: "金额",
    dueDate: "到期日",
    paymentAmount: "还款金额",
    accountAmount: "账户金额",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
