import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side gallery messages, en + lo + th + zh. Problems with a file itself are in locale.media.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    itemNotFound: 'The photo or video was not found.',
    itemAdded: 'Added to your gallery.',
    itemUpdated: 'Saved.',
    itemDeleted: 'Moved to the trash.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    itemNotFound: 'ບໍ່ພົບຮູບ ຫຼື ວິດີໂອນີ້.',
    itemAdded: 'ເພີ່ມໃສ່ຄັງຮູບແລ້ວ.',
    itemUpdated: 'ບັນທຶກແລ້ວ.',
    itemDeleted: 'ຍ້າຍໄປຖັງຂີ້ເຫຍື້ອແລ້ວ.',
  },
  th: {
    serverError: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
    itemNotFound: 'ไม่พบรูปหรือวิดีโอนี้',
    itemAdded: 'เพิ่มในคลังรูปแล้ว',
    itemUpdated: 'บันทึกแล้ว',
    itemDeleted: 'ย้ายไปถังขยะแล้ว',
  },
  zh: {
    serverError: '出错了，请重试。',
    itemNotFound: '未找到该照片或视频。',
    itemAdded: '已添加到图库。',
    itemUpdated: '已保存。',
    itemDeleted: '已移至回收站。',
  },
} satisfies Record<Locale, Record<string, string>>;

export type GalleryMessageKey = keyof typeof messages.en;

export const getGalleryMessage = (locale: Locale | undefined, key: GalleryMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
