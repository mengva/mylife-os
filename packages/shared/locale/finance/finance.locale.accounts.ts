import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance accounts feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    invalidCurrencyCode: "Use a 3-letter currency code, for example LAK",
    currencyNotOffered: "Choose one of these currencies: {currencies}",
    sameAccount: "Choose two different accounts",
    receivedAmountRequired: "The two accounts use different currencies. Enter the amount received too",
    channelRequired: "Choose the bank or e-wallet",
    channelNameRequired: "Enter the name of the bank or e-wallet",
    accountNumberDigits: "The account number can only contain digits",
    accountNumberLength: "The account number must have {min} to {max} digits",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    invalidCurrencyCode: "ກະລຸນາໃຊ້ລະຫັດສະກຸນເງິນ 3 ຕົວອັກສອນ ເຊັ່ນ LAK",
    currencyNotOffered: "ກະລຸນາເລືອກສະກຸນເງິນໃດໜຶ່ງນີ້: {currencies}",
    sameAccount: "ກະລຸນາເລືອກສອງບັນຊີທີ່ແຕກຕ່າງກັນ",
    receivedAmountRequired: "ສອງບັນຊີນີ້ໃຊ້ສະກຸນເງິນຕ່າງກັນ. ກະລຸນາໃສ່ຈຳນວນເງິນທີ່ໄດ້ຮັບນຳ",
    channelRequired: "ກະລຸນາເລືອກທະນາຄານ ຫຼື ກະເປົາເງິນ",
    channelNameRequired: "ກະລຸນາລະບຸຊື່ທະນາຄານ ຫຼື ກະເປົາເງິນ",
    accountNumberDigits: "ເລກບັນຊີຕ້ອງເປັນຕົວເລກເທົ່ານັ້ນ",
    accountNumberLength: "ເລກບັນຊີຕ້ອງມີ {min} ຫາ {max} ຕົວເລກ",
};

const th: Record<ValidationMessageKey, string> = {
    invalidCurrencyCode: "กรุณาใช้รหัสสกุลเงิน 3 ตัวอักษร เช่น LAK",
    currencyNotOffered: "กรุณาเลือกสกุลเงินใดสกุลเงินหนึ่ง: {currencies}",
    sameAccount: "กรุณาเลือกสองบัญชีที่ต่างกัน",
    receivedAmountRequired: "สองบัญชีนี้ใช้สกุลเงินต่างกัน กรุณาใส่จำนวนเงินที่ได้รับด้วย",
    channelRequired: "กรุณาเลือกธนาคารหรือกระเป๋าเงินอิเล็กทรอนิกส์",
    channelNameRequired: "กรุณาระบุชื่อธนาคารหรือกระเป๋าเงินอิเล็กทรอนิกส์",
    accountNumberDigits: "เลขบัญชีต้องเป็นตัวเลขเท่านั้น",
    accountNumberLength: "เลขบัญชีต้องมี {min} ถึง {max} หลัก",
};

const zh: Record<ValidationMessageKey, string> = {
    invalidCurrencyCode: "请使用 3 个字母的货币代码，例如 LAK",
    currencyNotOffered: "请选择以下货币之一：{currencies}",
    sameAccount: "请选择两个不同的账户",
    receivedAmountRequired: "两个账户使用不同的货币，请同时输入收到的金额",
    channelRequired: "请选择银行或电子钱包",
    channelNameRequired: "请输入银行或电子钱包的名称",
    accountNumberDigits: "账号只能包含数字",
    accountNumberLength: "账号必须为 {min} 到 {max} 位数字",
};

const enLabels = {
    accountName: "Account name",
    currencyCode: "Currency",
    channelName: "Channel name",
    openingBalance: "Opening balance",
    transferAmount: "Transfer amount",
    receivedAmount: "Amount received",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    accountName: "ຊື່ບັນຊີ",
    currencyCode: "ສະກຸນເງິນ",
    channelName: "ຊື່ຊ່ອງທາງ",
    openingBalance: "ຍອດເງິນເລີ່ມຕົ້ນ",
    transferAmount: "ຈຳນວນເງິນໂອນ",
    receivedAmount: "ຈຳນວນເງິນທີ່ໄດ້ຮັບ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    accountName: "ชื่อบัญชี",
    currencyCode: "สกุลเงิน",
    channelName: "ชื่อช่องทาง",
    openingBalance: "ยอดเงินเริ่มต้น",
    transferAmount: "จำนวนเงินโอน",
    receivedAmount: "จำนวนเงินที่ได้รับ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    accountName: "账户名称",
    currencyCode: "货币",
    channelName: "渠道名称",
    openingBalance: "初始余额",
    transferAmount: "转账金额",
    receivedAmount: "收到的金额",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
