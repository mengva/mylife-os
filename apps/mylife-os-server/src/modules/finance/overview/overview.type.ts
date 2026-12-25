import type { BudgetBucket } from "@workspace/shared/schema/finance";
import type { TransactionDto } from "../transactions/transactions.type";

export interface FinanceOverviewDto {
    /** Sum of balances of active accounts. */
    totalBalance: number;
    activeAccounts: number;
    month: {
        month: number;
        year: number;
        income: number;
        expense: number;
        net: number;
        /** Expense per bucket this month (bucket null = not assigned). */
        byBucket: { bucket: BudgetBucket | null; amount: number }[];
        /** Planned income of this month's budget, null when no budget is saved. */
        plannedIncome: number | null;
    };
    recentTransactions: TransactionDto[];
    /** Debts and savings in the default currency only (amounts in other currencies are not added to them). */
    debts: { iOwe: number; owedToMe: number };
    savings: { saved: number; target: number };
}
