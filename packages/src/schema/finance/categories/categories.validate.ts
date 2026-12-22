import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getCategoriesValidation } from "./categories.variables";

export const getFinanceCategoriesValidation = (locale?: Locale) => {
    const {
        zodValidationCategoryName,
        zodValidationCategoryIcon,
        zodValidationCategoryColor,
        bucketOnlyForExpenseMessage,
    } = getCategoriesValidation(locale);
    const { zodValidationCategoryType, zodValidationBudgetBucket } = getFinanceFieldValidation(locale);
    const { zodValidationCategoryId } = getUuidValidation(locale);

    /** A budget bucket is only allowed on expense categories. */
    const bucketMatchesType = (data: { type?: string; bucket?: string | null }) =>
        !(data.type === "INCOME" && data.bucket);

    return {
        zodValidationListCategories: z.object({
            type: zodValidationCategoryType.optional(),
            includeInactive: z.boolean().optional(),
        }),
        zodValidationCreateCategory: z.object({
            name: zodValidationCategoryName,
            type: zodValidationCategoryType,
            bucket: zodValidationBudgetBucket.nullish(),
            icon: zodValidationCategoryIcon.optional(),
            color: zodValidationCategoryColor.nullish(),
        }).refine(bucketMatchesType, { message: bucketOnlyForExpenseMessage, path: ["bucket"] }),
        zodValidationUpdateCategory: z.object({
            categoryId: zodValidationCategoryId,
            name: zodValidationCategoryName.optional(),
            type: zodValidationCategoryType.optional(),
            bucket: zodValidationBudgetBucket.nullish(),
            icon: zodValidationCategoryIcon.optional(),
            color: zodValidationCategoryColor.nullish(),
            isActive: z.boolean().optional(),
        }).strict().refine(bucketMatchesType, { message: bucketOnlyForExpenseMessage, path: ["bucket"] }),
        zodValidationDeleteCategory: z.object({
            categoryId: zodValidationCategoryId,
        }),
    };
};

const defaults = getFinanceCategoriesValidation("en");

export const zodValidationListCategories = defaults.zodValidationListCategories;
export const zodValidationCreateCategory = defaults.zodValidationCreateCategory;
export const zodValidationUpdateCategory = defaults.zodValidationUpdateCategory;
export const zodValidationDeleteCategory = defaults.zodValidationDeleteCategory;

export type ZodValidationListCategories = z.infer<typeof zodValidationListCategories>;
export type ZodValidationCreateCategory = z.infer<typeof zodValidationCreateCategory>;
export type ZodValidationUpdateCategory = z.infer<typeof zodValidationUpdateCategory>;
export type ZodValidationDeleteCategory = z.infer<typeof zodValidationDeleteCategory>;
