/** A contact's photo, sized for the list and the form. */
export interface ContactAvatarDto {
    assetId: string;
    url: string;
}

export interface ContactDto {
    id: string;
    name: string;
    nickname: string | null;
    /** +85620XXXXXXXX */
    phone: string | null;
    email: string | null;
    note: string | null;
    /** false = archived. */
    isActive: boolean;
    avatar: ContactAvatarDto | null;
    /** Debts linked to this contact. */
    debtCount: number;
    createdAt: string;
    updatedAt: string;
}

export interface ContactListDto {
    items: ContactDto[];
    total: number;
    page: number;
    limit: number;
}
