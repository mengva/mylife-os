import { DEFAULT_CURRENCY_CODE, isOfferedCurrency } from "@workspace/shared/schema/finance";
import {
    DEFAULT_PREFERENCES,
    PREFERENCE_WEEK_STARTS,
    type PreferenceWeekStartValue,
    type ZodValidationUpdatePreferences,
} from "@workspace/shared/schema/settings";
import { getSettingsMessage } from "@/server/locales/settings/locale.settings";
import { ActivityHistoryRepository } from "../activity-history/activity-history.repository";
import { diffRecords, type SettingsActor } from "../settings.utils";
import { PreferencesRepository as Repo, type PreferencesRow } from "./preferences.repository";
import type { PreferencesDto } from "./preferences.type";

const toPreferencesDto = (row: PreferencesRow | null): PreferencesDto =>
    row
        ? {
            currencyCode: row.currencyCode,
            locale: row.locale,
            timezone: row.timezone,
            dateFormat: row.dateFormat,
            theme: row.theme,
            weekStartsOn: row.weekStartsOn,
            updatedAt: row.updatedAt.toISOString(),
        }
        : { ...DEFAULT_PREFERENCES, updatedAt: null };

const comparable = ({ updatedAt: _updatedAt, ...values }: PreferencesDto) => values;

export class PreferencesServices {
    /** Reading never creates a row: users without one get the schema defaults. */
    static async get(actor: SettingsActor): Promise<PreferencesDto> {
        return toPreferencesDto(await Repo.findByUserId(actor.userId));
    }

    /** The currency totals and charts start with: the saved one, or kip when it is not offered any more. */
    static async defaultCurrency(userId: string): Promise<string> {
        const saved = (await Repo.findByUserId(userId))?.currencyCode;
        return saved && isOfferedCurrency(saved) ? saved : DEFAULT_CURRENCY_CODE;
    }

    /** The day the user's weeks start on (0 = Sunday), or Monday when nothing valid is saved. */
    static async weekStartsOn(userId: string): Promise<PreferenceWeekStartValue> {
        const saved = (await Repo.findByUserId(userId))?.weekStartsOn;
        return PREFERENCE_WEEK_STARTS.find((day) => day === saved) ?? DEFAULT_PREFERENCES.weekStartsOn;
    }

    /** Saves the preferences and the audit entry in one transaction. */
    static async update(actor: SettingsActor, input: ZodValidationUpdatePreferences): Promise<PreferencesDto> {
        return Repo.transaction(async (db) => {
            const before = toPreferencesDto(await Repo.findByUserId(actor.userId, db));
            const row = await Repo.upsert(actor.userId, input, db);
            const after = toPreferencesDto(row);

            const diff = diffRecords(comparable(before), comparable(after));
            if (diff.changedFields.length > 0) {
                await ActivityHistoryRepository.create(
                    {
                        userId: actor.userId,
                        action: before.updatedAt ? "UPDATE" : "CREATE",
                        entity: "preferences",
                        entityId: row.id,
                        ...diff,
                        description: getSettingsMessage(actor.locale, "auditPreferencesUpdated"),
                        ipAddress: actor.ipAddress,
                        userAgent: actor.userAgent,
                    },
                    db
                );
            }
            return after;
        });
    }
}
