import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance categories feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    bucketOnlyForExpense: "Only expense categories can have a budget bucket",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    bucketOnlyForExpense: "ມີແຕ່ໝວດໝູ່ລາຍຈ່າຍເທົ່ານັ້ນທີ່ກຳນົດກຸ່ມງົບປະມານໄດ້",
};

const enLabels = {
    categoryName: "Category name",
    icon: "Icon",
    color: "Color",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    categoryName: "ຊື່ໝວດໝູ່",
    icon: "ໄອຄອນ",
    color: "ສີ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
