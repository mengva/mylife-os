// Everything is imported after the env is set, so mark the file as a module for top-level await.
export {};

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { describeProcedures },
    { getFinanceMessage },
    { FinanceAccountsServices: Accounts },
    { FinanceAttachmentsServices: Attachments },
    { FinanceBudgetsServices: Budgets },
    { FinanceCategoriesServices: Categories },
    { FinanceContactsServices: Contacts },
    { FinanceDebtsServices: Debts },
    { FinanceOverviewServices: Overview },
    { FinanceRecurringServices: Recurring },
    { FinanceSavingsServices: Savings },
    { FinanceTransactionsServices: Transactions },
] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/finance/locale.finance"),
    import("./accounts/accounts.services"),
    import("./attachments/attachments.services"),
    import("./budgets/budgets.services"),
    import("./categories/categories.services"),
    import("./contacts/contacts.services"),
    import("./debts/debts.services"),
    import("./overview/overview.services"),
    import("./recurring/recurring.services"),
    import("./savings/savings.services"),
    import("./transactions/transactions.services"),
]);

const ACCOUNT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const ACCOUNT_2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const CATEGORY = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"; // any other record
const PAST = "2024-06-15";

describeProcedures(
    "finance router",
    [
        // ----- accounts
        { path: "finance.accounts.list", service: Accounts, method: "list", input: { includeInactive: true }, invalid: { includeInactive: "yes" } },
        {
            path: "finance.accounts.create", service: Accounts, method: "create", message: "accountCreated",
            input: { name: "Cash", type: "CASH", currencyCode: "LAK", openingBalance: 1000 }, invalid: { name: "", type: "CASH", openingBalance: 0 },
        },
        {
            path: "finance.accounts.update", service: Accounts, method: "update", message: "accountUpdated",
            input: { accountId: ACCOUNT, name: "Wallet" }, invalid: { accountId: ACCOUNT, userId: ID }, // strict: no extra keys
        },
        { path: "finance.accounts.delete", service: Accounts, method: "remove", message: "accountDeleted", input: { accountId: ACCOUNT }, invalid: { accountId: "not-a-uuid" } },
        { path: "finance.accounts.listTransfers", service: Accounts, method: "listTransfers", input: { page: 1, limit: 20 }, invalid: { page: 0, limit: 20 } },
        {
            path: "finance.accounts.createTransfer", service: Accounts, method: "createTransfer", message: "transferCreated",
            input: { fromAccountId: ACCOUNT, toAccountId: ACCOUNT_2, amount: 100.5, toAmount: 2_150_000, transferredAt: PAST },
            invalid: { fromAccountId: ACCOUNT, toAccountId: ACCOUNT, amount: 500, transferredAt: PAST }, // same account
        },
        { path: "finance.accounts.deleteTransfer", service: Accounts, method: "removeTransfer", message: "transferDeleted", input: { transferId: ID }, invalid: { transferId: "1" } },

        // ----- budgets
        { path: "finance.budgets.get", service: Budgets, method: "get", input: { month: 12, year: 2026, currencyCode: "THB" }, invalid: { month: 12, year: 2026, currencyCode: "EUR" } },
        {
            path: "finance.budgets.upsert", service: Budgets, method: "upsert", message: "budgetSaved",
            input: { month: 12, year: 2026, currencyCode: "USD", plannedIncomeAmount: 1000.5, needsRatio: 50, wantsRatio: 30, savingsRatio: 20 },
            invalid: { month: 12, year: 2026, plannedIncomeAmount: 1_000_000, needsRatio: 50, wantsRatio: 30, savingsRatio: 30 }, // 110%
        },
        {
            path: "finance.budgets.setCategoryBudget", service: Budgets, method: "setCategoryBudget", message: "categoryBudgetSaved",
            input: { monthlyBudgetId: ID, categoryId: CATEGORY, plannedAmount: 1000 }, invalid: { monthlyBudgetId: ID, categoryId: CATEGORY },
        },
        {
            path: "finance.budgets.deleteCategoryBudget", service: Budgets, method: "deleteCategoryBudget", message: "categoryBudgetDeleted",
            input: { categoryBudgetId: ID }, invalid: {},
        },

        // ----- categories
        { path: "finance.categories.list", service: Categories, method: "list", input: { type: "EXPENSE" }, invalid: { type: "GIFT" } },
        {
            path: "finance.categories.create", service: Categories, method: "create", message: "categoryCreated",
            input: { name: "Food", type: "EXPENSE", bucket: "NEEDS" }, invalid: { name: "Salary", type: "INCOME", bucket: "NEEDS" }, // bucket on income
        },
        {
            path: "finance.categories.update", service: Categories, method: "update", message: "categoryUpdated",
            input: { categoryId: CATEGORY, name: "Groceries" }, invalid: { categoryId: CATEGORY, userId: ID },
        },
        { path: "finance.categories.delete", service: Categories, method: "remove", message: "categoryDeleted", input: { categoryId: CATEGORY }, invalid: { categoryId: "" } },

        // ----- contacts
        {
            path: "finance.contacts.list", service: Contacts, method: "list",
            input: { search: "noy", includeInactive: true, page: 1, limit: 20 }, invalid: { page: 1, limit: 500 }, // over the page size
        },
        { path: "finance.contacts.get", service: Contacts, method: "get", input: { contactId: ID }, invalid: { contactId: "x" } },
        {
            path: "finance.contacts.create", service: Contacts, method: "create", message: "contactCreated",
            input: { name: "Noy", phone: "+8562012345678", email: "noy@example.com" }, invalid: { name: "Noy", phone: "12345" },
        },
        {
            path: "finance.contacts.update", service: Contacts, method: "update", message: "contactUpdated",
            input: { contactId: ID, isActive: false }, invalid: { contactId: ID, userId: ID }, // strict: no extra keys
        },
        { path: "finance.contacts.delete", service: Contacts, method: "remove", message: "contactDeleted", input: { contactId: ID }, invalid: {} },
        {
            path: "finance.contacts.setAvatar", service: Contacts, method: "setAvatar", message: "contactPhotoUpdated",
            input: { contactId: ID, assetId: ACCOUNT }, invalid: { contactId: ID, assetId: "not-a-uuid" },
        },

        // ----- debts
        { path: "finance.debts.list", service: Debts, method: "list", input: { status: "ACTIVE", contactId: ID, timezoneOffset: -420 }, invalid: { contactId: "noy" } },
        { path: "finance.debts.get", service: Debts, method: "get", input: { debtId: ID, timezoneOffset: -420 }, invalid: { debtId: "x" } },
        {
            path: "finance.debts.create", service: Debts, method: "create", message: "debtCreated",
            input: { direction: "MONEY_I_OWE", personName: "Noy", currencyCode: "THB", principalAmount: 1000.5, contactId: ID },
            invalid: { direction: "MONEY_I_OWE", personName: "Noy", principalAmount: 1000, contactId: "noy" },
        },
        { path: "finance.debts.update", service: Debts, method: "update", message: "debtUpdated", input: { debtId: ID, personName: "Noy V.", currencyCode: "USD", contactId: null }, invalid: { debtId: ID, userId: ID } },
        { path: "finance.debts.delete", service: Debts, method: "remove", message: "debtDeleted", input: { debtId: ID }, invalid: {} },
        {
            path: "finance.debts.addPayment", service: Debts, method: "addPayment", message: "paymentAdded",
            input: { debtId: ID, accountId: ACCOUNT, amount: 100.5, accountAmount: 65_000, paidAt: PAST },
            invalid: { debtId: ID, accountId: ACCOUNT, amount: 100, accountAmount: 0, paidAt: PAST },
        },
        { path: "finance.debts.deletePayment", service: Debts, method: "removePayment", message: "paymentDeleted", input: { debtPaymentId: ID }, invalid: {} },

        // ----- overview
        { path: "finance.overview.summary", service: Overview, method: "summary", input: { currencyCode: "USD", timezoneOffset: -420 }, invalid: { currencyCode: "dollars" } },

        // ----- recurring items
        { path: "finance.recurring.list", service: Recurring, method: "list", input: { includeInactive: false }, invalid: { includeInactive: "no" } },
        {
            path: "finance.recurring.create", service: Recurring, method: "create", message: "recurringCreated",
            input: { title: "Rent", type: "EXPENSE", amount: 500.5, currencyCode: "USD", accountId: ACCOUNT, interval: "MONTHLY", startDate: "2024-01-31", timezoneOffset: -420 },
            invalid: { title: "Rent", type: "EXPENSE", amount: 500, interval: "MONTHLY", startDate: "2024-01-31", endDate: "2024-01-01" }, // ends before it starts
        },
        {
            path: "finance.recurring.update", service: Recurring, method: "update", message: "recurringUpdated",
            input: { recurringExpenseId: ID, isActive: false, timezoneOffset: -420 }, invalid: { recurringExpenseId: ID, userId: ID },
        },
        { path: "finance.recurring.delete", service: Recurring, method: "remove", message: "recurringDeleted", input: { recurringExpenseId: ID }, invalid: {} },
        {
            path: "finance.recurring.record", service: Recurring, method: "record", message: "recurringRecorded",
            input: { recurringExpenseId: ID, dueDate: "2024-06-30", accountId: ACCOUNT_2, amount: 100, accountAmount: 5.5, transactionAt: PAST },
            invalid: { recurringExpenseId: ID, transactionAt: PAST }, // which due date?
        },
        {
            path: "finance.recurring.skip", service: Recurring, method: "skip", message: "recurringSkipped",
            input: { recurringExpenseId: ID, dueDate: "2024-06-30" }, invalid: { recurringExpenseId: ID, dueDate: "30/06/2024" },
        },
        {
            path: "finance.recurring.history", service: Recurring, method: "history",
            input: { recurringExpenseId: ID, page: 1, limit: 20 }, invalid: { recurringExpenseId: ID, page: 0 },
        },
        {
            path: "finance.recurring.recordAgain", service: Recurring, method: "recordAgain", message: "recurringRecorded",
            input: { recurringExpenseLogId: ID, transactionAt: PAST }, invalid: { recurringExpenseLogId: ID },
        },

        // ----- savings
        { path: "finance.savings.list", service: Savings, method: "list", input: { includeCompleted: false }, invalid: { includeCompleted: 1 } },
        { path: "finance.savings.get", service: Savings, method: "get", input: { savingsGoalId: ID }, invalid: { savingsGoalId: "x" } },
        {
            path: "finance.savings.create", service: Savings, method: "create", message: "savingsGoalCreated",
            input: { title: "Laptop", currencyCode: "USD", targetAmount: 500.5 }, invalid: { title: "Laptop", targetAmount: -5 },
        },
        { path: "finance.savings.update", service: Savings, method: "update", message: "savingsGoalUpdated", input: { savingsGoalId: ID, title: "New laptop", currencyCode: "THB" }, invalid: { savingsGoalId: ID, userId: ID } },
        { path: "finance.savings.delete", service: Savings, method: "remove", message: "savingsGoalDeleted", input: { savingsGoalId: ID }, invalid: {} },
        {
            path: "finance.savings.addContribution", service: Savings, method: "addContribution", message: "contributionAdded",
            input: { savingsGoalId: ID, amount: 100, accountId: ID, accountAmount: 2_000_000, contributedAt: PAST },
            invalid: { savingsGoalId: ID, amount: 100, accountId: "x", contributedAt: PAST },
        },
        {
            path: "finance.savings.deleteContribution", service: Savings, method: "removeContribution", message: "contributionDeleted",
            input: { savingsContributionId: ID }, invalid: {},
        },

        // ----- transactions
        {
            path: "finance.transactions.list", service: Transactions, method: "list",
            input: { page: 1, limit: 20, from: "2024-06-01", to: "2024-06-30" }, invalid: { page: 1, limit: 20, from: "2024-06-30", to: "2024-06-01" }, // from after to
        },
        {
            path: "finance.transactions.create", service: Transactions, method: "create", message: "transactionCreated",
            input: { accountId: ACCOUNT, categoryId: CATEGORY, type: "EXPENSE", amount: 500, transactionAt: PAST },
            invalid: { accountId: ACCOUNT, type: "EXPENSE", amount: 500, transactionAt: PAST, totalBillAmount: 100 }, // bill below amount
        },
        {
            path: "finance.transactions.update", service: Transactions, method: "update", message: "transactionUpdated",
            input: { transactionId: ID, note: "Lunch" }, invalid: { transactionId: ID, userId: ID },
        },
        { path: "finance.transactions.delete", service: Transactions, method: "remove", message: "transactionDeleted", input: { transactionId: ID }, invalid: {} },

        // ----- receipts of a transaction
        { path: "finance.transactions.attachments.list", service: Attachments, method: "list", input: { transactionId: ID }, invalid: {} },
        {
            path: "finance.transactions.attachments.add", service: Attachments, method: "add", message: "attachmentAdded",
            input: { transactionId: ID, assetId: ACCOUNT }, invalid: { transactionId: ID, assetId: "https://example.com/a.jpg" },
        },
        {
            path: "finance.transactions.attachments.remove", service: Attachments, method: "remove", message: "attachmentDeleted",
            input: { transactionAttachmentId: ID }, invalid: { transactionAttachmentId: "x" },
        },
    ],
    { get: getFinanceMessage as never, logTag: "[finance]" }
);
