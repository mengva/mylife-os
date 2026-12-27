import type { ZodValidationFinanceOverview } from "@workspace/shared/schema/finance";
import { monthRange, sumAmounts, toNumberAmount, userToday, type FinanceActor } from "../finance.utils";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceBudgetsRepository } from "../budgets/budgets.repository";
import { FinanceDebtsServices } from "../debts/debts.services";
import { FinanceSavingsServices } from "../savings/savings.services";
import { FinanceTransactionsRepository } from "../transactions/transactions.repository";
import { toTransactionDto } from "../transactions/transactions.services";
import { FinanceOverviewRepository as Repo } from "./overview.repository";
import type { FinanceOverviewDto } from "./overview.type";

const RECENT_TRANSACTIONS = 6;

export class FinanceOverviewServices {
    /** Everything the finance overview page needs, for the user's current calendar month. */
    static async summary(actor: FinanceActor, input: ZodValidationFinanceOverview): Promise<FinanceOverviewDto> {
        const today = userToday(input.timezoneOffset);
        const month = today.getUTCMonth() + 1;
        const year = today.getUTCFullYear();
        const { start, end } = monthRange(year, month);

        const choice = await FinanceAccountsServices.chooseCurrency(actor.userId, input.currencyCode);
        const { currencyCode } = choice;

        const [accounts, byType, byBucket, budget, recent, debts, savings] = await Promise.all([
            FinanceAccountsServices.list(actor, { includeInactive: false }),
            FinanceBudgetsRepository.sumByType(actor.userId, currencyCode, start, end),
            FinanceBudgetsRepository.sumExpenseByBucket(actor.userId, currencyCode, start, end),
            Repo.findBudget(actor.userId, { month, year, currencyCode }),
            FinanceTransactionsRepository.findRecent(actor.userId, RECENT_TRANSACTIONS),
            FinanceDebtsServices.list(actor, { status: "ACTIVE", timezoneOffset: input.timezoneOffset }),
            FinanceSavingsServices.list(actor, { includeCompleted: true }),
        ]);

        const income = toNumberAmount(byType.find((r) => r.type === "INCOME")?._sum.amount);
        const expense = toNumberAmount(byType.find((r) => r.type === "EXPENSE")?._sum.amount);

        return {
            ...choice,
            balances: accounts.totals,
            activeAccounts: accounts.accounts.length,
            month: {
                month,
                year,
                income,
                expense,
                net: sumAmounts([income, -expense]),
                byBucket: byBucket.map((r) => ({ bucket: r.bucket, amount: toNumberAmount(r._sum.amount) })),
                plannedIncome: budget ? toNumberAmount(budget.plannedIncomeAmount) : null,
            },
            recentTransactions: recent.map(toTransactionDto),
            debts: debts.totals,
            savings: savings.totals,
        };
    }
}
