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
    "galleryItemId",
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
    "songFolderId",
    "songId",
    "songVersionId",
    "toAccountId",
    "transactionAttachmentId",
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
    galleryItem: "ຮູບ ຫຼື ວິດີໂອ",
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
    songFolder: "ໂຟນເດີເພງ",
    songVersion: "ເວີຊັນເພງ",
    toAccount: "ບັນຊີປາຍທາງ",
    transaction: "ທຸລະກຳ",
    transactionAttachment: "ໃບບິນ",
    transfer: "ການໂອນເງິນ",
    trashItem: "ລາຍການໃນຖັງຂີ້ເຫຍື້ອ",
    user: "ຜູ້ໃຊ້",
    userProfile: "ໂປຣໄຟລ໌ຜູ້ໃຊ້",
    userSetting: "ການຕັ້ງຄ່າຜູ້ໃຊ້",
    verification: "ການຢືນຢັນ",
    version: "ເວີຊັນ",
};

const thaiLabelNames: Record<string, string> = {
    account: "บัญชี",
    activity: "กิจกรรม",
    activityCategory: "หมวดหมู่กิจกรรม",
    audio: "ไฟล์เสียง",
    auditLog: "บันทึกกิจกรรมในระบบ",
    category: "หมวดหมู่",
    contact: "ผู้ติดต่อ",
    categoryBudget: "งบประมาณหมวดหมู่",
    conversation: "การสนทนา",
    dailyJournal: "บันทึกประจำวัน",
    dailyMood: "อารมณ์ประจำวัน",
    debt: "หนี้สิน",
    debtPayment: "การชำระหนี้",
    device: "อุปกรณ์",
    deviceVerification: "การยืนยันอุปกรณ์",
    financeAccount: "บัญชีการเงิน",
    fromAccount: "บัญชีต้นทาง",
    friendship: "คำขอเป็นเพื่อน",
    galleryItem: "รูปหรือวิดีโอ",
    goal: "เป้าหมาย",
    goalProgressLog: "บันทึกความคืบหน้าเป้าหมาย",
    habit: "นิสัย",
    habitLog: "บันทึกนิสัย",
    journal: "บันทึก",
    learningRecord: "บันทึกการเรียนรู้",
    listeningHistory: "ประวัติการฟัง",
    mediaAsset: "ไฟล์",
    message: "ข้อความ",
    monthlyBudget: "งบประมาณรายเดือน",
    playlist: "เพลย์ลิสต์",
    playlistItem: "รายการในเพลย์ลิสต์",
    recurringExpense: "รายการประจำ",
    recurringExpenseLog: "บันทึกรายการประจำ",
    savingsContribution: "รายการออม",
    savingsGoal: "เป้าหมายเงินออม",
    session: "เซสชัน",
    song: "เพลง",
    songAudio: "ไฟล์เสียงเพลง",
    songFolder: "โฟลเดอร์เพลง",
    songVersion: "เวอร์ชันเพลง",
    toAccount: "บัญชีปลายทาง",
    transaction: "รายการ",
    transactionAttachment: "ใบเสร็จ",
    transfer: "การโอนเงิน",
    trashItem: "รายการในถังขยะ",
    user: "ผู้ใช้",
    userProfile: "โปรไฟล์ผู้ใช้",
    userSetting: "การตั้งค่าผู้ใช้",
    verification: "การยืนยัน",
    version: "เวอร์ชัน",
};

const chineseLabelNames: Record<string, string> = {
    account: "账户",
    activity: "活动",
    activityCategory: "活动分类",
    audio: "音频",
    auditLog: "审计日志",
    category: "分类",
    contact: "联系人",
    categoryBudget: "分类预算",
    conversation: "会话",
    dailyJournal: "日记",
    dailyMood: "每日心情",
    debt: "债务",
    debtPayment: "还款",
    device: "设备",
    deviceVerification: "设备验证",
    financeAccount: "财务账户",
    fromAccount: "转出账户",
    friendship: "好友请求",
    galleryItem: "照片或视频",
    goal: "目标",
    goalProgressLog: "目标进度记录",
    habit: "习惯",
    habitLog: "习惯记录",
    journal: "日记",
    learningRecord: "学习记录",
    listeningHistory: "收听记录",
    mediaAsset: "文件",
    message: "消息",
    monthlyBudget: "月度预算",
    playlist: "播放列表",
    playlistItem: "播放列表项目",
    recurringExpense: "定期项目",
    recurringExpenseLog: "定期项目记录",
    savingsContribution: "储蓄记录",
    savingsGoal: "储蓄目标",
    session: "会话",
    song: "歌曲",
    songAudio: "歌曲音频",
    songFolder: "歌曲文件夹",
    songVersion: "歌曲版本",
    toAccount: "转入账户",
    transaction: "交易",
    transactionAttachment: "收据",
    transfer: "转账",
    trashItem: "回收站项目",
    user: "用户",
    userProfile: "用户资料",
    userSetting: "用户设置",
    verification: "验证",
    version: "版本",
};

/** One label per ID key: the name without "Id", put into the language's word order. */
const buildLabels = (toLabel: (name: string) => string) =>
    Object.fromEntries(
        UUID_LABEL_KEYS.map((key) => [key, key === "uuid" ? "UUID" : toLabel(key.replace(/Id$/, ""))])
    ) as Record<ValidationLabelKey, string>;

const loLabels = buildLabels((name) => `ID ${laoLabelNames[name] ?? "ລາຍການ"}`);
const thLabels = buildLabels((name) => `รหัส${thaiLabelNames[name] ?? "รายการ"}`);
const zhLabels = buildLabels((name) => `${chineseLabelNames[name] ?? "项目"} ID`);

const en: Record<ValidationMessageKey, string> = {
    required: "{label} is required",
    invalidUuid: "Invalid {label} format",
};

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidUuid: "ຮູບແບບ {label} ບໍ່ຖືກຕ້ອງ",
};

const th: Record<ValidationMessageKey, string> = {
    required: "กรุณาระบุ{label}",
    invalidUuid: "รูปแบบ{label}ไม่ถูกต้อง",
};

const zh: Record<ValidationMessageKey, string> = {
    required: "{label} 不能为空",
    invalidUuid: "{label} 格式不正确",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });