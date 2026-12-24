import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getContactsValidation } from "./contacts.variables";

export const getFinanceContactsValidation = (locale?: Locale) => {
    const {
        zodValidationContactName,
        zodValidationContactNickname,
        zodValidationContactPhone,
        zodValidationContactEmail,
    } = getContactsValidation(locale);
    const { zodValidationFinanceNote, zodValidationFinanceSearch, zodValidationFinancePage, zodValidationFinanceLimit } =
        getFinanceFieldValidation(locale);
    const { zodValidationContactId, zodValidationMediaAssetId } = getUuidValidation(locale);

    return {
        zodValidationListContacts: z.object({
            /** Matches the name, nickname, phone or email. */
            search: zodValidationFinanceSearch.optional(),
            /** Also list archived contacts. */
            includeInactive: z.boolean().optional(),
            page: zodValidationFinancePage,
            limit: zodValidationFinanceLimit,
        }),
        zodValidationGetContact: z.object({
            contactId: zodValidationContactId,
        }),
        /** Optional text: an empty string means "no value". */
        zodValidationCreateContact: z.object({
            name: zodValidationContactName,
            nickname: zodValidationContactNickname.optional(),
            phone: zodValidationContactPhone.optional(),
            email: zodValidationContactEmail.optional(),
            note: zodValidationFinanceNote.optional(),
        }),
        /** Fields left out stay as they are; an empty string clears one. */
        zodValidationUpdateContact: z.object({
            contactId: zodValidationContactId,
            name: zodValidationContactName.optional(),
            nickname: zodValidationContactNickname.optional(),
            phone: zodValidationContactPhone.optional(),
            email: zodValidationContactEmail.optional(),
            note: zodValidationFinanceNote.optional(),
            /** false archives the contact, true brings it back. */
            isActive: z.boolean().optional(),
        }).strict(),
        /** Permanent: debts keep the person's name, without the link. */
        zodValidationDeleteContact: z.object({
            contactId: zodValidationContactId,
        }),
        /** An image uploaded for CONTACT_AVATAR (media.createImageUpload), or null to remove the photo. */
        zodValidationSetContactAvatar: z.object({
            contactId: zodValidationContactId,
            assetId: zodValidationMediaAssetId.nullable(),
        }),
    };
};

const defaults = getFinanceContactsValidation("en");

export const zodValidationListContacts = defaults.zodValidationListContacts;
export const zodValidationGetContact = defaults.zodValidationGetContact;
export const zodValidationCreateContact = defaults.zodValidationCreateContact;
export const zodValidationUpdateContact = defaults.zodValidationUpdateContact;
export const zodValidationDeleteContact = defaults.zodValidationDeleteContact;
export const zodValidationSetContactAvatar = defaults.zodValidationSetContactAvatar;

export type ZodValidationListContactsInput = z.input<typeof zodValidationListContacts>;
export type ZodValidationListContacts = z.output<typeof zodValidationListContacts>;
export type ZodValidationGetContact = z.infer<typeof zodValidationGetContact>;
export type ZodValidationCreateContactInput = z.input<typeof zodValidationCreateContact>;
export type ZodValidationCreateContact = z.output<typeof zodValidationCreateContact>;
export type ZodValidationUpdateContactInput = z.input<typeof zodValidationUpdateContact>;
export type ZodValidationUpdateContact = z.output<typeof zodValidationUpdateContact>;
export type ZodValidationDeleteContact = z.infer<typeof zodValidationDeleteContact>;
export type ZodValidationSetContactAvatar = z.infer<typeof zodValidationSetContactAvatar>;
