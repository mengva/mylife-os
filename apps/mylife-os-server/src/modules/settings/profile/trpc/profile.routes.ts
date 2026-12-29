import { protectedProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getSettingsProfileValidation } from "@workspace/shared/schema/settings";
import { tRPCProfileController as Controller } from "./profile.controller";

// Input schemas: English messages by default; the client shows its own localized form errors.
const { zodValidationUpdateProfile, zodValidationSetAvatar } = getSettingsProfileValidation();

export const tRPCSettingsProfileRouter = router({
    get: protectedProcedure.query(({ ctx }) => Controller.get(ctx)),
    /** The trusted devices of the user. Removing one is auth.revokeDevice. */
    devices: protectedProcedure.query(({ ctx }) => Controller.devices(ctx)),
    update: protectedProcedure.input(zodValidationUpdateProfile).mutation(({ ctx, input }) => Controller.update(ctx, input)),
    /** Image from media.createImageUpload (purpose PROFILE_AVATAR), or null to remove. */
    setAvatar: protectedProcedure.input(zodValidationSetAvatar).mutation(({ ctx, input }) => Controller.setAvatar(ctx, input)),
});
