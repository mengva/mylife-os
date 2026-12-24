import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side media messages (business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    assetNotFound: 'The file was not found.',
    uploadMissing: 'The upload did not finish. Please choose the file again.',
    uploadInvalid: 'The uploaded file is not an accepted image or is too large.',
    audioInvalid: 'The uploaded file is not an accepted audio file or is too large.',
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
    assetInUse: 'ໄຟລ໌ນີ້ຖືກໃຊ້ຢູ່ບ່ອນອື່ນແລ້ວ.',
    tooManyUploads: 'ອັບໂຫຼດຫຼາຍເກີນໄປ. ກະລຸນາລໍຖ້າຈັກໜ້ອຍແລ້ວລອງໃໝ່.',
    storageUnavailable: 'ບ່ອນເກັບໄຟລ໌ໃຊ້ບໍ່ໄດ້ໃນຕອນນີ້. ກະລຸນາລອງໃໝ່ພາຍຫຼັງ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type MediaMessageKey = keyof typeof messages.en;

export const getMediaMessage = (locale: Locale | undefined, key: MediaMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
