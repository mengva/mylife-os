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

const th: Record<ValidationMessageKey, string> = {
    endBeforeStart: "วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม",
    accountAmountRequired: "บัญชีและรายการประจำใช้สกุลเงินต่างกัน กรุณาใส่จำนวนเงินในสกุลของบัญชีด้วย",
};

const zh: Record<ValidationMessageKey, string> = {
    endBeforeStart: "结束日期不能早于开始日期",
    accountAmountRequired: "账户和定期项目使用不同的货币，请同时输入以账户货币计算的金额",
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

const thLabels: Record<ValidationLabelKey, string> = {
    title: "ชื่อ",
    amount: "จำนวนเงิน",
    accountAmount: "จำนวนเงินในสกุลของบัญชี",
    interval: "รอบการเกิดซ้ำ",
    startDate: "วันที่เริ่ม",
    endDate: "วันที่สิ้นสุด",
    dueDate: "วันครบกำหนด",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    title: "名称",
    amount: "金额",
    accountAmount: "以账户货币计算的金额",
    interval: "重复周期",
    startDate: "开始日期",
    endDate: "结束日期",
    dueDate: "到期日",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
