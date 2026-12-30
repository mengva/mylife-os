import type { FileStream } from "./media.storage";

// MP4 and MOV files of a phone can say where they were recorded, and with which phone. They are a row
// of boxes: 4 bytes size, 4 bytes type, content. Only the boxes a player needs are kept; every other
// one is emptied and renamed to "free", which players skip. No byte moves, so the size of the file and
// the parts a browser asks for stay right.
// Not removed: the date of the recording, and notes that are written between the pictures, as action
// cameras do with a place that moves.

/** Opens the stored video, whole or one part ("bytes=0-99"). */
export type OpenVideo = (range?: string) => Promise<FileStream | "range" | null>;

/** Bytes to replace: from `type` on (4 bytes) with "free", when set, and from `start` to before `end` with zeros. */
interface HiddenPart {
    type: number | null;
    start: number;
    end: number;
}

type Level = "file" | "moov" | "trak" | "mdia";
/** The boxes a player needs, and which of them have boxes of their own that are looked through. */
const KEPT: Record<Level, ReadonlySet<string>> = {
    file: new Set(["ftyp", "styp", "moov", "mdat", "moof", "mfra", "sidx", "ssix", "wide"]),
    moov: new Set(["mvhd", "trak", "mvex", "iods", "pssh"]),
    // "uuid" tells a player how to show a 360° video.
    trak: new Set(["tkhd", "tapt", "clip", "matt", "edts", "tref", "trgr", "load", "imap", "txas", "mdia", "uuid"]),
    mdia: new Set(["mdhd", "elng", "hdlr", "minf"]),
};
const isLevel = (type: string): type is Exclude<Level, "file"> => type === "moov" || type === "trak" || type === "mdia";
const FREE = new TextEncoder().encode("free");

/** How much is read at once while looking for the boxes: mostly their first bytes, far apart. */
const READ_BYTES = 64 * 1024;
/** The index of a video of 50 MB is much smaller than this. */
const MAX_INDEX_BYTES = 16 * 1024 * 1024;
/** Enough for a video that was saved in many fragments. */
const MAX_READS = 200;
const TIME_LIMIT_MS = 15_000;
/** Files whose places are remembered: a stored file never changes. */
const MAX_REMEMBERED = 1_000;

const problem = (reason: string) => new Error(`The structure of a video cannot be read: ${reason}`);

/** "bytes 5-9/100": where the sent part begins, and the size of the whole file. */
const placeOf = (file: FileStream): { start: number; total: number | null } => {
    if (file.status === 200) return { start: 0, total: null };
    const match = /^bytes (\d+)-\d+\/(\d+)$/.exec(file.contentRange ?? "");
    if (!match) throw problem("storage did not say which part it sent");
    return { start: Number(match[1]), total: Number(match[2]) };
};

/** Reads the file in parts, and keeps the last one: the next box often begins in it. */
class PartReader {
    private part: Uint8Array = new Uint8Array();
    private partStart = 0;
    private reads = 0;
    /** Known after the first read. */
    total = 0;

    constructor(private readonly open: OpenVideo) { }

    /** Up to `length` bytes from `start` on: fewer at the end of the file. */
    async read(start: number, length: number): Promise<Uint8Array> {
        const isRead = this.reads > 0 && start >= this.partStart && Math.min(start + length, this.total) <= this.partStart + this.part.length;
        if (!isRead) await this.load(start, Math.max(length, READ_BYTES));
        return this.part.subarray(start - this.partStart, start - this.partStart + length);
    }

    private async load(start: number, length: number): Promise<void> {
        if (++this.reads > MAX_READS) throw problem("too many parts");
        const file = await this.open(`bytes=${start}-${start + length - 1}`);
        if (file === null || file === "range") throw problem("a part is missing");
        const place = placeOf(file);
        this.part = new Uint8Array(await new Response(file.body).arrayBuffer());
        this.partStart = place.start;
        this.total = place.total ?? this.part.length;
        const wanted = Math.min(start + length, this.total);
        if (place.start > start || place.start + this.part.length < wanted) throw problem("storage sent another part");
    }
}

interface Box {
    type: string;
    /** Bytes before the content. */
    head: number;
    size: number;
}

/** The box that begins with these bytes, or null when they are no box that fits in `room`. */
const readBox = (bytes: Uint8Array, room: number): Box | null => {
    if (bytes.length < 8) return null;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const type = String.fromCharCode(...bytes.subarray(4, 8));
    let size = view.getUint32(0);
    let head = 8;
    if (size === 1) {
        if (bytes.length < 16) return null;
        size = Number(view.getBigUint64(8));
        head = 16;
    } else if (size === 0) size = room; // to the end
    return size >= head && size <= room ? { type, head, size } : null;
};

const hide = (at: number, { head, size }: Box): HiddenPart => ({ type: at + 4, start: at + head, end: at + size });

/** The hidden parts inside a box of the index. `base`: where these bytes are in the file. */
const findInside = (level: Level, bytes: Uint8Array, base: number): HiddenPart[] => {
    const found: HiddenPart[] = [];
    let at = 0;
    while (at + 8 <= bytes.length) {
        const box = readBox(bytes.subarray(at), bytes.length - at);
        if (!box) throw problem("a wrong size in the index");
        if (box.type === "cmov") throw problem("the index is compressed");
        if (!KEPT[level].has(box.type)) found.push(hide(base + at, box));
        else if (isLevel(box.type)) {
            found.push(...findInside(box.type, bytes.subarray(at + box.head, at + box.size), base + at + box.head));
        }
        at += box.size;
    }
    return found;
};

const findHiddenParts = async (open: OpenVideo): Promise<HiddenPart[]> => {
    const reader = new PartReader(open);
    const found: HiddenPart[] = [];
    let hasIndex = false;
    let at = 0;
    do {
        const first = await reader.read(at, 16);
        const box = readBox(first, reader.total - at);
        if (!box) {
            const isCutOff = String.fromCharCode(...first.subarray(4, 8)) === "mdat";
            // Without an index nothing can be played, and nothing says what this file is.
            if (!hasIndex) throw problem("no index");
            // Some phones add notes after the last box. The end of a cut off picture stays.
            if (!isCutOff) found.push({ type: null, start: at, end: reader.total });
            break;
        }
        if (box.type === "moov") {
            if (box.size > MAX_INDEX_BYTES) throw problem("the index is too large");
            const content = await reader.read(at + box.head, box.size - box.head);
            found.push(...findInside("moov", content, at + box.head));
            hasIndex = true;
        } else if (!KEPT.file.has(box.type)) found.push(hide(at, box));
        at += box.size;
    } while (at < reader.total);
    if (!hasIndex) throw problem("no index");
    return found;
};

const withTimeLimit = async <T>(work: Promise<T>): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const limit = new Promise<never>((_done, reject) => {
        timer = setTimeout(() => reject(problem("it took too long")), TIME_LIMIT_MS);
    });
    try {
        return await Promise.race([work, limit]);
    } finally {
        clearTimeout(timer);
    }
};

/** By storage key, the last used at the end. Requests at the same time share one search. */
const remembered = new Map<string, Promise<HiddenPart[]>>();

const hiddenPartsOf = (storageKey: string, open: OpenVideo): Promise<HiddenPart[]> => {
    const known = remembered.get(storageKey);
    const parts = known ?? withTimeLimit(findHiddenParts(open));
    remembered.delete(storageKey);
    remembered.set(storageKey, parts);
    if (!known) {
        // Not kept when it failed: storage may answer the next time.
        parts.catch(() => remembered.delete(storageKey));
        const oldest = remembered.keys().next().value;
        if (remembered.size > MAX_REMEMBERED && oldest !== undefined) remembered.delete(oldest);
    }
    return parts;
};

/** Replaces the hidden parts in these bytes, which begin at `at` in the file. */
const cover = (bytes: Uint8Array, at: number, parts: HiddenPart[]): Uint8Array => {
    const clean = new Uint8Array(bytes);
    for (const { type, start, end } of parts) {
        if (type !== null) FREE.forEach((letter, i) => {
            const place = type + i - at;
            if (place >= 0 && place < clean.length) clean[place] = letter;
        });
        if (end > at && start < at + clean.length) clean.fill(0, Math.max(0, start - at), end - at);
    }
    return clean;
};

/**
 * Opens a stored MP4 or MOV video for viewing, without the place, the phone and other notes in it.
 * Fails when its boxes cannot be read: then nobody can say what it would tell.
 */
export const openVideoWithoutNotes = async (storageKey: string, open: OpenVideo, range?: string): Promise<FileStream | "range" | null> => {
    const video = await open(range);
    if (video === null || video === "range") return video;
    try {
        const parts = await hiddenPartsOf(storageKey, open);
        let at = placeOf(video).start;
        const body = video.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
            transform(chunk, controller) {
                controller.enqueue(cover(chunk, at, parts));
                at += chunk.length;
            },
        }));
        return { ...video, body };
    } catch (error) {
        await video.body.cancel().catch(() => undefined);
        throw error;
    }
};
