# StockPro accounting history controls

This document records the accounting rules that must be preserved when implementing or reviewing meal revenue and site-cost changes. It is a design/acceptance checklist, not a claim that every rule is already implemented.

## Daily meal revenue

- A daily meal record stores the site, service date, quantities, and the applicable breakfast, lunch, and dinner prices used when that record is created.
- Revenue is calculated from the record's own quantities and saved prices: breakfast quantity × breakfast price + lunch quantity × lunch price + dinner quantity × dinner price.
- Editing quantities on an existing record must not silently replace its saved prices.
- Reassigning a record to another site must be an explicit operation and must not silently rewrite its historical financial meaning.
- A missing historical price is **unknown**, not zero and not automatically equal to today's contract price.
- If a current contract price is used as an estimate for a legacy record, store an explicit source/status marker and show the estimate separately from confirmed historical revenue in screens and exports. Never label it confirmed without dated contract evidence.

### Minimum regression examples

Use deterministic fixtures in the domain tests; do not use production records.

| Case | Input | Expected result |
|---|---|---|
| New daily record | Breakfast 10 × 20; lunch 8 × 35; dinner 5 × 40 | Confirmed revenue = 680 |
| Contract changes later | Saved breakfast price 20; current contract breakfast price becomes 25 | Existing record still uses 20 |
| Quantity-only edit | Breakfast quantity changes from 10 to 12; saved price remains 20 | Breakfast revenue becomes 240; saved price remains 20 |
| Missing legacy price | Breakfast quantity 10; no dated price snapshot | Revenue is marked unknown/estimated, never silently confirmed |
| Partial legacy snapshot | Breakfast price exists; lunch price missing | Preserve breakfast price; mark only the missing component unknown/estimated |

## Ingredient and site cost

- A stock issue records the warehouse, site (where applicable), item, quantity, transaction date, and unit cost used for valuation.
- The actual cost of a site issue is quantity × the saved unit cost on that movement.
- Later changes to an item's current master cost must not rewrite the cost of an existing movement.
- Recipe-based expected consumption is a separate analytical measure. If recipe versions are not snapshotted per meal day, reports must identify that expected cost may use the current recipe and must not present it as immutable historical actual cost.
- Receipts, issues, transfers, meal consumption, and corrections must remain traceable to their source transaction. Editing/deleting a linked movement must not double-adjust balances.

### Minimum regression examples

| Case | Input | Expected result |
|---|---|---|
| Historical issue cost | Issue 4 units at saved unit cost 12; current item cost later becomes 15 | Actual issue cost remains 48 |
| Multiple issues | 2 units at 10 and 3 units at 14 | Actual issue cost = 62 |
| Legacy movement | No saved unit cost | Apply only the documented compatibility fallback and disclose it |
| Recipe revision | Recipe changes after a meal day | Historical actual issue cost stays unchanged; expected recipe cost is labeled with its recipe basis |

## Reporting and reconciliation

- Show confirmed revenue, estimated revenue, and revenue with unknown price separately.
- Show actual issue cost separately from recipe-based expected cost and variance.
- Site result must disclose the components included: meal revenue, actual ingredient issues, and separately recorded site expenses.
- Exported reports must use the same calculation rules and labels as the app.
- Regression tests must cover contract price changes after a meal day, quantity-only edits, partially missing legacy prices, saved movement costs after master-cost changes, and recipe changes after meal records.
- Reconcile each report total to its underlying daily meal records and stock movements; a report must not silently omit unknown/estimated values.

## Release gate

Do not merge or deploy an accounting change until its regression tests pass and its report/export behavior is checked. Do not alter production data or apply database migrations as part of a code-only accounting fix.

### Site-result reconciliation example

Use a deterministic, non-production fixture to verify the site result components:

| Component | Amount (EGP) |
|---|---:|
| Confirmed meal revenue | 680 |
| Actual ingredient issue cost | 62 |
| Separately recorded site expenses | 50 |
| **Site result before any other explicitly modeled items** | **568** |

Expected result = confirmed meal revenue − actual ingredient issue cost − separately recorded site expenses. Keep estimated/unknown revenue outside confirmed revenue, and do not substitute recipe-based expected cost for actual issue cost in this reconciliation. If the application includes additional result components, disclose and reconcile them separately rather than silently changing this formula.
