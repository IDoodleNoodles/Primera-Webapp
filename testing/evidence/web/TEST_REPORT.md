# Web Test Report

## Current deployment scope

The portal uses Firebase Authentication, Cloud Firestore, and Firebase Hosting; it does not deploy or call Cloud Functions. Admins can browse and edit user account summaries and issue password-reset emails. Superadmins can view the admin-account list, dashboard, and audit logs. Creating admin identities, changing Firebase Auth enable/disable state, and deleting accounts are unavailable without a trusted backend.

## Validation

| Area | Result | Coverage |
|---|---|---|
| Web build and TypeScript | PASS | `npm run build` |
| ESLint | PASS | `npm run lint` |
| Unit tests | PASS | 3 role-guard tests |
| Firestore rules | PASS | 8 tests; direct writes to admin profiles and deletion requests remain denied |
| Account-management browser tests | PASS | 3 tests for the reduced superadmin view, role restrictions, summary edits, and password reset |

The browser tests ran against local Auth and Firestore emulators:

```powershell
$env:START_PORTAL = 'true'
npx firebase emulators:exec --only auth,firestore --project demo-primera "npm run test:web:account-management"
```

Firestore rules were verified with:

```powershell
npx firebase emulators:exec --only firestore --project demo-primera "npm run test:rules"
```

## Deployment

Deploy only Hosting and Firestore rules for this configuration:

```powershell
npm run build
npx firebase deploy --only hosting,firestore:rules --project <firebase-project-id>
```

This removes the Cloud Functions deployment dependency; continue to check current Firebase quotas for Hosting, Authentication, and Firestore.

## Limits

- Admin account creation and editing, Auth enable/disable, and account deletion require trusted Admin SDK privileges and are not implemented in the Functions-free portal.
- Admin users cannot view audit logs; audit access is superadmin-only under the current Firestore rules.
- Search scans at most 500 account summaries; larger deployments need an indexed search solution for complete substring results.
- The performance/reliability evidence case and deployed-portal validation were not run as part of this refactor.
