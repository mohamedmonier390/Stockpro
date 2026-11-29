# StockPro Web

The web app in `web/` is deployed from the isolated branch `feature/stockpro-web` using GitHub Pages.

## Data compatibility
Android currently uses the shared `company_data_snapshots` JSON payload as its cloud synchronization contract. The web app reads and writes this same payload through `save_company_snapshot` using the optimistic `expected_revision` check. This is intentionally not writing the normalized relational tables because Android does not sync those tables yet.

Snapshot arrays retain the compact Android keys:
- items: `n,c,u,cost,q,min`
- sites: `n,c,b,l,d`
- warehouses: `n,s,m,main`
- stockBalances: warehouse name -> item name -> quantity
- movements: `i,t,q,n,d,w,ref,cost`
- days: `s,t,b,l,d,e,id`
- expenses: `id,s,c,n,d,a`

## Implemented
- Supabase email/password login and company selector
- Dashboard counts from shared data
- Add/edit/delete item (delete prevented when stock or historical movements exist)
- Add/edit/delete site (delete prevented while referenced)
- Add/edit/delete warehouse (delete prevented while stock/history exists)
- View stock balances
- Atomic shared-snapshot receipt, issue, and transfer; issue checks available quantity; transfer creates paired movements and moves quantity
- Add/edit/delete meal records
- Add/edit/delete expenses
- Direct site-cost estimate from issues in site warehouses plus site expenses; current item cost is used as a fallback estimate
- Realtime revision notification; writes are blocked after a remote revision change until Refresh
- Mobile-responsive layout

## Limitations / test status
- No end-to-end browser test using the owner's login has been completed.
- The web-only syntax/structure GitHub Actions validation is automated.
- English translation, Excel export, recipe-based theoretical consumption, full historical cost valuation, and role/site/warehouse permission UI are not yet implemented.
- This branch does not modify the Android release branch.

## Usage
Open the GitHub Pages URL, sign in with the same cloud account, select the company, and use Refresh before making edits if the page warns that another device updated the shared revision. Changes are saved to the shared snapshot and Android should receive them through its existing company Realtime sync; test this on both devices before using for production transactions.
