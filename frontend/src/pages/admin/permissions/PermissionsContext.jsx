import { useMemo } from 'react'
import { ROLES, getRoleLabel } from '../../../config/rbac.js'
import { PermissionsContext, buildPermissionChecker } from './usePermissions.js'

/**
 * Provides the authenticated admin's verified backend session permissions
 * across the entire admin dashboard tree (deny-by-default until loaded).
 */
export function PermissionsProvider({ admin, children }) {
  const value = useMemo(() => {
    // Strictly trust the verified backend session's permissions array (never client guesses)
    const verifiedPermissions = Array.isArray(admin?.permissions) ? admin.permissions : []
    const role = admin?.role || ''
    const { permSet, can, canAny, canAll } = buildPermissionChecker(verifiedPermissions)

    return {
      admin: admin || null,
      role,
      roleLabel: role ? getRoleLabel(role) : '',
      permissions: verifiedPermissions,
      permissionSet: permSet,
      can,
      canAny,
      canAll,
      isReady: Boolean(admin && role && Array.isArray(admin.permissions)),
      isSuperAdmin: role === ROLES.SUPER_ADMIN,
      isCoFounder: role === ROLES.CO_FOUNDER,
      isTeamMember: role === ROLES.TEAM_MEMBER,
    }
  }, [admin])

  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>
}
