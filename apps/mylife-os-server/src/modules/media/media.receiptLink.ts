import { createPrivateLinks } from "./media.privateLink";

// Links to the receipts of transactions (see media.privateLink).
export const { toUrl: toReceiptUrl, isValid: isValidReceiptLink } = createPrivateLinks("receipts", "receipt-link");

/** The same receipt as a small square, for lists. The size is not part of the signature: both show the same image. */
export const toReceiptThumbnailUrl = (userId: string, assetId: string, now?: number): string => `${toReceiptUrl(userId, assetId, now)}&size=thumbnail`;
