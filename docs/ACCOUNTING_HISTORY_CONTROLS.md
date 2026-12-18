# StockPro accounting history controls

This document records the accounting rules that must be preserved when implementing or reviewing meal revenue and site-cost changes. It is a design/acceptance checklist, not a claim that every rule is already implemented.

## Daily meal revenue

- A daily meal record stores the site, service date, quantities, and the applicable breakfast, lunch, and dinner prices used when that record is created.
- Revenue is calculated from the record's own quantities and saved prices: breakfast quantity × breakfast price + lunch quantity × lunch price + dinner quantity × dinner price.
- Editing quantities on an existing record must not silently replace its saved prices.
- Reassigning a record to another site must be an explicit operation and must not silently rewrite its historical financial meaning.
- A missing historical price is **unknown**, not zero and not automatically equal to today's contract price.
- If a current contract price is used as an estimate for a legacy record, store an explicit source/status marker and show the estimate separately from confirmed historical revenue in screens and exports. Never label it confirmed without dated contract evidence.

## Ingredient and site cost

- A stock issue records the warehouse, site (where applicable), item, quantity, transaction date, and unit cost used for valuation.
- The actual cost of a site issue is quantity × the saved unit cost on that movement.
- Later changes to an item's current master cost must not rewrite the cost of an existing movement.
- Recipe-based expected consumption is a separate analytical measure. If recipe versions are not snapshotted per meal day, reports must identify that expected cost may use the current recipe and must not present it as immutable historical actual cost.
- Receipts, issues, transfers, meal consumption, and corrections must remain traceable to their source transaction. Editing/deleting a linked movement must not double-adjust balances.

## Reporting and reconciliation

- Show confirmed revenue, estimated revenue, and revenue with unknown price separately.
- Show actual issue cost separately from recipe-based expected cost and variance.
- Site result must disclose the components included: meal revenue, actual ingredient issues, and separately recorded site expenses.
- Exported reports must use the same calculation rules and labels as the app.
- Regression tests must cover contract price changes after a meal day, quantity-only edits, partially missing legacy prices, saved movement costs after master-cost changes, and recipe changes after meal records.

## Release gate

Do not merge or deploy an accounting change until its regression tests pass and its report/export behavior is checked. Do not alter production data or apply database migrations as part of a code-only accounting fix.
