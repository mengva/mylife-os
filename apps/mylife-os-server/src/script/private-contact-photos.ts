// Makes contact photos that are still public private in Cloudinary (see docs/operations/DOCKER.md).
//   bun run media:private-contacts            counts them, changes nothing
//   bun run media:private-contacts --apply    changes them; safe to run again
import "../config/config.env";
import { prisma } from "../config/config.db";
import { privatizeContactPhotos } from "../modules/media/media.privatize";

const apply = process.argv.includes("--apply");
try {
    const { found, changed, missing, failed } = await privatizeContactPhotos({ apply });
    console.log(
        apply
            ? `Public contact photos: ${found}. Now private: ${changed}. Not in storage: ${missing}. Failed: ${failed}.`
            : `Public contact photos: ${found}. Nothing was changed. Run again with --apply to make them private.`
    );
    if (failed > 0) process.exitCode = 1;
} finally {
    await prisma.$disconnect();
}
