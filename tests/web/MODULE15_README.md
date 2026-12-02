# Module 15 - Admin Password Reset

## Prerequisites

- Node.js dependencies installed with `npm install`.
- Playwright browsers installed with `npx playwright install`.
- The Vite portal running at `PORTAL_URL`, or `START_PORTAL=true` in `.env.test`.
- Firebase emulator credentials in `.env.test`; use disposable test identities only.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `TEST_ADMIN_EMAIL`, and `TEST_ADMIN_CURRENT_PASSWORD`. The test administrator must be separate from the signed-in administrator.
- `NEW_PASSWORD` and `RESET_LINK` for the optional reset-link completion test.
- `RESET_LINK` for the link-based reset portion, obtained from a test inbox or Firebase Auth emulator.

## Run

```powershell
$env:START_PORTAL = 'true'
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npx playwright test tests/web/module15.spec.ts"
```

The suite logs in with an admin, searches for a separate test admin, cancels and confirms reset issuance, checks password exposure, optionally follows `RESET_LINK`, and verifies the audit log. Never run this suite against production accounts.

## Screenshots

The suite writes:

- `screenshots/module15/m15_01_confirmation_dialog.png`
- `screenshots/module15/m15_02_after_cancel_no_message.png`
- `screenshots/module15/m15_03_confirmation_message.png`
- `screenshots/module15/m15_04_no_password_displayed.png`
- `screenshots/module15/m15_05_reset_email.png`
- `screenshots/module15/m15_06_firebase_reset_page.png`
- `screenshots/module15/m15_07_login_with_new_password.png`
- `screenshots/module15/m15_08_audit_log_entry.png`

`m15_05_reset_email` is manual evidence unless `RESET_LINK` is configured.

## Pass/fail checklist

- PASS: confirmation dialog appears before reset issuance.
- PASS: Cancel closes the dialog and sends no reset.
- PASS: Confirm issues the reset link and shows success.
- FAIL: current password or password data is displayed.
- PASS: `RESET_LINK` opens Firebase and `NEW_PASSWORD` can be set.
- PASS: login succeeds with `NEW_PASSWORD`.
- PASS: audit log contains `PASSWORD_RESET_ISSUED` for `TEST_ADMIN_EMAIL`.
- FAIL: reset occurs without confirmation, no link is issued, or no audit entry is written.
