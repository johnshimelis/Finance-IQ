export type ReportAccessRole = 'owner' | 'editor' | 'viewer' | 'guest'

export interface ReportPermissions {
  reportId: string
  userId: string
  role: ReportAccessRole
  reportType: 'template' | 'personal' | 'shared'
  isOwner: boolean
  permissions: {
    canView: boolean
    canEdit: boolean
    canDelete: boolean
    canShare: boolean
    canDownload: boolean
    canManageSettings: boolean
  }
}




export const fullAccessPermissions = (reportId: string, userId: string, role: ReportAccessRole = 'owner'): ReportPermissions => ({
  reportId,
  userId,
  role,
  reportType: role === 'owner' ? 'personal' : 'shared',
  isOwner: role === 'owner',
  permissions: {
    canView: true,
    canEdit: true,
    canDelete: true,
    canShare: true,
    canDownload: true,
    canManageSettings: true,
  },
})

export const readOnlyPermissions = (reportId: string, userId: string, role: ReportAccessRole = 'viewer'): ReportPermissions => ({
  reportId,
  userId,
  role,
  reportType: 'shared',
  isOwner: false,
  permissions: {
    canView: true,
    canEdit: false,
    canDelete: false,
    canShare: false,
    canDownload: true,
    canManageSettings: false,
  },
}) 


export interface Permissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canShare: boolean;
  canDownload: boolean;
  canManageSettings: boolean;
}