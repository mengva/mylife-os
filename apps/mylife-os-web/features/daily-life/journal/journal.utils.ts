// The parts an emoji is made of: keycaps (1️⃣), pictures, flags, skin tones, joiners and tags.
const EMOJI_PARTS_REGEX =
    /[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u200D|\uFE0F|[\u{E0020}-\u{E007F}]/gu

/** Counts the words separated by spaces. Emoji are not words. */
export function countWords(text: string): number {
    return text.replace(EMOJI_PARTS_REGEX, " ").split(/\s+/).filter(Boolean).length
}
