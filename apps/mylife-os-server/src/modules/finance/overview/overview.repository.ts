import { prisma } from "@/server/config/config.db";
import type { BudgetPeriodKey } from "../budgets/budgets.repository";

// Totals by type and by bucket come from FinanceBudgetsRepository.

export class FinanceOverviewRepository {
    static findBudget(userId: string, { month, year, currencyCode }: BudgetPeriodKey) {
        return prisma.monthlyBudget.findUnique({
            where: { userId_month_year_currencyCode: { userId, month, year, currencyCode } },
            select: { plannedIncomeAmount: true },
        });
    }
}
