import type { BudgetBucket } from "@workspace/shared/schema/finance";
import type { AccountTotalDto, CurrencyChoiceDto } from "../accounts/accounts.type";
import type { DebtTotalDto } from "../debts/debts.type";
import type { SavingsTotalDto } from "../savings/savings.type";
import type { TransactionDto } from "../transactions/transactions.type";

/** Balances, debts and savings have one row per currency; `month` is in `currencyCode` only. */
export interface FinanceOverviewDto extends CurrencyChoiceDto {
    /** Balance of the active accounts. */
    balances: AccountTotalDto[];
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
    debts: DebtTotalDto[];
    savings: SavingsTotalDto[];
}
