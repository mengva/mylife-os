# Accounts and transactions

**Status:** Compared with the code and tests on 2026-12-29. Words are explained in [README.md](README.md).
**Risk:** Medium for one feature. High for amounts, currencies or tables.

Accounts hold money. Transactions put money in or take it out. Transfers move it between two accounts.
Debts, savings, budgets and recurring items have their own features; here is only what they do to an account.

---

## 1. Where the code is

| Part | Place |
|---|---|
| Accounts and transfers | `apps/mylife-os-server/src/modules/finance/accounts/` |
| Transactions | `apps/mylife-os-server/src/modules/finance/transactions/` |
| Receipts | `apps/mylife-os-server/src/modules/finance/attachments/` |
| Amounts, currencies, dates | `apps/mylife-os-server/src/modules/finance/finance.utils.ts` |
| Pages `/finance/accounts` and `/finance/transactions` | `apps/mylife-os-web/features/finance/accounts/`, `.../transactions/` |
| Fields | `packages/shared/schema/finance/accounts/`, `.../transactions/` |

---

## 2. Who may do what

A signed-in user, with their own data only. Data of someone else answers `NOT_FOUND`. An admin sees nothing of it.

| Procedures (`app.finance`) | |
|---|---|
| `accounts` | `list`, `create`, `update`, `delete`, `listTransfers`, `createTransfer`, `deleteTransfer` |
| `transactions` | `list`, `create`, `update`, `delete`, `attachments.list`, `attachments.add`, `attachments.remove` |

A transfer cannot be changed, only deleted and made again.

---

## 3. How a balance is made

```text
balance = opening balance + income - expenses + transfers in - transfers out
```

It is counted from the entries every time and stored nowhere. A payment of a debt or into a savings goal changes the
balance only through the transaction it makes.

### States of an account

| State | May |
|---|---|
| Active | Get new entries |
| Archived | Keep its entries and show them. No new entries, and it is not in the totals |
| In the trash | Come back for 30 days. Only an account **without** entries gets there |

---

## 4. Rules

Test files are in the folder of the feature on the server.

### Accounts (`accounts.services.test.ts`)

| # | Rule | Test |
|---|---|---|
| 1 | The balance follows the sum in section 3 | "adds income, subtracts expenses, and moves transfers between accounts" |
| 2 | Totals count active accounts only, each currency on its own | "lists each balance as opening + movement, and totals active accounts only", "totals each currency on its own, kip first, without floating-point noise" |
| 3 | The first account becomes the default one | "makes the first account the default one" |
| 4 | When the default account is archived or deleted, the oldest active one takes over | "archiving the default account hands the default to the oldest active account", "moves an unused account to the trash and passes the default on" |
| 5 | An account with entries keeps its currency | "changes the currency only while the account has no entries" |
| 6 | An account with transactions, transfers or debt payments cannot be deleted | "refuses to delete an account that has transactions, transfers or debt payments" |
| 7 | A bank or e-wallet needs its name. Cash has none, and no account number | "accounts: bank or e-wallet", "shared account schema: bank or e-wallet" |
| 8 | New accounts are in kip, baht or dollar. An older currency stays usable | "offers kip, baht and dollar only for a new account", "keeps an older currency that is no longer offered, but nothing changes to one" |

### Transfers (`accounts.services.test.ts`; browser: `transfers.spec.ts`)

| # | Rule | Test |
|---|---|---|
| 9 | Both accounts belong to the user and are active | "needs both accounts to be the caller's and active" |
| 10 | Two currencies: the user enters both amounts, and an empty one says why it is needed. The server knows no exchange rate | "refuses a transfer between two currencies without the amount received, in the caller's language"; browser: "between two currencies both amounts are asked for, and each account gets its own" |
| 11 | One currency: one amount. Two different ones are refused | "keeps one amount between accounts of one currency, and refuses two different ones" |
| 12 | From an account to itself is refused | `finance.router.test.ts`: the invalid input of `createTransfer`. The database refuses it too |

### Transactions (`transactions.services.test.ts`)

| # | Rule | Test |
|---|---|---|
| 13 | New ones need an active account, and an active category of the same type | "rejects an archived account or an archived category", "rejects a category of the other type" |
| 14 | The bucket (needs, wants, savings) comes from the category, never from the client. Income has none | "takes the bucket from the category, never from the client", "stores no bucket on income" |
| 15 | A later change of the category does not change the bucket of older transactions | "keeps the stored bucket when neither the category nor the type changes" |
| 16 | A transaction made by a debt payment or a savings goal cannot be changed or deleted here | "refuses to edit or delete a transaction created by a debt payment", and the same for savings |
| 17 | Moved to an account in another currency: all amounts are entered again | "needs the amount again when it moves to an account in another currency", "needs the shared bill again too" |
| 18 | A shared bill is at least as large as the user's part | "checks the bill total against the merged amount (stored bill, new amount)" |
| 19 | A search counts the whole last day, and adds the totals of everything found, not only of the page | "filters by the session user and includes the whole 'to' day", "counts and adds up everything that was found, not only the page" |
| 20 | An old transaction in an archived account can still be changed | "still changes an old transaction in an archived account, but moves none there" |

### Receipts (`attachments.services.test.ts`)

| # | Rule | Test |
|---|---|---|
| 21 | At most 5 for a transaction, also when many arrive at once | "keeps the limit when many arrive at the same time" |
| 22 | Also allowed for transactions made by debts and savings | "read and lock only a transaction of the user, of every kind (also debt payments and savings)" |
| 23 | Only the owner can open one | `media.router.test.ts`; browser: `receipts.spec.ts`: "only the owner can open the link of a receipt" |

---

## 5. Validation and errors

| Field | Rule |
|---|---|
| Amount | More than 0, at most 10,000,000,000,000. Two decimals for baht and dollar, none for kip. An empty field says that it is needed (`toOptionalAmount`) |
| Opening balance | The same, but may be 0 or negative |
| Date | Today or earlier |
| Note | At most 500 characters |
| Account number | 5 to 30 digits. Saved as text, so zeros at the start stay |
| List | 20 on a page unless asked, at most 100 |

- The database refuses amounts of 0 or less, a bill below its part, and a transfer to the same account.
- Use `sumAmounts` and the methods of `Decimal`. With `<` or `+`, two `Decimal` values are compared as text.
- A date is saved as noon UTC, so it stays the same day in Laos (`finance.utils.test.ts`: "finance dates").

---

## 6. Data and other modules

| Direction | What |
|---|---|
| Uses | Trash (every delete), preferences (default currency), files (receipts) |
| Used by | Debts, savings, recurring items, overview; dashboard and reports read balances and transactions directly |
| After a save | The web app loads finance, dashboard and reports again (`use-refresh.ts`) |

Tables: `FinanceAccount`, `Transaction`, `Transfer`, `TransactionAttachment`, `Category`. What the database does on delete:
`docs/architecture/DEPENDENCY-MAP.md`, section 3.

Browser tests: `transactions.spec.ts`, `transfers.spec.ts`, `receipts.spec.ts`, `debts-savings.spec.ts`.

---

## 7. Not tested, problems and open questions

| What | Kind |
|---|---|
| Nothing in the database stops two default accounts. Two requests at the same moment could make two (**Inferred**, never seen) | Known Issue, small |
| The column `exchangeRate` of a transfer is never filled. Only the trash copies it | Open question: is it still needed? |
