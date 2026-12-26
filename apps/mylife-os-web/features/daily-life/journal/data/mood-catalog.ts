import type { Locale } from "@workspace/shared/locale/common"
import { createDateFormat } from "@/lib/i18n/intl-format"
export type MoodCategoryKey =
    | "ALL"
    | "FACES_HEARTS_FUNNY"
    | "MUSIC_SONGWRITING"
    | "CODING_TECH"
    | "DAILY_TRAVEL_FOOD"
    | "GESTURES_SYMBOLS";

export type MoodSubGroup =
    | "FUNNY_SILLY"
    | "LOVE_HEARTS"
    | "HYPE_COOL"
    | "NEUTRAL_TIRED_STRESS"
    | "SAD_ANGRY_DEAD"
    | "MUSIC"
    | "CODING"
    | "NATURE_FLOWERS"
    | "TRAVEL_PLACES"
    | "FOOD_DRINK"
    | "GESTURES_SYMBOLS";

export type MoodKey =
    // 1.1 ຮາ / ຕະຫຼົກ / ແຊບ
    | "LAUGH_TEARS"
    | "ROLLING_LAUGH"
    | "GRINNING_SQUINT"
    | "VERY_HAPPY"
    | "BEAMING"
    | "WINK"
    | "SWEAT_SMILE"
    | "ZANY_SILLY"
    | "WINK_TONGUE"
    | "TONGUE_OUT"
    | "CLOWN"
    | "MONKEY_SEE_NO_EVIL"
    | "MONKEY_HEAR_NO_EVIL"
    | "MONKEY_SPEAK_NO_EVIL"
    | "GHOST"
    | "ALIEN"
    | "ROBOT"
    | "POOP"
    | "MELTING_FACE"
    | "SALUTING_FACE"
    // 1.2 ຮັກ / ຫົວໃຈ / ອິນເລີບ
    | "RED_HEART"
    | "TWO_HEARTS"
    | "SPARKLING_HEART"
    | "GROWING_HEART"
    | "BEATING_HEART"
    | "REVOLVING_HEARTS"
    | "HEART_ARROW"
    | "HEART_GIFT"
    | "HEART_EYES_FACE"
    | "SMILING_HEARTS"
    | "FACE_BLOWING_KISS"
    | "HEART_CAT"
    | "HEART_HANDS"
    | "LOVE_LETTER"
    | "ROSE"
    | "TULIP"
    | "BOUQUET"
    // 1.3 ຕື່ນເຕັ້ນ / ໄອເດຍແຕກ / ເທ່
    | "STAR_STRUCK"
    | "FIRE"
    | "HIGH_VOLTAGE"
    | "SPARKLES_HYPE"
    | "COLLISION_IDEA"
    | "EXPLODING_HEAD"
    | "BRAIN"
    | "COOL_SUNGLASSES"
    | "PARTING_FACE"
    | "PARTY_POPPER"
    | "ROCKET"
    | "TROPHY"
    | "FLEXED_BICEPS"
    | "OK_HAND"
    | "RAISING_HANDS"
    // 1.4 ປົກກະຕິ / ງົງ / ເມື່ອຍ / ຄຽດ
    | "NEUTRAL"
    | "EXPRESSIONLESS"
    | "EYE_ROLL"
    | "SMIRKING"
    | "UNAMUSED"
    | "WOOZY_CONFUSED"
    | "CONFUSED_FACE"
    | "DIAGONAL_MOUTH"
    | "THINKING"
    | "SHUSHING"
    | "SLEEPING"
    | "YAWNING"
    | "SLEEPY_FACE"
    | "TIRED_FACE"
    | "PERSEVERING"
    | "CONFOUNDED"
    | "FEARFUL"
    | "ANXIOUS_SWEAT"
    | "SCREAMING_FEAR"
    | "RELIEVED"
    // 1.5 ເສົ້າ / ໃຈຮ້າຍ / ວິນຍານຫຼຸດ
    | "PENSIVE_SAD"
    | "DISAPPOINTED"
    | "WORRIED"
    | "CRYING"
    | "LOUDLY_CRYING"
    | "ENRAGED"
    | "SYMBOLS_MOUTH_ANGRY"
    | "HUFFING_ANGRY"
    | "BROKEN_HEART"
    | "SKULL_DEAD"
    | "HEADSTONE"
    | "CLOUD_RAIN_SAD"
    | "THUNDER_RAIN_SAD"
    // 2. ເພງ, ສຽງ & ການແຕ່ງເພງ
    | "MUSICAL_NOTE"
    | "MUSICAL_NOTES"
    | "MUSICAL_SCORE"
    | "MUSICAL_KEYBOARD"
    | "GUITAR"
    | "DRUM"
    | "SAXOPHONE"
    | "TRUMPET"
    | "VIOLIN"
    | "ACCORDION"
    | "MICROPHONE"
    | "HEADPHONE"
    | "RADIO"
    | "STUDIO_MICROPHONE"
    | "LEVEL_SLIDER"
    | "CONTROL_KNOBS"
    | "DVD"
    | "OPTICAL_DISC"
    | "VIDEOCASSETTE"
    | "SPEAKER_HIGH_VOLUME"
    | "SPEAKER_LOW_VOLUME"
    | "LOUDSPEAKER"
    | "MEGAHONE"
    | "MIRROR_BALL"
    | "CRESCENT_MOON"
    | "STAR"
    | "SPARKLES_MUSIC"
    | "DIZZY_STAR"
    | "NIGHT_WITH_STARS"
    | "MILKY_WAY"
    | "CANDLE"
    | "WINE_GLASS"
    | "HOT_BEVERAGE"
    | "CLOUD_RAIN_MUSIC"
    // 3. ຂຽນໂຄດ, ຄອມພິວເຕີ & ໂປຣເຈັກ
    | "LAPTOP"
    | "DESKTOP_COMPUTER"
    | "KEYBOARD"
    | "COMPUTER_MOUSE"
    | "MOBILE_PHONE"
    | "WATCH"
    | "HAMMER_AND_WRENCH"
    | "WRENCH"
    | "GEAR"
    | "NUT_AND_BOLT"
    | "ALEMBIC_LAB"
    | "DNA"
    | "ANTENNA_BARS"
    | "ELECTRIC_PLUG"
    | "FLOPPY_DISK"
    | "CD_STORAGE"
    | "OPEN_FILE_FOLDER"
    | "FILE_FOLDER"
    | "MEMO"
    | "PUSHPIN"
    | "ROUND_PUSHPIN"
    | "COMPASS"
    | "WORLD_MAP"
    | "BAR_CHART"
    | "CHART_INCREASING"
    | "CHART_DECREASING"
    | "CHECK_MARK_BUTTON"
    | "CROSS_MARK"
    | "WARNING"
    | "STOP_SIGN"
    | "COUNTERCLOCKWISE_ARROWS"
    | "HOURGLASS_FLOWING"
    | "STOPWATCH"
    // 4.1 ທຳມະຊາດ & ດອກໄມ້
    | "CHERRY_BLOSSOM"
    | "HIBISCUS"
    | "SUNFLOWER"
    | "BLOSSOM"
    | "TULIP_FLOWER"
    | "SEEDLING"
    | "HERB"
    | "FOUR_LEAF_CLOVER"
    | "EVERGREEN_TREE"
    | "DECIDUOUS_TREE"
    | "PALM_TREE"
    | "CACTUS"
    | "SHEAF_OF_RICE"
    | "FALLEN_LEAF"
    | "MAPLE_LEAF"
    | "MUSHROOM"
    | "WATER_WAVE"
    | "MOUNTAIN_SNOW"
    | "SUNRISE_OVER_MOUNTAIN"
    | "SUNRISE"
    | "SUN"
    | "SUN_BEHIND_SMALL_CLOUD"
    | "SUN_BEHIND_CLOUD"
    | "RAINBOW"
    // 4.2 ການເດີນທາງ & ສະຖານທີ່
    | "MOTORCYCLE"
    | "AUTOMOBILE"
    | "TAXI"
    | "BUS"
    | "AIRPLANE"
    | "LOCOMOTIVE"
    | "BICYCLE"
    | "FUEL_PUMP"
    | "HOUSE"
    | "HOUSE_WITH_GARDEN"
    | "OFFICE_BUILDING"
    | "SCHOOL"
    | "CAMPING"
    | "BEACH_WITH_UMBRELLA"
    | "MOUNTAIN"
    | "JAPANESE_CASTLE"
    | "SHINTO_SHRINE"
    | "STATUE_OF_LIBERTY"
    // 4.3 ອາຫານ & ເຄື່ອງດື່ມ
    | "STEAMING_BOWL"
    | "POT_OF_FOOD"
    | "CURRY_RICE"
    | "COOKED_RICE"
    | "RICE_BALL"
    | "SUSHI"
    | "FRIED_SHRIMP"
    | "DUMPLING"
    | "ODEN"
    | "HAMBURGER"
    | "PIZZA"
    | "FRENCH_FRIES"
    | "POULTRY_LEG"
    | "MEAT_ON_BONE"
    | "EGG"
    | "PANCAKES"
    | "CROISSANT"
    | "BREAD"
    | "GREEN_SALAD"
    | "SHAVED_ICE"
    | "SOFT_ICE_CREAM"
    | "SHORTCAKE"
    | "DOUGHNUT"
    | "COOKIE"
    | "CHOCOLATE_BAR"
    | "CANDY"
    | "BUBBLE_TEA"
    | "COFFEE_CUP"
    | "TEACUP_WITHOUT_HANDLE"
    | "CUP_WITH_STRAW"
    | "BEER_MUG"
    | "CLINKING_BEER_MUGS"
    | "CLINKING_GLASSES"
    // 5. ທ່າທາງ & ສັນຍາລັກ
    | "THUMBS_UP"
    | "THUMBS_DOWN"
    | "CLAPPING_HANDS"
    | "RAISED_HANDS_GESTURE"
    | "HANDSHAKE"
    | "FOLDED_HANDS"
    | "CROSSED_FINGERS"
    | "VICTORY_HAND"
    | "LOVE_YOU_GESTURE"
    | "SIGN_OF_THE_HORNS"
    | "WAVING_HAND"
    | "HAND_WITH_FINGERS_SPLAYED"
    | "RAISED_HAND"
    | "VULCAN_SALUTE"
    | "BACKHAND_INDEX_POINTING_RIGHT"
    | "BACKHAND_INDEX_POINTING_LEFT"
    | "BACKHAND_INDEX_POINTING_UP"
    | "BACKHAND_INDEX_POINTING_DOWN"
    | "INDEX_POINTING_UP"
    | "LIGHT_BULB"
    | "KEY"
    | "LOCKED"
    | "UNLOCKED"
    | "BELL"
    | "BELL_WITH_SLASH"
    | "PIN_MARK"
    | "DIRECT_HIT"
    | "PUZZLE_PIECE"
    | "GAME_DIE"
    | "CHESS_PAWN"
    | "HOURGLASS_NOT_DONE"
    | "HOURGLASS_DONE"
    | "CALENDAR"
    | "SPIRAL_CALENDAR";

export interface EmojiCatalogItem {
    key: MoodKey;
    emoji: string;
    category: Exclude<MoodCategoryKey, "ALL">;
    subGroup: MoodSubGroup;
    label: Record<Locale, string>;
    keywords: string[];
}

export const EMOJI_CATEGORIES: {
    key: MoodCategoryKey;
    label: Record<Locale, string>;
}[] = [
        { key: "ALL", label: { lo: "ທັງໝົດ", en: "All", th: "ทั้งหมด", zh: "全部" } },
        {
            key: "FACES_HEARTS_FUNNY",
            label: { lo: "ອາລົມ & ຮາໆ", en: "Faces & Funny", th: "อารมณ์และฮาๆ", zh: "表情与搞笑" },
        },
        {
            key: "MUSIC_SONGWRITING",
            label: { lo: "ເພງ & ແຕ່ງເພງ", en: "Music", th: "เพลง", zh: "音乐" },
        },
        {
            key: "CODING_TECH",
            label: { lo: "ຂຽນໂຄດ & Tech", en: "Coding & Tech", th: "เขียนโค้ดและเทค", zh: "编程与科技" },
        },
        {
            key: "DAILY_TRAVEL_FOOD",
            label: { lo: "ຊີວິດ / ທ່ຽວ / ກິນ", en: "Life, Travel & Food", th: "ชีวิต เที่ยว และกิน", zh: "生活、旅行与美食" },
        },
        {
            key: "GESTURES_SYMBOLS",
            label: { lo: "ທ່າທາງ & ສັນຍາລັກ", en: "Gestures & Symbols", th: "ท่าทางและสัญลักษณ์", zh: "手势与符号" },
        },
    ];

export type MoodType =
    | "VERY_HAPPY"
    | "HAPPY"
    | "NEUTRAL"
    | "SAD"
    | "VERY_SAD"
    | "STRESSED"
    | "ANGRY"
    | "TIRED";

export type LangCode = Locale;

export interface JournalEntry {
    mood: MoodType;
    title: string;
    content: string;
    high: string;
    grat: string;
    less: string;
}

export const TODAY = "2026-11-29";


export const pad = (n: number) => String(n).padStart(2, "0");

export const iso = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseDate = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    if (y && m && d) {
        return new Date(y, (m || 1) - 1, d || 1);
    }
    return;
};

export const formatDate = (
    locale: string,
    d: Date,
    opts: Intl.DateTimeFormatOptions
) => createDateFormat(locale, opts).format(d);