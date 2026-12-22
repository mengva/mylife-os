import { z } from "zod";
import {
    getCategoriesValidationLabel,
    getCategoriesValidationMessage,
    getFinanceValidationMessage,
    type CategoriesValidationLabelKey,
    type CategoriesValidationMessageKey,
} from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getFinanceFieldValidation } from "../finance.variables";
import { CATEGORY_COLOR_TOKENS } from "../finance.constants";
import { CATEGORY_ICON_MAX_LENGTH, CATEGORY_NAME_MAX_LENGTH } from "./categories.constants";

// ==========================================
// Build category field schemas for a locale
// ==========================================

const buildCategoriesValidation = (locale: Locale) => {
    const msg = (key: CategoriesValidationMessageKey, params?: Record<string, string | number>) =>
        getCategoriesValidationMessage(locale, key, params);
    const lbl = (key: CategoriesValidationLabelKey) => getCategoriesValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);

    const zodValidationCategoryName = builders.requiredText(lbl("categoryName"), CATEGORY_NAME_MAX_LENGTH);
    const zodValidationCategoryIcon = builders.optionalText(lbl("icon"), CATEGORY_ICON_MAX_LENGTH);
    const zodValidationCategoryColor = z.enum(CATEGORY_COLOR_TOKENS, {
        errorMap: () => ({
            message: getFinanceValidationMessage(locale, "invalidOption", { label: lbl("color") }),
        }),
    });

    return {
        zodValidationCategoryName,
        zodValidationCategoryIcon,
        zodValidationCategoryColor,
        bucketOnlyForExpenseMessage: msg("bucketOnlyForExpense"),
    };
};

export type CategoriesValidation = ReturnType<typeof buildCategoriesValidation>;

const categoriesValidationCache = new Map<Locale, CategoriesValidation>();

/** Returns the category field schemas for a locale. Built once per locale, then cached. */
export const getCategoriesValidation = (locale?: Locale): CategoriesValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = categoriesValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildCategoriesValidation(resolved);
        categoriesValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getCategoriesValidation("en");

export const zodValidationCategoryName = defaultSchemas.zodValidationCategoryName;
export const zodValidationCategoryIcon = defaultSchemas.zodValidationCategoryIcon;
export const zodValidationCategoryColor = defaultSchemas.zodValidationCategoryColor;
