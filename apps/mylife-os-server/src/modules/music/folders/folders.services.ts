import type { ZodValidationCreateSongFolder, ZodValidationUpdateSongFolder } from "@workspace/shared/schema/music";
import { isUniqueViolation, musicError, type MusicActor } from "../music.utils";
import { MusicFoldersRepository as Repo, type SongFolderRow } from "./folders.repository";
import type { SongFolderDto } from "./folders.type";

const toDto = (row: SongFolderRow): SongFolderDto => ({ id: row.id, name: row.name, songCount: row._count.songs });

/** Names are unique per user, whatever their upper and lower case. `ownId` is the folder that gets the name. */
const saveName = async <T>(actor: MusicActor, name: string, save: () => Promise<T>, ownId?: string): Promise<T> => {
    const taken = await Repo.findByName(actor.userId, name);
    if (taken && taken.id !== ownId) return musicError(actor, "folderExists", "CONFLICT");
    try {
        return await save();
    } catch (error) {
        // The same name was saved meanwhile.
        if (isUniqueViolation(error)) return musicError(actor, "folderExists", "CONFLICT");
        throw error;
    }
};

export class MusicFoldersServices {
    static async list(actor: MusicActor): Promise<SongFolderDto[]> {
        return (await Repo.findAll(actor.userId)).map(toDto);
    }

    static async create(actor: MusicActor, { name }: ZodValidationCreateSongFolder): Promise<SongFolderDto> {
        return toDto(await saveName(actor, name, () => Repo.create(actor.userId, name)));
    }

    static async update(actor: MusicActor, { id, name }: ZodValidationUpdateSongFolder): Promise<SongFolderDto> {
        const folder = await Repo.findById(actor.userId, id);
        if (!folder) return musicError(actor, "folderNotFound", "NOT_FOUND");
        const { count } = await saveName(actor, name, () => Repo.rename(actor.userId, id, name), id);
        if (count === 0) return musicError(actor, "folderNotFound", "NOT_FOUND");
        return toDto({ ...folder, name });
    }

    /** Deletes the folder only: its songs stay, in no folder. */
    static async remove(actor: MusicActor, id: string): Promise<{ id: string }> {
        const { count } = await Repo.delete(actor.userId, id);
        if (count === 0) return musicError(actor, "folderNotFound", "NOT_FOUND");
        return { id };
    }
}
