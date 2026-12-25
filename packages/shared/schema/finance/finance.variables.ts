import { z } from "zod";
import {
    getFinanceValidationLabel,
    getFinanceValidationMessage,
    type FinanceValidationLabelKey,
    type FinanceValidationMessageKey,
} from "../../locale/finance";
import type { Locale } from "../../locale/common/common.locale.type";
import { buildPastOrTodayDateSchema, zodSanitizeInput } from "../common/common.variables";
import {
    ACCOUNT_TYPES,
    BUDGET_BUCKETS,
    CATEGORY_TYPES,
    DEBT_DIRECTIONS,
    DEBT_STATUSES,
    DEFAULT_CURRENCY_CODE,
    FINANCE_AMOUNT_DECIMALS,
    FINANCE_DEFAULT_PAGE_SIZE,
    FINANCE_DESCRIPTION_MAX_LENGTH,
    FINANCE_MAX_AMOUNT,
    FINANCE_MAX_PAGE_SIZE,
    FINANCE_NOTE_MAX_LENGTH,
    FINANCE_SEARCH_MAX_LENGTH,
    TRANSACTION_TYPES,
    currencyDecimals,
    hasAtMostDecimals,
    isValidDateOnly,
} from "./finance.constants";

// ==========================================
// Builders shared by finance features (a label is passed in, so each feature
// can name its own field while the rule itself is written only once)
// ==========================================

const buildFinanceFieldBuilders = (locale: Locale) => {
    const msg = (key: FinanceValidationMessageKey, params?: Record<string, string | number>) =>
        getFinanceValidationMessage(locale, key, params);

    /** Message for an amount with more decimals than allowed. */
    const decimalsMessage = (label: string, decimals: number) =>
        decimals === 0 ? msg("mustBeInteger", { label }) : msg("tooManyDecimals", { label, max: decimals });

    /** Number > 0 and <= FINANCE_MAX_AMOUNT; whole unless `decimals` says otherwise. */
    const positiveAmount = (label: string, decimals = 0) =>
        z.number({
            required_error: msg("required", { label }),
            invalid_type_error: msg("mustBeNumber", { label }),
        })
            .positive(msg("mustBePositive", { label }))
            .max(FINANCE_MAX_AMOUNT, msg("tooLarge", { label }))
            .refine((value) => hasAtMostDecimals(value, decimals), decimalsMessage(label, decimals));

    /** Number >= 0 and <= FINANCE_MAX_AMOUNT; whole unless `decimals` says otherwise. */
    const nonNegativeAmount = (label: string, decimals = 0) =>
        z.number({
            required_error: msg("required", { label }),
            invalid_type_error: msg("mustBeNumber", { label }),
        })
            .min(0, msg("mustNotBeNegative", { label }))
            .max(FINANCE_MAX_AMOUNT, msg("tooLarge", { label }))
            .refine((value) => hasAtMostDecimals(value, decimals), decimalsMessage(label, decimals));

    /** Number between -FINANCE_MAX_AMOUNT and FINANCE_MAX_AMOUNT (for example an opening balance); whole unless `decimals` says otherwise. */
    const signedAmount = (label: string, decimals = 0) =>
        z.number({
            required_error: msg("required", { label }),
            invalid_type_error: msg("mustBeNumber", { label }),
        })
            .min(-FINANCE_MAX_AMOUNT, msg("tooLarge", { label }))
            .max(FINANCE_MAX_AMOUNT, msg("tooLarge", { label }))
            .refine((value) => hasAtMostDecimals(value, decimals), decimalsMessage(label, decimals));

    /** Required trimmed text, no HTML or links. */
    const requiredText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(
            z.string({ required_error: msg("required", { label }) })
                .trim()
                .min(1, msg("required", { label }))
                .max(max, msg("tooLong", { label }))
        );

    /** Optional trimmed text, no HTML or links. Empty string means "no value". */
    const optionalText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(
            z.string().trim().max(max, msg("tooLong", { label }))
        );

    /** Any real calendar date (past or future) in YYYY-MM-DD form. */
    const anyDate = (label: string) =>
        z.string({ required_error: msg("required", { label }) })
            .trim()
            .min(1, msg("required", { label }))
            .refine(isValidDateOnly, msg("invalidDateFormat"));

    /** Optional date: a real YYYY-MM-DD date, an empty string, null or undefined (all but a date mean "no date"). */
    const optionalAnyDate = (label: string) => anyDate(label).or(z.literal("")).nullish();

    /** A date that is today or earlier, in YYYY-MM-DD form. */
    const pastOrTodayDate = (label: string) =>
        buildPastOrTodayDateSchema({
            required: msg("required", { label }),
            invalidFormat: msg("invalidDateFormat"),
            inFuture: msg("dateInFuture"),
        });

    const integerInRange = (label: string, min: number, max: number) =>
        z.number({
            required_error: msg("required", { label }),
            invalid_type_error: msg("mustBeNumber", { label }),
        })
            .int(msg("mustBeInteger", { label }))
            .min(min, msg("outOfRange", { label, min, max }))
            .max(max, msg("outOfRange", { label, min, max }));

    return {
        positiveAmount,
        nonNegativeAmount,
        signedAmount,
        requiredText,
        optionalText,
        anyDate,
        optionalAnyDate,
        pastOrTodayDate,
        integerInRange,
    };
};

// ==========================================
// Finance module field schemas
// ==========================================

const buildFinanceValidation = (locale: Locale) => {
    const msg = (key: FinanceValidationMessageKey, params?: Record<string, string | number>) =>
        getFinanceValidationMessage(locale, key, params);
    const lbl = (key: FinanceValidationLabelKey) => getFinanceValidationLabel(locale, key);
    const builders = buildFinanceFieldBuilders(locale);

    const enumOf = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
        z.enum(values as unknown as [T[number], ...T[number][]], {
            errorMap: () => ({ message: msg("invalidOption", { label }) }),
        });

    /**
     * Message when an amount has decimals its currency does not allow, or null. The currency comes from the
     * account, so forms and services check it next to the schema.
     */
    const currencyAmountIssue = (amount: number, currencyCode: string): string | null =>
        hasAtMostDecimals(amount, currencyDecimals(currencyCode)) ? null : msg("currencyNoDecimals", { currency: currencyCode });

    /**
     * Schema rule: the amount in `field` fits the currency sent next to it (kip when none is sent).
     * Use with .superRefine on an object that has `currencyCode`.
     */
    const checkCurrencyAmount = <K extends string>(field: K) =>
        (data: { currencyCode?: string } & Record<K, number>, ctx: z.RefinementCtx) => {
            const issue = currencyAmountIssue(data[field], data.currencyCode ?? DEFAULT_CURRENCY_CODE);
            if (issue) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: issue });
        };

    const zodValidationFinanceAmount = builders.positiveAmount(lbl("amount"), FINANCE_AMOUNT_DECIMALS);
    const zodValidationFinanceNote = builders.optionalText(lbl("note"), FINANCE_NOTE_MAX_LENGTH);
    const zodValidationFinanceDescription = builders.optionalText(lbl("description"), FINANCE_DESCRIPTION_MAX_LENGTH);
    const zodValidationFinancePastDate = builders.pastOrTodayDate(lbl("date"));
    const zodValidationFinanceFromDate = builders.anyDate(lbl("fromDate"));
    const zodValidationFinanceToDate = builders.anyDate(lbl("toDate"));
    const zodValidationFinanceSearch = builders.optionalText(lbl("search"), FINANCE_SEARCH_MAX_LENGTH);
    const zodValidationFinancePage = builders.integerInRange(lbl("page"), 1, 100_000).default(1);
    const zodValidationFinanceLimit = builders
        .integerInRange(lbl("limit"), 1, FINANCE_MAX_PAGE_SIZE)
        .default(FINANCE_DEFAULT_PAGE_SIZE);

    const zodValidationAccountType = enumOf(ACCOUNT_TYPES, lbl("accountType"));
    const zodValidationCategoryType = enumOf(CATEGORY_TYPES, lbl("categoryType"));
    const zodValidationTransactionType = enumOf(TRANSACTION_TYPES, lbl("transactionType"));
    const zodValidationBudgetBucket = enumOf(BUDGET_BUCKETS, lbl("bucket"));
    const zodValidationDebtDirection = enumOf(DEBT_DIRECTIONS, lbl("debtDirection"));
    const zodValidationDebtStatus = enumOf(DEBT_STATUSES, lbl("debtStatus"));

    return {
        builders,
        currencyAmountIssue,
        checkCurrencyAmount,
        /** Used by the backend when one movement in one currency is sent with two different amounts. */
        sameCurrencyAmountsMessage: msg("sameCurrencyAmounts"),
        zodValidationFinanceAmount,
        zodValidationFinanceNote,
        zodValidationFinanceDescription,
        zodValidationFinancePastDate,
        zodValidationFinanceFromDate,
        zodValidationFinanceToDate,
        zodValidationFinanceSearch,
        zodValidationFinancePage,
        zodValidationFinanceLimit,
        zodValidationAccountType,
        zodValidationCategoryType,
        zodValidationTransactionType,
        zodValidationBudgetBucket,
        zodValidationDebtDirection,
        zodValidationDebtStatus,
    };
};

export type FinanceValidation = ReturnType<typeof buildFinanceValidation>;

const financeValidationCache = new Map<Locale, FinanceValidation>();

/** Returns the shared finance field schemas for a locale. Built once per locale, then cached. */
export const getFinanceFieldValidation = (locale?: Locale): FinanceValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = financeValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildFinanceValidation(resolved);
        financeValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getFinanceFieldValidation("en");

export const zodValidationFinanceAmount = defaultSchemas.zodValidationFinanceAmount;
export const zodValidationFinanceNote = defaultSchemas.zodValidationFinanceNote;
export const zodValidationFinanceDescription = defaultSchemas.zodValidationFinanceDescription;
export const zodValidationFinancePastDate = defaultSchemas.zodValidationFinancePastDate;
export const zodValidationAccountType = defaultSchemas.zodValidationAccountType;
export const zodValidationCategoryType = defaultSchemas.zodValidationCategoryType;
export const zodValidationTransactionType = defaultSchemas.zodValidationTransactionType;
export const zodValidationBudgetBucket = defaultSchemas.zodValidationBudgetBucket;
export const zodValidationDebtDirection = defaultSchemas.zodValidationDebtDirection;
export const zodValidationDebtStatus = defaultSchemas.zodValidationDebtStatus;
