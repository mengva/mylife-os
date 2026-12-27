import {
    BUDGET_BUCKETS,
    DEFAULT_CURRENCY_CODE,
    type ZodValidationDeleteCategoryBudget,
    type ZodValidationGetBudget,
    type ZodValidationSetCategoryBudget,
    type ZodValidationUpsertBudget,
} from "@workspace/shared/schema/finance";
import {
    financeError,
    monthRange,
    requireCurrencyAmounts,
    roundToCurrency,
    toCategoryColorToken,
    toDecimalAmount,
    toNumberAmount,
    type FinanceActor,
} from "../finance.utils";
import { FinanceCategoriesServices } from "../categories/categories.services";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceBudgetsRepository as Repo, type BudgetPeriodKey } from "./budgets.repository";
import type { BudgetBucketActualDto, BudgetMonthDto } from "./budgets.type";

const toPeriod = ({ month, year, currencyCode }: ZodValidationGetBudget): BudgetPeriodKey => ({
    month,
    year,
    currencyCode: currencyCode ?? DEFAULT_CURRENCY_CODE,
});

export class FinanceBudgetsServices {
    static async get(actor: FinanceActor, input: ZodValidationGetBudget): Promise<BudgetMonthDto> {
        const period = toPeriod(input);
        const { currencyCode } = period;
        const { start, end } = monthRange(input.year, input.month);
        const [budget, byType, byBucket, byCategory] = await Promise.all([
            Repo.findByPeriod(actor.userId, period),
            Repo.sumByType(actor.userId, currencyCode, start, end),
            Repo.sumExpenseByBucket(actor.userId, currencyCode, start, end),
            Repo.sumExpenseByCategory(actor.userId, currencyCode, start, end),
        ]);

        const income = toNumberAmount(byType.find((r) => r.type === "INCOME")?._sum.amount);
        const expense = toNumberAmount(byType.find((r) => r.type === "EXPENSE")?._sum.amount);
        const plannedIncome = toNumberAmount(budget?.plannedIncomeAmount);
        const ratios = {
            NEEDS: budget?.needsRatio ?? 0,
            WANTS: budget?.wantsRatio ?? 0,
            SAVINGS: budget?.savingsRatio ?? 0,
        };

        const buckets: BudgetBucketActualDto[] = BUDGET_BUCKETS.map((bucket) => ({
            bucket,
            planned: roundToCurrency((plannedIncome * ratios[bucket]) / 100, currencyCode),
            spent: toNumberAmount(byBucket.find((r) => r.bucket === bucket)?._sum.amount),
        }));
        const unassigned = toNumberAmount(byBucket.find((r) => r.bucket === null)?._sum.amount);
        if (unassigned > 0) buckets.push({ bucket: "UNASSIGNED", planned: 0, spent: unassigned });

        const spentByCategory = new Map(byCategory.map((r) => [r.categoryId, toNumberAmount(r._sum.amount)]));

        return {
            ...period,
            budget: budget
                ? {
                    id: budget.id,
                    plannedIncomeAmount: plannedIncome,
                    needsRatio: budget.needsRatio,
                    wantsRatio: budget.wantsRatio,
                    savingsRatio: budget.savingsRatio,
                }
                : null,
            actual: { income, expense },
            buckets,
            categories: (budget?.categoryBudgets ?? []).map((cb) => ({
                id: cb.id,
                categoryId: cb.categoryId,
                categoryName: cb.category.name,
                categoryIcon: cb.category.icon,
                categoryColor: toCategoryColorToken(cb.category.color),
                bucket: cb.category.bucket,
                plannedAmount: toNumberAmount(cb.plannedAmount),
                spent: spentByCategory.get(cb.categoryId) ?? 0,
            })),
        };
    }

    static async upsert(actor: FinanceActor, input: ZodValidationUpsertBudget): Promise<{ id: string }> {
        // The shared schema already checks that the ratios add up to 100.
        const period = toPeriod(input);
        requireCurrencyAmounts(actor, period.currencyCode, [input.plannedIncomeAmount]);
        return Repo.upsert(actor.userId, period, {
            plannedIncomeAmount: toDecimalAmount(input.plannedIncomeAmount),
            needsRatio: input.needsRatio,
            wantsRatio: input.wantsRatio,
            savingsRatio: input.savingsRatio,
        });
    }

    static async setCategoryBudget(actor: FinanceActor, input: ZodValidationSetCategoryBudget): Promise<{ id: string }> {
        const budget = await Repo.findById(actor.userId, input.monthlyBudgetId);
        if (!budget) return financeError(actor, "budgetNotFound", "NOT_FOUND");
        requireCurrencyAmounts(actor, budget.currencyCode, [input.plannedAmount]);
        const category = await FinanceCategoriesServices.requireCategory(actor, input.categoryId);
        if (category.type !== "EXPENSE") return financeError(actor, "categoryMustBeExpense", "BAD_REQUEST");
        return Repo.upsertCategoryBudget(budget.id, category.id, toDecimalAmount(input.plannedAmount));
    }

    /** Moves the budget line to the trash; `trashItemId` lets the client offer "Undo". */
    static async deleteCategoryBudget(
        actor: FinanceActor,
        input: ZodValidationDeleteCategoryBudget
    ): Promise<{ id: string; trashItemId: string }> {
        const row = await Repo.findCategoryBudget(actor.userId, input.categoryBudgetId);
        if (!row) return financeError(actor, "categoryBudgetNotFound", "NOT_FOUND");
        const trashItemId = await TrashServices.trash(actor.userId, "categoryBudget", row.id);
        if (!trashItemId) return financeError(actor, "categoryBudgetNotFound", "NOT_FOUND");
        return { id: row.id, trashItemId };
    }
}
