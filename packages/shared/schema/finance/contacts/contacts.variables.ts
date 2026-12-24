import { z } from "zod";
import {
    getContactsValidationLabel,
    getFinanceValidationMessage,
    type ContactsValidationLabelKey,
} from "../../../locale/finance";
import { getValidationLabel as getAuthValidationLabel } from "../../../locale/auth/auth.locale.validate";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getCommonValidation } from "../../auth/auth.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import {
    CONTACT_EMAIL_MAX_LENGTH,
    CONTACT_NAME_MAX_LENGTH,
    CONTACT_NICKNAME_MAX_LENGTH,
} from "./contacts.constants";

// ==========================================
// Build contact field schemas for a locale
// ==========================================

/** Blank (after trimming) means "no value". */
const blank = z.string().trim().max(0);

const buildContactsValidation = (locale: Locale) => {
    const lbl = (key: ContactsValidationLabelKey) => getContactsValidationLabel(locale, key);
    const { builders } = getFinanceFieldValidation(locale);
    const { zodValidationEmail, zodValidationPhoneNumber } = getCommonValidation(locale);
    const tooLong = getFinanceValidationMessage(locale, "tooLong", { label: getAuthValidationLabel(locale, "email") });

    // Optional email and phone: blank, or a value that passes the auth rule. The rule comes first,
    // so a wrong value shows its message (a union returns the first option's errors).
    return {
        zodValidationContactName: builders.requiredText(lbl("contactName"), CONTACT_NAME_MAX_LENGTH),
        zodValidationContactNickname: builders.optionalText(lbl("nickname"), CONTACT_NICKNAME_MAX_LENGTH),
        /** Lao mobile number, saved as +85620XXXXXXXX. */
        zodValidationContactPhone: zodValidationPhoneNumber.or(blank),
        zodValidationContactEmail: z.string().max(CONTACT_EMAIL_MAX_LENGTH, tooLong).pipe(zodValidationEmail).or(blank),
    };
};

export type ContactsValidation = ReturnType<typeof buildContactsValidation>;

const contactsValidationCache = new Map<Locale, ContactsValidation>();

/** Returns the contact field schemas for a locale. Built once per locale, then cached. */
export const getContactsValidation = (locale?: Locale): ContactsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = contactsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildContactsValidation(resolved);
        contactsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getContactsValidation("en");

export const zodValidationContactName = defaultSchemas.zodValidationContactName;
export const zodValidationContactNickname = defaultSchemas.zodValidationContactNickname;
export const zodValidationContactPhone = defaultSchemas.zodValidationContactPhone;
export const zodValidationContactEmail = defaultSchemas.zodValidationContactEmail;
