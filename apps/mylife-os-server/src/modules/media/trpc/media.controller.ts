import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationCreateChatUpload, ZodValidationCreateImageUpload, ZodValidationListLibrary } from "@workspace/shared/schema/media";
import { runMedia, toMediaActor } from "../media.utils";
import { MediaServices as Services } from "../media.services";

export class tRPCMediaController {
    static createImageUpload(ctx: MyContext, input: ZodValidationCreateImageUpload) {
        const actor = toMediaActor(ctx);
        return runMedia(actor, () => Services.createImageUpload(actor, input));
    }

    static createChatUpload(ctx: MyContext, input: ZodValidationCreateChatUpload) {
        const actor = toMediaActor(ctx);
        return runMedia(actor, () => Services.createChatUpload(actor, input));
    }

    static listLibrary(ctx: MyContext, input: ZodValidationListLibrary) {
        const actor = toMediaActor(ctx);
        return runMedia(actor, () => Services.listLibrary(actor, input));
    }
}
