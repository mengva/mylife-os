import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side dashboard messages, en + lo + th + zh.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
  },
  th: {
    serverError: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
  },
  zh: {
    serverError: '出错了，请重试。',
  },
} satisfies Record<Locale, Record<string, string>>;

export type DashboardMessageKey = keyof typeof messages.en;

export const getDashboardMessage = (locale: Locale | undefined, key: DashboardMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
