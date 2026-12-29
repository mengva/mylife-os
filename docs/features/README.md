# Feature specifications

**Status:** 3 features are written down. Compared with the code on 2026-12-29.
**Read** the file of a feature completely before you change it.

| Feature | File | Why it has one |
|---|---|---|
| Sign-in and sessions | [sign-in-and-sessions.md](sign-in-and-sessions.md) | A mistake lets someone in, or signs everyone out |
| Accounts and transactions | [accounts-and-transactions.md](accounts-and-transactions.md) | A mistake shows wrong money |
| Trash and files | [trash-and-files.md](trash-and-files.md) | A mistake loses data for good |

For every other feature, the code and its tests are the only source. Do not guess rules: read them there.

## What a specification is

It says what the feature must do today, and where that is proven. Every rule names its code and its test:

| Word in the "Test" column | Meaning |
|---|---|
| "the name of a test" | This test fails when the rule is broken |
| **Not tested** | Read in the code only. Write the test before you change the rule |

It is not a wish list. A rule that is not in the code does not belong in it.

## Keeping it true

1. You change a rule: change the code, the test and the row in the same task.
2. The code and the file disagree: do not guess. Find out which one is wrong and report it (`AGENTS.md`, section 2).
3. You add the missing test: write its name in the row.

## Adding a feature

Only with approval, and only when a mistake there is expensive **and** the rules are hard to see in the code.
Use these sections, and leave out one that has nothing to say:

1. Purpose, and where the code is
2. Who may do what
3. Flow and states
4. Rules, each with its code and test
5. Validation and errors
6. Data and other modules
7. Not tested, known problems and open questions
