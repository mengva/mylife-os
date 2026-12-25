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

const th: Record<ValidationMessageKey, string> = {
    bucketOnlyForExpense: "เฉพาะหมวดหมู่รายจ่ายเท่านั้นที่กำหนดกลุ่มงบประมาณได้",
};

const zh: Record<ValidationMessageKey, string> = {
    bucketOnlyForExpense: "只有支出分类可以设置预算分组",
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

const thLabels: Record<ValidationLabelKey, string> = {
    categoryName: "ชื่อหมวดหมู่",
    icon: "ไอคอน",
    color: "สี",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    categoryName: "分类名称",
    icon: "图标",
    color: "颜色",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
