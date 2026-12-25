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

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
