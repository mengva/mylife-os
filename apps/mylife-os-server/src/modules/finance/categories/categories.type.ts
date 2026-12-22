import type { BudgetBucket, CategoryColorToken, CategoryType } from "@/server/packages/schema/finance";

/** Finance category as returned by the API. `color` is a theme token name, never a hex value. */
export interface FinanceCategoryDto {
    id: string;
    name: string;
    type: CategoryType;
    bucket: BudgetBucket | null;
    icon: string | null;
    color: CategoryColorToken | null;
    isActive: boolean;
    transactionCount: number;
    createdAt: string;
}
