import type { FileStream } from "./media.storage";

// Small MP4 files for tests: the right boxes, but no real picture. The place is made up.

/** One box: its size, its type (4 letters), and text, bytes or other boxes. */
export const box = (type: string, ...content: (string | Uint8Array)[]): Uint8Array => {
    const body = Buffer.concat(content.map((part) => (typeof part === "string" ? Buffer.from(part) : part)));
    const head = Buffer.alloc(8);
    head.writeUInt32BE(8 + body.length, 0);
    head.write(type, 4, "latin1");
    return Buffer.concat([head, body]);
};

export const PLACE = "+17.1234+102.5678/";
export const TRACK = box("trak", box("tkhd", "track"), box("mdia", box("mdhd", "time"), box("minf", "samples")));

/** Like the video of a phone: the place is in the index, once for each of the two usual ways. */
export const PHONE_VIDEO: Uint8Array = Buffer.concat([
    box("ftyp", "qt  "),
    box("mdat", "the picture"),
    box("moov", box("mvhd", "length"), TRACK, box("meta", `location.ISO6709${PLACE}`), box("udta", box("\xa9xyz", PLACE))),
]);

/** What storage answers, in pieces of 7 bytes: a box is often cut by the end of a piece. */
export const serveVideo = (file: Uint8Array, range?: string): FileStream | "range" => {
    const asked = /^bytes=(\d+)-(\d*)$/.exec(range ?? "");
    const start = Number(asked?.[1] ?? 0);
    if (start >= file.length) return "range";
    const end = Math.min(asked?.[2] ? Number(asked[2]) : Infinity, file.length - 1);
    const part = file.slice(start, end + 1);
    return {
        status: asked ? 206 : 200,
        body: new ReadableStream({
            start(controller) {
                for (let at = 0; at < part.length; at += 7) controller.enqueue(part.slice(at, at + 7));
                controller.close();
            },
        }),
        contentLength: String(part.length),
        contentRange: asked ? `bytes ${start}-${end}/${file.length}` : null,
    };
};
