// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMediaMessage }, { MediaServices: Media }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/media/locale.media"),
    import("../media.services"),
]);

describeProcedures(
    "media router",
    [
        {
            path: "media.createImageUpload", service: Media, method: "createImageUpload",
            input: { purpose: "SONG_COVER", fileName: "cover.png", mimeType: "image/png", sizeBytes: 2048 },
            // A GIF is not an accepted image type.
            invalid: { purpose: "SONG_COVER", fileName: "cover.gif", mimeType: "image/gif", sizeBytes: 2048 },
        },
        {
            path: "media.createChatUpload", service: Media, method: "createChatUpload",
            input: { fileName: "trip.mp4", mimeType: "video/mp4", sizeBytes: 2048 },
            invalid: { fileName: "page.html", mimeType: "text/html", sizeBytes: 2048 },
        },
        {
            path: "media.listLibrary", service: Media, method: "listLibrary",
            input: { kind: "VIDEO", limit: 24 }, invalid: { kind: "AUDIO", limit: 24 },
        },
    ],
    { get: getMediaMessage as never, logTag: "[media]" }
);

// The same shared schema validates the web form, so its rules are checked here too.
const { describe, expect, it } = await import("bun:test");
const { getMediaValidation, MEDIA_IMAGE_MAX_BYTES, MEDIA_RECEIPT_MAX_BYTES } = await import("@workspace/shared/schema/media");

describe("shared media schema", () => {
    const lo = getMediaValidation("lo").zodValidationCreateImageUpload;
    const valid = { purpose: "SONG_COVER", fileName: "ໜ້າປົກ.webp", mimeType: "image/webp", sizeBytes: 1000 };
    const message = (input: unknown) => {
        const result = lo.safeParse(input);
        return result.success ? null : result.error.issues[0]?.message;
    };

    it("accepts a Lao file name and the accepted image types", () => {
        expect(lo.safeParse(valid).success).toBe(true);
    });

    it("accepts a receipt up to 10 MB, and other images only up to 5 MB", () => {
        const receipt = { ...valid, purpose: "TRANSACTION_RECEIPT" };
        expect(message({ ...receipt, sizeBytes: MEDIA_RECEIPT_MAX_BYTES })).toBeNull();
        expect(message({ ...receipt, sizeBytes: MEDIA_RECEIPT_MAX_BYTES + 1 })).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 10 MB");
        expect(message({ ...receipt, mimeType: "application/pdf" })).toBe("ອັບໂຫຼດໄດ້ສະເພາະຮູບ JPG, PNG, WebP");
        for (const purpose of ["SONG_COVER", "PROFILE_AVATAR", "CONTACT_AVATAR"]) {
            expect(message({ ...valid, purpose, sizeBytes: MEDIA_IMAGE_MAX_BYTES + 1 })).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 5 MB");
        }
    });

    it("refuses other types, empty or too large files, and paths in the name, with messages in Lao", () => {
        expect(message({ ...valid, mimeType: "image/svg+xml" })).toBe("ອັບໂຫຼດໄດ້ສະເພາະຮູບ JPG, PNG, WebP");
        expect(message({ ...valid, sizeBytes: 0 })).toBe("ໄຟລ໌ບໍ່ມີຂໍ້ມູນ");
        expect(message({ ...valid, sizeBytes: MEDIA_IMAGE_MAX_BYTES + 1 })).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 5 MB");
        expect(message({ ...valid, fileName: "../etc/passwd.png" })).toBe("ຊື່ໄຟລ໌ ຕ້ອງບໍ່ມີໂຟນເດີ ຫຼື ຕົວອັກສອນພິເສດ");
        expect(message({ ...valid, fileName: "cover\u0007.png" })).toBe("ຊື່ໄຟລ໌ ຕ້ອງບໍ່ມີໂຟນເດີ ຫຼື ຕົວອັກສອນພິເສດ");
        expect(message({ ...valid, purpose: "AVATAR" })).toBe("ກະລຸນາເລືອກ ຈຸດປະສົງການອັບໂຫຼດ ທີ່ຖືກຕ້ອງ");
    });
});

describe("shared chat upload schema", () => {
    const lo = getMediaValidation("lo");
    const MB = 1024 * 1024;
    const problem = (mimeType: string, sizeBytes: number) =>
        lo.zodValidationCreateChatUpload.safeParse({ fileName: "a.bin", mimeType, sizeBytes }).error?.issues[0]?.message;

    it("accepts photos up to 10 MB and videos up to 50 MB", () => {
        for (const type of ["image/jpeg", "image/png", "image/webp"]) {
            expect(problem(type, 10 * MB)).toBeUndefined();
            expect(problem(type, 10 * MB + 1)).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 10 MB");
        }
        for (const type of ["video/mp4", "video/webm", "video/quicktime"]) {
            expect(problem(type, 50 * MB)).toBeUndefined();
            expect(problem(type, 50 * MB + 1)).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 50 MB");
        }
    });

    it("refuses other types and empty files", () => {
        for (const type of ["image/svg+xml", "image/gif", "video/x-msvideo", "application/pdf", ""]) {
            expect(problem(type, 10)).toBe("ສົ່ງໄດ້ສະເພາະຮູບ JPG, PNG, WebP ແລະ ວິດີໂອ MP4, WebM, MOV");
        }
        expect(problem("video/mp4", 0)).toBe("ໄຟລ໌ບໍ່ມີຂໍ້ມູນ");
    });

    it("a library page has 24 files unless asked, and at most 60", () => {
        expect(lo.zodValidationListLibrary.parse({})).toEqual({ limit: 24 });
        expect(lo.zodValidationListLibrary.safeParse({ limit: 61 }).success).toBe(false);
    });
});
