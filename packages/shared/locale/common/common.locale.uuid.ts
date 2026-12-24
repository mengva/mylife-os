import { createValidationLocale } from "./common.locale.constants";
import type { Locale } from "./common.locale.type";

export const UUID_LABEL_KEYS = [
    "uuid",
    "accountId",
    "activityCategoryId",
    "activityId",
    "audioId",
    "auditLogId",
    "categoryBudgetId",
    "categoryId",
    "contactId",
    "conversationId",
    "dailyJournalId",
    "dailyMoodId",
    "debtId",
    "debtPaymentId",
    "deviceId",
    "deviceVerificationId",
    "financeAccountId",
    "fromAccountId",
    "friendshipId",
    "goalId",
    "goalProgressLogId",
    "habitId",
    "habitLogId",
    "journalId",
    "learningRecordId",
    "listeningHistoryId",
    "mediaAssetId",
    "messageId",
    "monthlyBudgetId",
    "playlistId",
    "playlistItemId",
    "recurringExpenseId",
    "recurringExpenseLogId",
    "savingsContributionId",
    "savingsGoalId",
    "sessionId",
    "songAudioId",
    "songId",
    "songVersionId",
    "toAccountId",
    "transactionId",
    "transferId",
    "trashItemId",
    "userId",
    "userProfileId",
    "userSettingId",
    "verificationId",
    "versionId",
] as const;

export type ValidationLabelKey = (typeof UUID_LABEL_KEYS)[number];
export type ValidationMessageKey = "required" | "invalidUuid";

const toWords = (key: ValidationLabelKey): string =>
    key === "uuid"
        ? "UUID"
        : key
            .replace(/Id$/, "")
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .replace(/^./, (char) => char.toUpperCase());

const enLabels = Object.fromEntries(
    UUID_LABEL_KEYS.map((key) => [key, key === "uuid" ? "UUID" : `${toWords(key)} ID`])
) as Record<ValidationLabelKey, string>;

const laoLabelNames: Record<string, string> = {
    account: "ບັນຊີ",
    activity: "ກິດຈະກຳ",
    activityCategory: "ໝວດໝູ່ກິດຈະກຳ",
    audio: "ໄຟລ໌ສຽງ",
    auditLog: "ບັນທຶກການກວດສອບ",
    category: "ໝວດໝູ່",
    contact: "ຜູ້ຕິດຕໍ່",
    categoryBudget: "ງົບປະມານໝວດໝູ່",
    conversation: "ການສົນທະນາ",
    dailyJournal: "ບັນທຶກປະຈຳວັນ",
    dailyMood: "ອາລົມປະຈຳວັນ",
    debt: "ໜີ້ສິນ",
    debtPayment: "ການຊຳລະໜີ້",
    device: "ອຸປະກອນ",
    deviceVerification: "ການຢືນຢັນອຸປະກອນ",
    financeAccount: "ບັນຊີການເງິນ",
    fromAccount: "ບັນຊີຕົ້ນທາງ",
    friendship: "ຄຳຂໍເປັນໝູ່",
    goal: "ເປົ້າໝາຍ",
    goalProgressLog: "ບັນທຶກຄວາມຄືບໜ້າເປົ້າໝາຍ",
    habit: "ນິໄສ",
    habitLog: "ບັນທຶກນິໄສ",
    journal: "ບັນທຶກ",
    learningRecord: "ບັນທຶກການຮຽນຮູ້",
    listeningHistory: "ປະຫວັດການຟັງ",
    mediaAsset: "ໄຟລ໌",
    message: "ຂໍ້ຄວາມ",
    monthlyBudget: "ງົບປະມານລາຍເດືອນ",
    playlist: "ລາຍການເພງ",
    playlistItem: "ລາຍການເພງ",
    recurringExpense: "ລາຍຈ່າຍປະຈຳ",
    recurringExpenseLog: "ບັນທຶກລາຍຈ່າຍປະຈຳ",
    savingsContribution: "ເງິນຝາກອອມ",
    savingsGoal: "ເປົ້າໝາຍການອອມ",
    session: "ເຊດຊັນ",
    song: "ເພງ",
    songAudio: "ໄຟລ໌ສຽງເພງ",
    songVersion: "ເວີຊັນເພງ",
    toAccount: "ບັນຊີປາຍທາງ",
    transaction: "ທຸລະກຳ",
    transfer: "ການໂອນເງິນ",
    trashItem: "ລາຍການໃນຖັງຂີ້ເຫຍື້ອ",
    user: "ຜູ້ໃຊ້",
    userProfile: "ໂປຣໄຟລ໌ຜູ້ໃຊ້",
    userSetting: "ການຕັ້ງຄ່າຜູ້ໃຊ້",
    verification: "ການຢືນຢັນ",
    version: "ເວີຊັນ",
};

const loLabels = Object.fromEntries(
    UUID_LABEL_KEYS.map((key) => [
        key,
        key === "uuid"
            ? "UUID"
            : `ID ${laoLabelNames[key.replace(/Id$/, "")] ?? "ລາຍການ"}`,
    ])
) as Record<ValidationLabelKey, string>;

const en: Record<ValidationMessageKey, string> = {
    required: "{label} is required",
    invalidUuid: "Invalid {label} format",
};

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidUuid: "ຮູບແບບ {label} ບໍ່ຖືກຕ້ອງ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });