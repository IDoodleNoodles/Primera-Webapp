export type Role = 'admin' | 'superadmin'

export type UserSession = {
  uid: string
  name: string
  email: string
  role: Role
}

export type AdminAccount = {
  uid: string
  name: string
  email: string
  role: Role
  active: boolean
  createdAt: string
  lastActive: string
  deletionDueAt?: string
  deletionEligible?: boolean
  deletionStatus?: 'pending' | 'cancelling' | 'finalizing'
}

export type UserAccount = {
  uid: string
  name: string
  username: string
  email: string
  status: 'active' | 'disabled'
  createdAt: string
  lastActive: string
  deletionDueAt?: string
  deletionEligible?: boolean
  deletionStatus?: 'pending' | 'cancelling' | 'finalizing'
}

export type AccountDeletionRequest = {
  uid: string
  type: 'admin' | 'user'
  name: string
  email: string
  requestedAt: string
  deleteAfter: string
  eligible: boolean
  status: 'pending' | 'cancelling' | 'finalizing'
}

export type AuditLog = {
  id: string
  actorUid: string
  actorEmail: string
  action: string
  targetId: string
  targetType: string
  timestamp: string
  result: string
  details?: string
}
