# Primera Admin Portal

The Primera web app is an administrator-only portal backed by Firebase Authentication, Cloud Firestore, Firebase Hosting, and a callable Cloud Function for privileged administrator lifecycle operations. The browser never receives Admin SDK credentials. Production deployment of the Cloud Function requires a Firebase project plan that supports Cloud Functions; verify billing and deployment eligibility before enabling it.

## Web scope

Administrators can list and search administrator profiles in `admins/{uid}`, create accounts with Firebase-generated UIDs, update the matching Firebase Authentication user, enable or disable both the Auth user and profile, delete both, and issue password resets. The portal does not read patient `users` or clinical collections.

The `manageAdminAccount` callable checks the caller's active admin profile and writes lifecycle audit entries. Firestore rules deny direct client writes to `admins`; the trusted function performs the Auth/Firestore changes and compensates for failures where possible. Auth and Firestore do not share a transaction: deletion is retryable if Auth deletion succeeds but Firestore cleanup fails. Password reset uses the Firebase client SDK to send recovery instructions and never displays a password. Newly created accounts have no password set; use the reset flow to send setup instructions.

## Provision the first administrator

1. In Firebase Console, open **Authentication > Users**, choose **Add user**, and create the administrator's email/password account.
2. Copy the user's Auth UID.
3. Open **Firestore Database > Data**, create the `admins` collection, and create a document whose ID is exactly that UID.
4. Set the document field `active` to the boolean `true` (not the string `"true"`).
5. Do not grant the web app access to `users`; administrators are authorized only by the active `admins/{uid}` document.

The first active administrator must still be provisioned manually in Firebase Console. This bootstrap account can then create and manage other administrators through the callable function. Clients cannot write admin profiles directly.

## Development and emulator checks

Copy `.env.local.example` to `.env.local`, add the Firebase web configuration, and enable Email/Password sign-in. For local checks, set `VITE_USE_EMULATORS=true`; the app uses the `demo-primera` Auth, Firestore, and Functions emulators.

```powershell
npm install
npm --prefix functions install
npm run build
npm run functions:build
npm run lint
npm run test:unit
npx firebase emulators:exec --only firestore --project demo-primera "npm run test:rules"
```

To test admin lifecycle against emulators, configure a disposable primary admin in `.env.test`, set `START_PORTAL=true`, then run:

```powershell
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npm run test:web:admin-lifecycle"
```

The lifecycle test verifies Auth and Firestore after create, edit, disable, enable, and delete. Never point it at production accounts. Failed logins by unauthenticated users are not written to `auditLogs`; unauthenticated audit writes remain closed.

## Account-summary backfill

The local-only operator script uses a service-account JSON supplied through the environment and copies only the allowed summary fields. It is never bundled into Hosting and must not be committed.

```powershell
$env:FIREBASE_PROJECT_ID = "your-approved-project-id"
$env:FIREBASE_SERVICE_ACCOUNT_JSON = Get-Content .\service-account.json -Raw
npm run backfill:account-summaries -- --dry-run
npm run backfill:account-summaries
```

For emulator testing only, set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` and `FIREBASE_PROJECT_ID=demo-primera`. The script refuses mismatched emulator variables. Do not run this script as part of the build or deployment.

## Smoke test

- Sign in with the provisioned admin and confirm the total, active, disabled, and recent-audit dashboard cards.
- Open the admin account table and search by name or email.
- Create, edit, disable/enable, delete, and reset a test administrator profile.
- Confirm each action writes an audit entry.
- Request a password reset; confirm only a recovery-email confirmation is shown.
- Open the audit log, filter it, and export CSV; confirm the export records only filter and row count.
- Attempt login with a non-admin Auth user and confirm portal access is rejected and the user is signed out.
