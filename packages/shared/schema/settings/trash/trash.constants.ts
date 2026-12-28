// Plain values for the trash (no Zod, no translated text).

/**
 * Kinds of deleted data that can be restored. One trash item = one delete action:
 * - journalDay:  a journal entry with the mood of its day
 * - transaction: a finance transaction
 * - transfer:    a transfer between two accounts
 * - account:     a finance account (only one without transactions can be deleted)
 * - category:    a finance category, with its budget lines
 * - debt:        a debt with its payments and their transactions
 * - savingsGoal: a savings goal with its contributions
 * - activity:    a planned activity
 * - goal:        a personal goal with its progress history
 * - habit:       a habit with its daily ticks
 * - learning:    a learning record
 * - categoryBudget:      one budget line of a month
 * - debtPayment:         one payment of a debt, with its transaction
 * - savingsContribution: one contribution to (or withdrawal from) a savings goal
 * - recurringExpense:    a recurring item with its history (its transactions stay)
 * - song:     a song with its lyrics versions, audio files, journal links and listening history
 * - playlist: a playlist with the order of its tracks (the audio files stay)
 * - audio:    one audio file of a song, with its places in playlists
 * - receipt:  one receipt of a transaction
 * - galleryItem: a photo or video of the gallery (messages that show it keep it)
 * - contact:  a contact with its photo and the links to its debts (the debts stay)
 */
export const TRASH_ENTITIES = [
    "journalDay",
    "transaction",
    "transfer",
    "account",
    "category",
    "debt",
    "savingsGoal",
    "activity",
    "goal",
    "habit",
    "learning",
    "categoryBudget",
    "debtPayment",
    "savingsContribution",
    "recurringExpense",
    "song",
    "playlist",
    "audio",
    "contact",
    "receipt",
    "galleryItem",
] as const;
export type TrashEntity = (typeof TRASH_ENTITIES)[number];

/** Days a deleted item stays restorable before it is removed for good. */
export const TRASH_RETENTION_DAYS = 30;

export const TRASH_PAGE_SIZE = 20;
