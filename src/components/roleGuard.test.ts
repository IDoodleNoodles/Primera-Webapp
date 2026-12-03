import { describe, expect, it } from 'vitest'
import { isAllowedRole } from './roleGuard'

describe('admin role guard', () => {
  it('allows administrators', () => {
    expect(isAllowedRole('admin', ['admin'])).toBe(true)
  })

  it('keeps admin and superadmin permissions separate', () => {
    expect(isAllowedRole('superadmin', ['admin'])).toBe(false)
    expect(isAllowedRole('admin', ['superadmin'])).toBe(false)
  })

  it('rejects missing roles', () => {
    expect(isAllowedRole(undefined, ['admin'])).toBe(false)
  })
})
