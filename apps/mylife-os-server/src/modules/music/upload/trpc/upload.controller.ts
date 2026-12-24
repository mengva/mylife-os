import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationConfirmAudioUpload,
    ZodValidationCreateAudioUpload,
    ZodValidationListUploads,
} from "@workspace/shared/schema/music";
import { musicSuccess, runMusic, toMusicActor } from "../../music.utils";
import { MusicUploadServices as Services } from "../upload.services";

export class tRPCMusicUploadController {
    static createUpload(ctx: MyContext, input: ZodValidationCreateAudioUpload) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.createUpload(actor, input));
    }

    static confirm(ctx: MyContext, input: ZodValidationConfirmAudioUpload) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "audioUploaded", await Services.confirm(actor, input)));
    }

    static recent(ctx: MyContext, input: ZodValidationListUploads) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, () => Services.recent(actor, input));
    }

    static remove(ctx: MyContext, id: string) {
        const actor = toMusicActor(ctx);
        return runMusic(actor, async () => musicSuccess(actor, "audioDeleted", await Services.remove(actor, id)));
    }
}
