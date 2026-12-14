# StockPro Business

Flutter Android app for catering operations across multiple sites, with Arabic RTL interface.

## Product scope

- Site/client contracts and meal-price records.
- Daily breakfast, lunch, dinner, and extra meal counts.
- Ingredient catalog, unit/cost/opening balances, and low-stock thresholds.
- Separate balances by warehouse.
- Receipts, issues, transfer-out/transfer-in, stocktake adjustments, and movement history.
- Recipe-based ingredient consumption when meal counts are recorded.
- Site expenses and reporting.
- Local users, PIN login, permissions, and audit log.
- Excel import and local JSON backup/restore.

## Current release-candidate status

This branch prepares the commercial release candidate. The current app is still **local-only**:
- Data is stored on the device with SharedPreferences.
- No cloud database, multi-device synchronization, online account system, subscription enforcement, or remote backup is active.
- Local PIN/user permissions are convenience controls, not enterprise-grade identity/security.
- Uninstalling or clearing app data can remove records. Export backups regularly and store them securely.

Do not describe cloud synchronization or subscription features as available until implemented, tested, and deployed.

## CI build status (not a production release)

The current `.github/workflows/build-apk.yml` workflow:
- Runs Flutter analysis and a single splash-to-login smoke test.
- Builds one APK using CI debug signing.
- Uploads that APK as a temporary GitHub Actions artifact.

It does **not** currently build an Android App Bundle (AAB), use the persistent release keystore, or prove that the artifact can update an existing installation. A successful CI build is not a production signing or upgrade-compatibility check.

Before distributing an upgrade, build with the exact existing release keystore and verify that its signing certificate matches the installed app. Never rotate or replace the signing key casually; back up the keystore and password securely. Do not publish a CI debug-signed artifact as a customer release.

## Build locally

```bash
flutter pub get
flutter analyze
flutter test
flutter build apk --release
flutter build appbundle --release
```

Local release builds must be configured with the correct persistent release signing key before distribution.

## Proposed pricing (not yet enabled in-app)

Pricing is a market-entry hypothesis for Egypt, to validate with customers:
- Starter: EGP 149/month — one site/warehouse.
- Business: EGP 299/month — small team, up to a few locations.
- Pro: EGP 499/month — multi-site operations.
- Enterprise: custom quotation.

These prices are not active plans or payments. Cloud hosting, support level, storage, user/site limits, and payment method must be finalized before sales.

## Commercial release checklist

See `docs/PLAY_STORE_RELEASE_CHECKLIST.md`, `docs/PRIVACY_POLICY_DRAFT.md`, and `docs/COMMERCIAL_PLAN.md`.
