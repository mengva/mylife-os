import type { MyContext } from "@/server/server/trpc/trpc.context";
import type { ZodValidationCreateImageUpload } from "@workspace/shared/schema/media";
import { runMedia, toMediaActor } from "../media.utils";
import { MediaServices as Services } from "../media.services";

export class tRPCMediaController {
    static createImageUpload(ctx: MyContext, input: ZodValidationCreateImageUpload) {
        const actor = toMediaActor(ctx);
        return runMedia(actor, () => Services.createImageUpload(actor, input));
    }
}
