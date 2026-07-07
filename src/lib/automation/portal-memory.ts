import { PayerPortalMemory, PortalEdgeCase } from '@/types'
import { getServiceRoleClient } from '@/lib/supabase'

export class PortalMemoryManager {
  private supabase = getServiceRoleClient()

  async getMemory(payerId: string): Promise<PayerPortalMemory | null> {
    const { data, error } = await this.supabase
      .from('portal_memories')
      .select('*')
      .eq('payerId', payerId)
      .single()

    if (error || !data) return null
    return data as PayerPortalMemory
  }

  async updateMemory(payerId: string, memory: Partial<PayerPortalMemory>) {
    const { data, error } = await this.supabase
      .from('portal_memories')
      .upsert({
        payerId,
        ...memory,
        lastSyncDate: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return data as PayerPortalMemory
  }

  async addEdgeCase(payerId: string, edgeCase: Omit<PortalEdgeCase, 'id' | 'discoveredAt'>) {
    const { data, error } = await this.supabase
      .from('portal_edge_cases')
      .insert({
  payer_id: payerId,
        ...edgeCase,
        discoveredAt: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) throw error
    return data as PortalEdgeCase
  }

  async getEdgeCases(payerId: string): Promise<PortalEdgeCase[]> {
    const { data, error } = await this.supabase
      .from('portal_edge_cases')
      .select('*')
      .eq('payerId', payerId)
      .order('discoveredAt', { ascending: false })

    if (error) throw error
    return data as PortalEdgeCase[]
  }

  async findMatchingEdgeCase(payerId: string, description: string): Promise<PortalEdgeCase | null> {
    const edgeCases = await this.getEdgeCases(payerId)
    
    // Simple keyword matching - can be enhanced with embeddings
    const keywords = description.toLowerCase().split(' ')
    
    for (const edgeCase of edgeCases) {
      const caseKeywords = edgeCase.description.toLowerCase().split(' ')
      const matchCount = keywords.filter(k => caseKeywords.includes(k)).length
      
      if (matchCount > 2) {
        return edgeCase
      }
    }
    
    return null
  }
}