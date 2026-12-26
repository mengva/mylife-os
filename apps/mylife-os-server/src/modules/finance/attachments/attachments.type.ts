/** A receipt of a transaction, as returned by the API. */
export interface TransactionAttachmentDto {
    id: string;
    transactionId: string;
    fileName: string;
    /** The whole image. Like the thumbnail: a path on the web app, for the owner only, for one to two hours. */
    url: string;
    thumbnailUrl: string;
    /** ISO timestamp */
    createdAt: string;
}

export interface TransactionAttachmentListDto {
    items: TransactionAttachmentDto[];
    /** Receipts a transaction can have. */
    max: number;
}
