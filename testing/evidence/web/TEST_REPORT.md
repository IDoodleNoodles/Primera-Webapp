# Web Test Report

## Summary

The admin portal now performs administrator lifecycle operations through the trusted `manageAdminAccount` callable. The function updates Firebase Authentication and `admins/{uid}` together, writes lifecycle audit entries, and compensates for failures where possible.

| Area | Result | Coverage |
|---|---|---|
| Web build and TypeScript | PASS | `npm run build` |
| Functions build and TypeScript | PASS | `npm run functions:build` |
| ESLint | PASS | `npm run lint` |
| Unit tests | PASS | 2 tests |
| Firestore rules | PASS | 6 tests; browser writes to admin profiles are denied |
| Admin lifecycle | PASS | Create, edit, disable, enable, delete, Auth/Firestore consistency, and self-disable/delete rejection |
| Account search | PASS | Name/email search, no-results, clearing, and rapid query changes |
| Password reset | PASS | Confirmation, cancel, no password exposure, and audit entry |
| Local STD evidence | PASS | 5 cases: login, dashboard, account search, status/reset, and CSV export |
| Optional reset-link completion | SKIPPED | Not run; the external reset-link flow was excluded from emulator verification |

## Verified emulator runs

Firestore rules:

```powershell
npx firebase emulators:exec --only firestore --project demo-primera "npm run test:rules"
```

Result: **6 passed**.

Lifecycle, search, and reset cases:

```powershell
$env:START_PORTAL = 'true'
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npx playwright test tests/web/admin-lifecycle.spec.ts tests/web/IT-WEB-06-account-search.spec.ts tests/web/module15.spec.ts --grep-invert 'use reset link'"
```

Result: **8 passed, 1 skipped**.

Status/reset evidence case:

```powershell
$env:START_PORTAL = 'true'
$env:EVIDENCE_ROOT = '<session evidence directory>'
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npx playwright test tests/web/std-evidence.spec.ts --grep status"
```

Result: **1 passed**. Evidence was written outside the repository to avoid replacing the existing multi-module evidence report.

Local STD evidence cases:

```powershell
$env:START_PORTAL = 'true'
$env:EVIDENCE_ROOT = '<session evidence directory>'
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npx playwright test tests/web/std-evidence.spec.ts --grep-invert performance"
```

Result: **5 passed**.

## Corrected test assumptions

- The previous status case expected patient-account wording and patient status messages, while the current UI manages administrator profiles. Assertions now match the admin behavior.
- The password-reset case used selectors that did not exist in the current dialog and could default to resetting the primary administrator's password. It now targets a separate disposable test administrator and uses the actual dialog controls.
- The previous search evidence expected a hard-coded email, which failed with other test identities. Assertions now use the configured test administrator.
- Evidence seeding now keeps the test admin separate from primary, non-admin, and patient identities.

## Audio/AI requirement coverage

No audio or speech-to-text implementation or test cases are present in this web repository. `REQ-301`, `REQ-302`, and `REQ-303` appear in `docs/requirements-inventory.md`; Firestore rules only define owner access for `transcriptions`. Validate those requirements in the Android application repository.

## Deployment and validation limits

- Emulator verification does not deploy Functions or touch production Firebase.
- Production admin lifecycle now depends on deploying the callable Cloud Function. Confirm the Firebase project supports Functions and any required billing before deployment.
- The local Functions emulator ran under the installed Node.js 26 runtime because Node.js 22 was not installed; the configured production runtime is Node.js 22.
- The performance/reliability evidence case and its deployed-portal security check were not run. The performance case now has a longer per-test timeout for its repeated navigation checks.
- Search scans at most 500 admin profiles; larger deployments need a search index or backend search to guarantee complete substring results.
- `admin` and `superadmin` have separate permissions. Both can view the overview and audit metadata, while only superadmins receive audit details; admin lifecycle and user-deletion finalization remain superadmin-only.
