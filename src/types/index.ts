// Core entity types
export interface Provider {
  id: string
  userId: string
  fullName: string
  npiNumber: string
  email: string
  phone: string
  specialties: string[]
  createdAt: Date
  updatedAt: Date
  credentials: Credential[]
  enrollments: Enrollment[]
}

export interface Credential {
  id: string
  providerId: string
  type: 'license' | 'certification' | 'education'
  name: string
  issuingAuthority: string
  licenseNumber?: string
  issueDate: Date
  expiryDate: Date
  status: 'active' | 'expired' | 'pending' | 'revoked'
  fileId?: string
  createdAt: Date
  updatedAt: Date
}

export interface Enrollment {
  id: string
  providerId: string
  payerId: string
  status: 'draft' | 'submitted' | 'in-review' | 'approved' | 'rejected' | 'action-required'
  submissionDate?: Date
  approvalDate?: Date
  payerReference?: string
  notes?: string
  documents: EnrollmentDocument[]
  milestones: EnrollmentMilestone[]
  createdAt: Date
  updatedAt: Date
}

export interface EnrollmentDocument {
  id: string
  enrollmentId: string
  documentType: 'cv' | 'license' | 'certification' | 'w9' | 'voided-check' | 'other'
  fileName: string
  fileUrl: string
  status: 'pending' | 'processed' | 'rejected'
  uploadedAt: Date
  processedAt?: Date
  aiExtractedData?: any
}

export interface EnrollmentMilestone {
  id: string
  enrollmentId: string
  title: string
  description: string
  status: 'pending' | 'in-progress' | 'completed' | 'blocked'
  dueDate?: Date
  completedAt?: Date
  createdAt: Date
}

export interface Payer {
  id: string
  name: string
  type: 'commercial' | 'medicare' | 'medicaid' | 'managed-care'
  state: string
  enrollmentForms: PayerForm[]
  requirements: PayerRequirement[]
  preferredSubmissionMethod: 'portal' | 'email' | 'fax'
}

export interface PayerForm {
  id: string
  payerId: string
  name: string
  version: string
  type: 'pdf' | 'portal'
  formFields: FormField[]
  templateFileUrl?: string
}

export interface FormField {
  id: string
  name: string
  label: string
  type: 'text' | 'date' | 'checkbox' | 'select'
  required: boolean
  options?: string[]
  mapping?: string
}

export interface PayerRequirement {
  id: string
  payerId: string
  name: string
  description: string
  documentType: string[]
  required: boolean
  notes?: string
}

export interface AIExtractedData {
  providerData: Partial<Provider>
  credentials: Partial<Credential>[]
  confidence: number
  warnings?: string[]
}

export interface DocumentProcessResult {
  extractedData: AIExtractedData
  validationIssues?: string[]
  expiryAlert?: boolean
  nextSteps?: string[]
}

export interface AutomationResult {
  success: boolean
  message: string
  data?: any
  errors?: string[]
}

// API Response Types
export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Dashboard Types
export interface DashboardStats {
  totalProviders: number
  activeEnrollments: number
  expiringCredentials: number
  pendingTasks: number
  recentActivity: ActivityLog[]
}

export interface ActivityLog {
  id: string
  action: string
  details: string
  timestamp: Date
  userId: string
  providerId?: string
  enrollmentId?: string
}

// Portal Memory Types
export interface PayerPortalMemory {
  payerId: string
  edgeCases: PortalEdgeCase[]
  lastSyncDate: Date
  portalCredentials: PortalCredentials
  automationPatterns: AutomationPattern[]
}

export interface PortalEdgeCase {
  id: string
  payerId: string
  description: string
  solution: string
  tags: string[]
  discoveredAt: Date
}

export interface PortalCredentials {
  username?: string
  password?: string
  passwordLastUpdated: Date
  hasTwoFactor: boolean
}

export interface AutomationPattern {
  id: string
  payerId: string
  pattern: string
  confidence: number
  usedCount: number
  lastUsed: Date
}

// EHR Integration Types
export interface EHRConfiguration {
  id: string
  userId: string
  systemType: 'epic' | 'athena' | 'cerner' | 'other'
  apiBaseUrl: string
  clientId: string
  clientSecret: string
  organizationId: string
  isActive: boolean
  lastSyncDate?: Date
}

export interface EHRProviderSync {
  ehrProviderId: string
  providerId: string
  enrollmentId: string
  syncStatus: 'pending' | 'success' | 'failed'
  lastSyncDate?: Date
  syncErrors?: string[]
}