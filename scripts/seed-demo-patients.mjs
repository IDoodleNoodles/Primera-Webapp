import { randomBytes } from 'node:crypto'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'

const authEmulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST
const firestoreEmulatorHost = process.env.FIRESTORE_EMULATOR_HOST
const expectedAuthHost = '127.0.0.1:9099'
const expectedFirestoreHost = '127.0.0.1:8080'

if (authEmulatorHost !== expectedAuthHost || firestoreEmulatorHost !== expectedFirestoreHost) {
  throw new Error(
    `Refusing to seed demo patients unless both emulators are running at ${expectedAuthHost} and ${expectedFirestoreHost}.`,
  )
}

const projectId = 'demo-primera'
const app = getApps()[0] ?? initializeApp({ projectId })
const auth = getAuth(app)
const firestore = getFirestore(app)
const patients = [
  { name: 'Avery Sample', username: 'avery-sample' },
  { name: 'Bailey Demo', username: 'bailey-demo' },
  { name: 'Casey Example', username: 'casey-example' },
  { name: 'Dakota Test', username: 'dakota-test' },
  { name: 'Emerson Sample', username: 'emerson-sample' },
  { name: 'Finley Demo', username: 'finley-demo' },
  { name: 'Gray Example', username: 'gray-example' },
  { name: 'Harper Test', username: 'harper-test' },
  { name: 'Jordan Sample', username: 'jordan-sample' },
  { name: 'Kai Demo', username: 'kai-demo' },
]

for (const [index, patient] of patients.entries()) {
  const email = `demo.patient.${String(index + 1).padStart(2, '0')}@example.test`
  let user
  try {
    user = await auth.getUserByEmail(email)
    if (user.disabled) await auth.updateUser(user.uid, { disabled: false })
  } catch (error) {
    if (typeof error !== 'object' || error === null || !('code' in error) || error.code !== 'auth/user-not-found') {
      throw error
    }
    user = await auth.createUser({
      email,
      password: randomBytes(32).toString('base64url'),
      displayName: patient.name,
    })
  }

  const now = Date.now()
  const createdAt = new Date(now - (index + 1) * 24 * 60 * 60 * 1000)
  const lastActive = new Date(now - index * 60 * 60 * 1000)
  await firestore.collection('accountSummaries').doc(user.uid).set({
    name: patient.name,
    username: patient.username,
    email,
    status: 'active',
    createdAt,
    lastActive,
    nameLower: patient.name.toLowerCase(),
    emailLower: email,
  })
}

const demoEmails = patients.map((_, index) => `demo.patient.${String(index + 1).padStart(2, '0')}@example.test`)
const summaries = await firestore.collection('accountSummaries').where('email', 'in', demoEmails).get()
if (summaries.size !== patients.length) {
  throw new Error(`Expected ${patients.length} demo patient summaries, found ${summaries.size}.`)
}

console.log(`Seeded and verified ${summaries.size} synthetic patient account summaries in demo-primera emulators.`)
