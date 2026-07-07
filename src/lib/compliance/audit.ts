import { getServiceRoleClient } from '@/lib/supabase'
import crypto from 'crypto'

interface AuditLogEntry {
  userId: string
  action: string
  resource: string
  resourceId?: string
  ipAddress?: string
  userAgent?: string
  details?: any
}

export class AuditLogger {
  private supabase = getServiceRoleClient()

  async log(entry: AuditLogEntry) {
    const auditRecord = {
      ...entry,
      timestamp: new Date().toISOString(),
      // Generate SHA-256 hash for integrity
      integrityHash: this.generateIntegrityHash(entry),
    }

    // Store in Supabase (immutable)
    const { error } = await this.supabase
      .from('audit_logs')
      .insert(auditRecord)

    if (error) {
      console.error('Audit log failed:', error)
      // TODO: Implement fallback logging mechanism
    }

    return auditRecord
  }

  private generateIntegrityHash(entry: AuditLogEntry): string {
    const data = JSON.stringify({
      ...entry,
      timestamp: new Date().toISOString(),
    })
    return crypto.createHash('sha256').update(data).digest('hex')
  }

  async verifyIntegrity(logId: string): Promise<boolean> {
    const { data, error } = await this.supabase
      .from('audit_logs')
      .select('*')
      .eq('id', logId)
      .single()

    if (error || !data) return false

    const calculatedHash = this.generateIntegrityHash(data)
    return calculatedHash === data.integrityHash
  }

  async getLogs(userId: string, limit = 100) {
    const { data, error } = await this.supabase
      .from('audit_logs')
      .select('*')
      .eq('userId', userId)
      .order('timestamp', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data
  }
}