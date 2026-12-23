import { prisma } from "@/server/config/config.db";
import {
    type ZodValidationCreateCategory,
    type ZodValidationDeleteCategory,
    type ZodValidationListCategories,
    type ZodValidationUpdateCategory,
} from "@/server/packages/schema/finance";
import { emptyToNull, financeError, type FinanceActor, toCategoryColorToken } from "../finance.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceCategoriesRepository as Repo, type CategoryRow } from "./categories.repository";
import type { FinanceCategoryDto } from "./categories.type";

const toCategoryDto = (row: CategoryRow): FinanceCategoryDto => ({
    id: row.id,
    name: row.name,
    type: row.type,
    bucket: row.bucket,
    icon: row.icon,
    color: toCategoryColorToken(row.color),
    isActive: row.isActive,
    transactionCount: row._count.transactions,
    createdAt: row.createdAt.toISOString(),
});

export class FinanceCategoriesServices {
    static async list(actor: FinanceActor, input: ZodValidationListCategories): Promise<FinanceCategoryDto[]> {
        const rows = await Repo.findMany(actor.userId, {
            ...(input.type ? { type: input.type } : {}),
            ...(input.includeInactive ? {} : { isActive: true }),
        });
        return rows.map(toCategoryDto);
    }

    /** Loads a category of the caller or throws NOT_FOUND. */
    static async requireCategory(actor: FinanceActor, categoryId: string, options: { active?: boolean } = {}) {
        const category = await Repo.findById(actor.userId, categoryId);
        if (!category) return financeError(actor, "categoryNotFound", "NOT_FOUND");
        if (options.active && !category.isActive) return financeError(actor, "categoryInactive", "BAD_REQUEST");
        return category;
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateCategory): Promise<FinanceCategoryDto> {
        if (await Repo.findByNameAndType(actor.userId, input.name, input.type)) {
            return financeError(actor, "categoryNameTaken", "CONFLICT");
        }
        const row = await Repo.create({
            userId: actor.userId,
            name: input.name,
            type: input.type,
            // Only expense categories carry a bucket (also checked by the shared schema).
            bucket: input.type === "EXPENSE" ? (input.bucket ?? null) : null,
            icon: emptyToNull(input.icon) ?? null,
            color: input.color ?? null,
        });
        return toCategoryDto(row);
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateCategory): Promise<FinanceCategoryDto> {
        const current = await this.requireCategory(actor, input.categoryId);
        const type = input.type ?? current.type;
        const name = input.name ?? current.name;

        if (type !== current.type && current._count.transactions > 0) {
            return financeError(actor, "categoryHasTransactions", "CONFLICT");
        }
        if ((name !== current.name || type !== current.type) && (await Repo.findByNameAndType(actor.userId, name, type, current.id))) {
            return financeError(actor, "categoryNameTaken", "CONFLICT");
        }

        const bucket = type === "INCOME" ? null : input.bucket === undefined ? current.bucket : input.bucket;

        const row = await prisma.$transaction(async (tx) => {
            // Budgets only exist for expense categories.
            if (type === "INCOME" && current.type === "EXPENSE") await Repo.deleteCategoryBudgets(current.id, tx);
            return Repo.update(
                current.id,
                {
                    name: input.name,
                    type: input.type,
                    bucket,
                    icon: emptyToNull(input.icon),
                    color: input.color === undefined ? undefined : input.color,
                    isActive: input.isActive,
                },
                tx
            );
        });
        return toCategoryDto(row);
    }

    /**
     * Moves the category to the trash: transactions keep their data (categoryId becomes null) and its
     * budget lines go with it, as before. Restoring links them back. `trashItemId` lets the client offer "Undo".
     */
    static async remove(actor: FinanceActor, input: ZodValidationDeleteCategory): Promise<{ id: string; trashItemId: string }> {
        const current = await this.requireCategory(actor, input.categoryId);
        const trashItemId = await TrashServices.trash(actor.userId, "category", current.id);
        if (!trashItemId) return financeError(actor, "categoryNotFound", "NOT_FOUND");
        return { id: current.id, trashItemId };
    }
}
