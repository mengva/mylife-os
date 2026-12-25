import { monthRange, sumAmounts, toNumberAmount, type FinanceActor } from "../finance.utils";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceDebtsServices } from "../debts/debts.services";
import { FinanceSavingsServices } from "../savings/savings.services";
import { FinanceTransactionsRepository } from "../transactions/transactions.repository";
import { toTransactionDto } from "../transactions/transactions.services";
import { FinanceOverviewRepository as Repo } from "./overview.repository";
import type { FinanceOverviewDto } from "./overview.type";

const RECENT_TRANSACTIONS = 6;

export class FinanceOverviewServices {
    /** Everything the finance overview page needs, for the current calendar month (UTC). */
    static async summary(actor: FinanceActor): Promise<FinanceOverviewDto> {
        const now = new Date();
        const month = now.getUTCMonth() + 1;
        const year = now.getUTCFullYear();
        const { start, end } = monthRange(year, month);

        const [accounts, byType, byBucket, budget, recent, debts, savings] = await Promise.all([
            FinanceAccountsServices.list(actor, { includeInactive: false }),
            Repo.sumByType(actor.userId, start, end),
            Repo.sumExpenseByBucket(actor.userId, start, end),
            Repo.findBudget(actor.userId, month, year),
            FinanceTransactionsRepository.findRecent(actor.userId, RECENT_TRANSACTIONS),
            FinanceDebtsServices.list(actor, { status: "ACTIVE" }),
            FinanceSavingsServices.list(actor, { includeCompleted: true }),
        ]);

        const income = toNumberAmount(byType.find((r) => r.type === "INCOME")?._sum.amount);
        const expense = toNumberAmount(byType.find((r) => r.type === "EXPENSE")?._sum.amount);

        return {
            totalBalance: accounts.totalBalance,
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
            savings: { saved: savings.totals.saved, target: savings.totals.target },
        };
    }
}
