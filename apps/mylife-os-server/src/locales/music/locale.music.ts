import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side music messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    audioNotFound: 'Audio file was not found.',
    listenRecorded: 'Listening history saved.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    audioNotFound: 'ບໍ່ພົບໄຟລ໌ສຽງ.',
    listenRecorded: 'ບັນທຶກປະຫວັດການຟັງແລ້ວ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type MusicMessageKey = keyof typeof messages.en;

export const getMusicMessage = (locale: Locale | undefined, key: MusicMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
