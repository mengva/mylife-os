import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side media messages (business-rule errors), en + lo + th + zh.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    assetNotFound: 'The file was not found.',
    uploadMissing: 'The upload did not finish. Please choose the file again.',
    uploadInvalid: 'The uploaded file is not an accepted image or is too large.',
    audioInvalid: 'The uploaded file is not an accepted audio file or is too large.',
    videoInvalid: 'The uploaded file is not an accepted video or is too large.',
    assetInUse: 'This file is already used somewhere else.',
    tooManyUploads: 'Too many uploads. Please wait a moment and try again.',
    storageUnavailable: 'File storage is not available right now. Please try again later.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    assetNotFound: 'ບໍ່ພົບໄຟລ໌.',
    uploadMissing: 'ການອັບໂຫຼດບໍ່ສຳເລັດ. ກະລຸນາເລືອກໄຟລ໌ໃໝ່.',
    uploadInvalid: 'ໄຟລ໌ທີ່ອັບໂຫຼດບໍ່ແມ່ນຮູບທີ່ຮອງຮັບ ຫຼື ໃຫຍ່ເກີນໄປ.',
    audioInvalid: 'ໄຟລ໌ທີ່ອັບໂຫຼດບໍ່ແມ່ນໄຟລ໌ສຽງທີ່ຮອງຮັບ ຫຼື ໃຫຍ່ເກີນໄປ.',
    videoInvalid: 'ໄຟລ໌ທີ່ອັບໂຫຼດບໍ່ແມ່ນວິດີໂອທີ່ຮອງຮັບ ຫຼື ໃຫຍ່ເກີນໄປ.',
    assetInUse: 'ໄຟລ໌ນີ້ຖືກໃຊ້ຢູ່ບ່ອນອື່ນແລ້ວ.',
    tooManyUploads: 'ອັບໂຫຼດຫຼາຍເກີນໄປ. ກະລຸນາລໍຖ້າຈັກໜ້ອຍແລ້ວລອງໃໝ່.',
    storageUnavailable: 'ບ່ອນເກັບໄຟລ໌ໃຊ້ບໍ່ໄດ້ໃນຕອນນີ້. ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.',
  },
  th: {
    serverError: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
    assetNotFound: 'ไม่พบไฟล์',
    uploadMissing: 'การอัปโหลดไม่เสร็จสมบูรณ์ กรุณาเลือกไฟล์อีกครั้ง',
    uploadInvalid: 'ไฟล์ที่อัปโหลดไม่ใช่รูปที่รองรับหรือมีขนาดใหญ่เกินไป',
    audioInvalid: 'ไฟล์ที่อัปโหลดไม่ใช่ไฟล์เสียงที่รองรับหรือมีขนาดใหญ่เกินไป',
    videoInvalid: 'ไฟล์ที่อัปโหลดไม่ใช่วิดีโอที่รองรับหรือมีขนาดใหญ่เกินไป',
    assetInUse: 'ไฟล์นี้ถูกใช้อยู่ที่อื่นแล้ว',
    tooManyUploads: 'อัปโหลดมากเกินไป กรุณารอสักครู่แล้วลองใหม่',
    storageUnavailable: 'ที่เก็บไฟล์ใช้งานไม่ได้ในขณะนี้ กรุณาลองใหม่ภายหลัง',
  },
  zh: {
    serverError: '出错了，请重试。',
    assetNotFound: '未找到文件。',
    uploadMissing: '上传未完成，请重新选择文件。',
    uploadInvalid: '上传的文件不是支持的图片格式或过大。',
    audioInvalid: '上传的文件不是支持的音频格式或过大。',
    videoInvalid: '上传的文件不是支持的视频格式或过大。',
    assetInUse: '该文件已在其他地方使用。',
    tooManyUploads: '上传次数过多，请稍等片刻后重试。',
    storageUnavailable: '文件存储目前不可用，请稍后再试。',
  },
} satisfies Record<Locale, Record<string, string>>;

export type MediaMessageKey = keyof typeof messages.en;

export const getMediaMessage = (locale: Locale | undefined, key: MediaMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
