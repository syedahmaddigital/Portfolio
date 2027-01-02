import { createContext, useContext } from 'react'

export const PermissionsContext = createContext(null)

/**
 * Pure deny-by-default permission checker backed strictly by the
 * verified backend session's effective permissions array.
 */
export function buildPermissionChecker(sessionPermissions) {
  const permSet = new Set(Array.isArray(sessionPermissions) ? sessionPermissions : [])

  const can = (permission) => {
    if (!permission) return false
    return permSet.has(permission)
  }

  const canAny = (permissions = []) => {
    if (!Array.isArray(permissions) || permissions.length === 0) return false
    return permissions.some((p) => permSet.has(p))
  }

  const canAll = (permissions = []) => {
    if (!Array.isArray(permissions) || permissions.length === 0) return false
    return permissions.every((p) => permSet.has(p))
  }

  return { permSet, can, canAny, canAll }
}

/**
 * Hook returning effective backend-verified permissions and helpers:
 * { admin, role, roleLabel, permissions, can, canAny, canAll, isSuperAdmin, isCoFounder, isTeamMember, isReady }
 */
export function usePermissions() {
  const ctx = useContext(PermissionsContext)
  if (!ctx) {
    const empty = buildPermissionChecker([])
    return {
      admin: null,
      role: '',
      roleLabel: '',
      permissions: [],
      permissionSet: empty.permSet,
      can: empty.can,
      canAny: empty.canAny,
      canAll: empty.canAll,
      isReady: false,
      isSuperAdmin: false,
      isCoFounder: false,
      isTeamMember: false,
    }
  }
  return ctx
}
