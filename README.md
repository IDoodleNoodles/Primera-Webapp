# Primera Admin Portal

The Primera web app is an administrator portal backed by Firebase Authentication, Cloud Firestore, and Firebase Hosting. It does not deploy or call Cloud Functions.

## Web scope

Admins can browse user account summaries, edit names/usernames, and send password-reset emails. They cannot read patient profiles or clinical collections. Superadmins can view admin account summaries, the dashboard, audit logs, and issue password-reset emails. Firestore rules restrict these reads and writes by role.

Creating administrator identities, changing Firebase Authentication enable/disable state, and permanently deleting accounts require trusted Admin SDK privileges. Those controls are intentionally unavailable in this Functions-free deployment; client-side code does not simulate them. Account status is displayed from the summary but cannot be changed in the portal. Provisioning the first administrator and any later admin changes must be done through Firebase Console.

## Provision the first administrator

1. In Firebase Console, open **Authentication > Users**, choose **Add user**, and create the administrator's email/password account.
2. Copy the user's Auth UID.
3. Open **Firestore Database > Data**, create the `admins` collection, and create a document whose ID is exactly that UID.
4. Set the document field `active` to the boolean `true` (not the string `"true"`).
5. Do not grant the web app access to `users`; administrators are authorized only by the active `admins/{uid}` document.

The first active superadmin must be provisioned manually in Firebase Console, with `role` set to `superadmin`. Clients cannot write admin profiles directly.

## Development and emulator checks

Copy `.env.local.example` to `.env.local`, add the Firebase web configuration, and enable Email/Password sign-in. For local checks, set `VITE_USE_EMULATORS=true`; the app uses the `demo-primera` Auth and Firestore emulators.

## Staging against Firebase

Run the local app against the cloud Firebase project `primera-eafe6` with:

```powershell
npm run dev:staging
```

This mode explicitly disables the emulators and targets that project. Ensure `.env.local` contains its Firebase web configuration and that Email/Password sign-in is enabled. The staging app uses real Auth and Firestore resources; use test accounts/data only. Deploy Hosting and Firestore rules with:

```powershell
npx firebase deploy --only hosting,firestore:rules --project primera-eafe6
```

Do not use this command unless `primera-eafe6` is intended as the staging project. Check Firebase plan quotas for the services you enable.

```powershell
npm install
npm run build
npm run lint
npm run test:unit
npx firebase emulators:exec --only firestore --project demo-primera "npm run test:rules"
```

To test portal workflows and role behavior against emulators, configure disposable primary superadmin and admin credentials in `.env.test`, set `START_PORTAL=true`, then run:

```powershell
npx firebase emulators:exec --only auth,firestore --project demo-primera "npm run test:web:account-management"
```

The account-management tests cover summary edits, password-reset initiation, and the reduced superadmin account view. Never point them at production accounts.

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
