import { ReportPermissions, fullAccessPermissions, readOnlyPermissions, ReportAccessRole } from '../types/permissions'

export function determineReportType(reportId: string | undefined, templateId?: string | null): 'template' | 'personal' | 'shared' {
  if (reportId === 'new' && templateId) return 'template'
  if (reportId === 'new') return 'personal'
  return 'shared'
}

export function buildPermissionsForContext(params: {
  reportId: string
  currentUserId: string
  ownerUserId?: string
  role?: ReportAccessRole
  reportType: 'template' | 'personal' | 'shared'
  fetchedPermissions?: Partial<ReportPermissions>
}): ReportPermissions {
  const { reportId, currentUserId, ownerUserId, role = 'viewer', reportType, fetchedPermissions } = params

  if (reportType === 'template') {
    return fullAccessPermissions(reportId, currentUserId, 'owner')
  }

  if (ownerUserId && ownerUserId === currentUserId) {
    return fullAccessPermissions(reportId, currentUserId, 'owner')
  }

  if (fetchedPermissions && fetchedPermissions.permissions) {
    return {
      reportId,
      userId: currentUserId,
      role: fetchedPermissions.role || role,
      reportType: 'shared',
      isOwner: false,
      permissions: {
        canView: !!fetchedPermissions.permissions.canView,
        canEdit: !!fetchedPermissions.permissions.canEdit,
        canDelete: !!fetchedPermissions.permissions.canDelete,
        canShare: !!fetchedPermissions.permissions.canShare,
        canDownload: fetchedPermissions.permissions.canDownload !== false,
        canManageSettings: !!fetchedPermissions.permissions.canManageSettings,
      },
    }
  }

  return readOnlyPermissions(reportId, currentUserId, 'viewer')
} 