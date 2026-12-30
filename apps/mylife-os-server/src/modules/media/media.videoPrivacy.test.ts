import { describe, expect, it, mock } from "bun:test";
import { errorOf } from "@/server/utils/util.testHelpers";
import { box, PHONE_VIDEO, PLACE, serveVideo, TRACK } from "./media.testVideos";
import { openVideoWithoutNotes, type OpenVideo } from "./media.videoPrivacy";

let files = 0;
/** A stored file with a key of its own: the places in a file are remembered by its key. */
const store = (file: Uint8Array) => {
    const key = `app/chat-videos/u/${++files}`;
    const open = mock<OpenVideo>(async (range) => serveVideo(file, range));
    const view = async (range?: string) => {
        const video = await openVideoWithoutNotes(key, open, range);
        if (video === null || video === "range") throw new Error("no video");
        return { ...video, bytes: Buffer.from(await new Response(video.body).arrayBuffer()) };
    };
    return { key, open, view };
};
const join = (...boxes: Uint8Array[]) => Buffer.concat(boxes);
const index = (...boxes: Uint8Array[]) => box("moov", box("mvhd", "length"), TRACK, ...boxes);
/** The same box, empty. */
const empty = (part: Uint8Array) => box("free", new Uint8Array(part.length - 8));

describe("openVideoWithoutNotes", () => {
    it("empties the notes, and changes no other byte", async () => {
        const meta = box("meta", `location.ISO6709${PLACE}`);
        const udta = box("udta", box("\xa9xyz", PLACE));
        const { bytes, contentLength } = await store(PHONE_VIDEO).view();
        expect(bytes).toEqual(join(box("ftyp", "qt  "), box("mdat", "the picture"), index(empty(meta), empty(udta))));
        expect(contentLength).toBe(String(PHONE_VIDEO.length));
    });

    it("gives the same bytes for every part a browser can ask for", async () => {
        const { view } = store(PHONE_VIDEO);
        const whole = (await view()).bytes;
        for (let start = 0; start < whole.length; start++) {
            for (const end of [start, start + 5, whole.length - 1]) {
                const part = await view(`bytes=${start}-${end}`);
                expect(part.bytes).toEqual(whole.subarray(start, end + 1));
            }
        }
        expect((await view("bytes=3-9")).contentRange).toBe(`bytes 3-9/${whole.length}`);
    });

    it("finds notes in a track, beside the index, in an unknown box and after the last box", async () => {
        const notes = [box("uuid", PLACE), box("meta", PLACE), box("udta", PLACE), box("Phon", PLACE), box("free", PLACE)];
        const track = box("trak", box("tkhd", "track"), box("udta", PLACE), box("mdia", box("minf", "samples"), box("udta", PLACE)));
        const file = join(box("ftyp", "mp42"), index(track, box("smta", PLACE)), box("mdat", "the picture"), ...notes, Buffer.from(`SEFT ${PLACE}`));
        const { bytes } = await store(file).view();
        expect(file.includes(PLACE)).toBe(true);
        expect(bytes.includes(PLACE)).toBe(false);
        expect(bytes).toHaveLength(file.length);
        for (const needed of ["length", "track", "samples", "the picture"]) expect(bytes.includes(needed)).toBe(true);
    });

    it("reads boxes with a long size, and a last box that goes to the end", async () => {
        const long = Buffer.concat([Buffer.from([0, 0, 0, 1]), Buffer.from("meta"), Buffer.alloc(8), Buffer.from(PLACE)]);
        long.writeBigUInt64BE(BigInt(long.length), 8);
        const toTheEnd = box("mdat", "the picture");
        toTheEnd.fill(0, 0, 4);
        const { bytes } = await store(join(box("ftyp", "mp42"), index(), long, toTheEnd)).view();
        expect(bytes.includes(PLACE)).toBe(false);
        expect(bytes.subarray(-19)).toEqual(Buffer.from(toTheEnd));
    });

    it("reads little of a large video, and looks only once, also for requests at the same moment", async () => {
        const picture = new Uint8Array(3_000_000).fill(7);
        const { open, view } = store(join(box("ftyp", "qt  "), box("mdat", picture), index(box("udta", PLACE))));
        const parts = await Promise.all([view("bytes=0-9"), view("bytes=2999990-")]);
        expect(parts[1]!.bytes.includes(PLACE)).toBe(false);
        // Two for the browser, and two to look: the beginning and the index.
        expect(open).toHaveBeenCalledTimes(4);
        await view("bytes=5-6");
        expect(open).toHaveBeenCalledTimes(5);
    });

    it("refuses a file that it cannot read, and closes it", async () => {
        const wrongSize = box("udta", PLACE);
        wrongSize[2] = 9;
        const cases = {
            "no index": join(box("ftyp", "mp42"), box("mdat", PLACE)),
            "no video": Buffer.from(`just text ${PLACE}`),
            "a wrong size in the index": join(box("ftyp", "mp42"), index(wrongSize)),
            "a compressed index": join(box("ftyp", "mp42"), box("moov", box("cmov", PLACE))),
        };
        for (const file of Object.values(cases)) {
            const { key, open } = store(file);
            expect(String(await errorOf(openVideoWithoutNotes(key, open)))).toContain("The structure of a video cannot be read");
            const first = await open.mock.results[0]!.value;
            expect((await (first as { body: ReadableStream }).body.getReader().read()).done).toBe(true);
        }
    });

    it("tries again after storage failed, and passes on what is missing", async () => {
        const { key, open, view } = store(PHONE_VIDEO);
        open.mockImplementationOnce(async () => serveVideo(PHONE_VIDEO));
        open.mockImplementationOnce(async () => { throw new Error("Storage answered 500 for a video"); });
        expect(String(await errorOf(openVideoWithoutNotes(key, open)))).toContain("Storage answered 500");
        expect((await view()).bytes.includes(PLACE)).toBe(false);

        expect(await openVideoWithoutNotes("gone", async () => null)).toBeNull();
        expect(await openVideoWithoutNotes("k", async () => "range", "bytes=99-")).toBe("range");
    });

    it("works when storage sends the whole file instead of a part", async () => {
        const video = await openVideoWithoutNotes("whole", async () => serveVideo(PHONE_VIDEO), "bytes=4-");
        if (video === null || video === "range") throw new Error("no video");
        expect(video.status).toBe(200);
        expect(Buffer.from(await new Response(video.body).arrayBuffer()).includes(PLACE)).toBe(false);
    });
});
