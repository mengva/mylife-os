import type { Locale } from '@/server/server/trpc/trpc.context';

// Server-side music messages (success toasts and business-rule errors), en + lo.
const messages = {
  en: {
    serverError: 'Something went wrong. Please try again.',
    audioNotFound: 'Audio file was not found.',
    listenRecorded: 'Listening history saved.',
    historyNotFound: 'This listen was not found.',
    historyRemoved: 'Removed from your listening history.',
    historyCleared: 'Listening history cleared.',
    songNotFound: 'Song was not found.',
    songCreated: 'Song saved.',
    songUpdated: 'Song updated.',
    songDeleted: 'Song deleted.',
    songsImported: 'Songs imported.',
    songHasAudio: 'This song has audio files. Remove its audio before deleting the song.',
    songCoverUpdated: 'Cover saved.',
    songCoverRemoved: 'Cover removed.',
  },
  lo: {
    serverError: 'ເກີດຂໍ້ຜິດພາດ. ກະລຸນາລອງໃໝ່.',
    audioNotFound: 'ບໍ່ພົບໄຟລ໌ສຽງ.',
    listenRecorded: 'ບັນທຶກປະຫວັດການຟັງແລ້ວ.',
    historyNotFound: 'ບໍ່ພົບລາຍການຟັງນີ້.',
    historyRemoved: 'ລຶບອອກຈາກປະຫວັດການຟັງແລ້ວ.',
    historyCleared: 'ລຶບປະຫວັດການຟັງທັງໝົດແລ້ວ.',
    songNotFound: 'ບໍ່ພົບເພງ.',
    songCreated: 'ບັນທຶກເພງແລ້ວ.',
    songUpdated: 'ອັບເດດເພງແລ້ວ.',
    songDeleted: 'ລຶບເພງແລ້ວ.',
    songsImported: 'ນຳເຂົ້າເພງແລ້ວ.',
    songHasAudio: 'ເພງນີ້ມີໄຟລ໌ສຽງ. ກະລຸນາລຶບໄຟລ໌ສຽງອອກກ່ອນຈຶ່ງລຶບເພງໄດ້.',
    songCoverUpdated: 'ບັນທຶກໜ້າປົກແລ້ວ.',
    songCoverRemoved: 'ລຶບໜ້າປົກແລ້ວ.',
  },
} satisfies Record<Locale, Record<string, string>>;

export type MusicMessageKey = keyof typeof messages.en;

export const getMusicMessage = (locale: Locale | undefined, key: MusicMessageKey): string =>
  messages[locale ?? 'en']?.[key] ?? messages.en[key];
