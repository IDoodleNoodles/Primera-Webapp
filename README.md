# Primera Admin Portal

The Primera web app is an administrator portal backed by Firebase Authentication, Cloud Firestore, Firebase Hosting, and callable Cloud Functions for privileged account lifecycle operations. The browser never receives Admin SDK credentials. Production deployment of the Cloud Functions requires a Firebase project plan that supports Cloud Functions; verify billing and deployment eligibility before enabling them.

## Web scope

Both roles can view the overview and audit log. Admins see audit event metadata only; superadmins also receive and see audit details. The audit callables enforce this distinction on the server, because Firestore rules cannot hide individual fields in a readable document. Superadmins manage admin accounts and pending deletions, while admins manage user accounts. User management lists and edits only the non-clinical fields in `accountSummaries` (name, email, username, status, created, and last active). The user interface does not read patient profiles or clinical collections.

The `manageAdminAccount` and `manageUserAccount` callables verify the caller's active role before changing accounts. The `getAdminDashboard` and `getAdminAuditLogs` callables return audit details only to superadmins. Firestore rules deny direct client writes to admin profiles and deletion requests, and deny direct audit reads so clients cannot bypass the detail policy. Deletion requests disable sign-in immediately, remain cancelable for 10 days, and require manual finalization after the grace period. Superadmins can finalize admin deletions and, as a limited exception to their role scope, user deletions; they cannot otherwise browse or manage user accounts. User deletion finalization removes the Auth identity, account summary, `users/{uid}` profile and subcollections, user-keyed records in `checkins`, `goals`, `activity_logs`, `transcriptions`, `alerts`, `doctorLinkRequests`, `assignments`, and `reports`, plus doctor-to-patient assignment links. Account and Firestore operations are not one transaction, so finalization is retryable after partial failure. Lifecycle actions are audited. Password reset uses the Firebase client SDK to send recovery instructions and never displays a password. Newly created admin accounts have no password set; use the reset flow to send setup instructions.

## Provision the first administrator

1. In Firebase Console, open **Authentication > Users**, choose **Add user**, and create the administrator's email/password account.
2. Copy the user's Auth UID.
3. Open **Firestore Database > Data**, create the `admins` collection, and create a document whose ID is exactly that UID.
4. Set the document field `active` to the boolean `true` (not the string `"true"`).
5. Do not grant the web app access to `users`; administrators are authorized only by the active `admins/{uid}` document.

The first active superadmin must still be provisioned manually in Firebase Console, with `role` set to `superadmin`. This bootstrap account can then create and manage admin accounts through the callable function. Clients cannot write admin profiles directly.

## Development and emulator checks

Copy `.env.local.example` to `.env.local`, add the Firebase web configuration, and enable Email/Password sign-in. For local checks, set `VITE_USE_EMULATORS=true`; the app uses the `demo-primera` Auth, Firestore, and Functions emulators.

## Staging against Firebase

Run the local app against the cloud Firebase project `primera-eafe6` with:

```powershell
npm run dev:staging
```

This mode explicitly disables the emulators and targets that project. Ensure `.env.local` contains its Firebase web configuration and that Email/Password sign-in is enabled. The staging app uses real Auth, Firestore, and Functions resources; use test accounts/data only. If its rules or callable Functions have not been deployed, deploy them to this project explicitly:

```powershell
npx firebase deploy --only firestore:rules,functions --project primera-eafe6
```

Cloud Functions deployment may require billing to be enabled for the Firebase project. Do not use this command unless `primera-eafe6` is intended as the staging project.

```powershell
npm install
npm --prefix functions install
npm run build
npm run functions:build
npm run lint
npm run test:unit
npx firebase emulators:exec --only firestore --project demo-primera "npm run test:rules"
```

To test account lifecycle and role behavior against emulators, configure disposable primary superadmin and admin credentials in `.env.test`, set `START_PORTAL=true`, then run:

```powershell
npx firebase emulators:exec --only auth,firestore,functions --project demo-primera "npm run test:web:account-management"
```

The lifecycle test verifies Auth and Firestore after create, edit, disable, enable, and deletion scheduling/cancellation/finalization. Never point it at production accounts. Failed logins by unauthenticated users are not written to `auditLogs`; unauthenticated audit writes remain closed.

## Seed demo patient accounts

The demo seeder creates 10 synthetic Firebase Auth users and matching account summaries for the admin user list. It refuses to run unless both emulators are available at the expected local addresses; it does not create clinical records or write to a live Firebase project.

With Auth and Firestore emulators already running, run this in PowerShell:

```powershell
$env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
npm run seed:demo-patients
```

Then sign in to the emulator app with an admin account and open **Manage user accounts**. The demo accounts use `demo.patient.01@example.test` through `demo.patient.10@example.test`; their randomly generated passwords are not intended for sign-in. Some emulator tests clear Firestore data, so run the seeder again afterward if the demo accounts disappear.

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

- Sign in with the provisioned superadmin and confirm the admin summary dashboard.
- Open the admin account table and search by name or email; create, edit, disable/enable, and reset a test administrator profile.
- Schedule admin deletion and confirm sign-in is disabled while the account remains until manual finalization after 10 days.
- Sign in as an admin and verify user management only shows account-summary fields; edit, disable/enable, reset, and schedule/cancel a user deletion.
- Confirm admins can view the overview and audit log but receive no audit details; confirm superadmins can view audit details.
- Sign in as a superadmin and finalize an eligible user deletion; confirm associated account data is removed without exposing clinical records in the UI.
- Confirm each lifecycle action writes an audit entry and direct Firestore access remains role-restricted.
- Request a password reset; confirm only a recovery-email confirmation is shown.
- Open the audit log, filter it, and export CSV; confirm the export records only filter and row count.
- Attempt login with a non-admin Auth user and confirm portal access is rejected and the user is signed out.
