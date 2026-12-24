import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side chat messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    // friends
    userNotFound: 'User was not found.',
    cannotAddSelf: 'You cannot send a friend request to yourself.',
    cannotRequest: 'You cannot send a friend request to this user.',
    alreadyFriends: 'You are already friends.',
    requestAlreadySent: 'You have already sent a friend request to this user.',
    requestCooldown: 'This request was declined recently. Please try again later.',
    requestSent: 'Friend request sent.',
    requestAccepted: 'Friend request accepted.',
    requestDeclined: 'Friend request declined.',
    requestCancelled: 'Friend request cancelled.',
    requestNotFound: 'Friend request was not found.',
    friendRemoved: 'Friend removed.',
    notFriends: 'You are not friends with this user.',
    userBlocked: 'User blocked.',
    userUnblocked: 'User unblocked.',
    cannotBlockSelf: 'You cannot block yourself.',
    // conversations
    conversationNotFound: 'Conversation was not found.',
    messageNotFound: 'Message was not found.',
    replyNotFound: 'The message you are replying to was not found.',
    cannotSendMessage: 'You can only send messages to friends.',
    messageDeleted: 'Message deleted.',
    cannotDeleteMessage: 'You can only delete your own messages.',
    cannotReact: 'You can only react to messages from friends.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່ອີກຄັ້ງ.',
    // friends
    userNotFound: 'ບໍ່ພົບຜູ້ໃຊ້.',
    cannotAddSelf: 'ທ່ານບໍ່ສາມາດສົ່ງຄຳຂໍເປັນໝູ່ຫາຕົນເອງໄດ້.',
    cannotRequest: 'ທ່ານບໍ່ສາມາດສົ່ງຄຳຂໍເປັນໝູ່ຫາຜູ້ໃຊ້ນີ້ໄດ້.',
    alreadyFriends: 'ທ່ານເປັນໝູ່ກັນແລ້ວ.',
    requestAlreadySent: 'ທ່ານໄດ້ສົ່ງຄຳຂໍເປັນໝູ່ຫາຜູ້ໃຊ້ນີ້ແລ້ວ.',
    requestCooldown: 'ຄຳຂໍນີ້ຫາກໍຖືກປະຕິເສດ. ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.',
    requestSent: 'ສົ່ງຄຳຂໍເປັນໝູ່ແລ້ວ.',
    requestAccepted: 'ຮັບເປັນໝູ່ແລ້ວ.',
    requestDeclined: 'ປະຕິເສດຄຳຂໍເປັນໝູ່ແລ້ວ.',
    requestCancelled: 'ຍົກເລີກຄຳຂໍເປັນໝູ່ແລ້ວ.',
    requestNotFound: 'ບໍ່ພົບຄຳຂໍເປັນໝູ່.',
    friendRemoved: 'ລຶບໝູ່ແລ້ວ.',
    notFriends: 'ທ່ານຍັງບໍ່ໄດ້ເປັນໝູ່ກັບຜູ້ໃຊ້ນີ້.',
    userBlocked: 'ບລັອກຜູ້ໃຊ້ແລ້ວ.',
    userUnblocked: 'ຍົກເລີກການບລັອກແລ້ວ.',
    cannotBlockSelf: 'ທ່ານບໍ່ສາມາດບລັອກຕົນເອງໄດ້.',
    // conversations
    conversationNotFound: 'ບໍ່ພົບການສົນທະນາ.',
    messageNotFound: 'ບໍ່ພົບຂໍ້ຄວາມ.',
    replyNotFound: 'ບໍ່ພົບຂໍ້ຄວາມທີ່ທ່ານຕອບກັບ.',
    cannotSendMessage: 'ທ່ານສົ່ງຂໍ້ຄວາມໄດ້ສະເພາະຫາໝູ່ເທົ່ານັ້ນ.',
    messageDeleted: 'ລຶບຂໍ້ຄວາມແລ້ວ.',
    cannotDeleteMessage: 'ທ່ານລຶບໄດ້ສະເພາະຂໍ້ຄວາມຂອງຕົນເອງ.',
    cannotReact: 'ທ່ານສະແດງຄວາມຮູ້ສຶກໄດ້ສະເພາະໃນແຊັດກັບໝູ່ເທົ່ານັ້ນ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type ChatMessageKey = keyof typeof messages.en;

export const getChatMessage = (
  locale: Locale | undefined,
  key: ChatMessageKey,
  params?: Record<string, string | number>
): string => {
  const template = messages[locale ?? 'en']?.[key] ?? messages.en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
};
