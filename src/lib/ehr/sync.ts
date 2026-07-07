// src/lib/ehr/sync.ts
import { syncAthenaProviders, AthenaProvider } from './athena'
import { syncEpicProviders, convertEpicToProvider, EpicPractitioner } from './epic-fhir'

export interface SyncedProvider {
  id: string
  fullName: string
  npiNumber: string
  email: string
  phone: string
  specialties: string[]
  source: 'athena' | 'epic'
  status: 'active' | 'inactive'
}

export async function syncAllEHRProviders(): Promise<{
  success: boolean
  providers: SyncedProvider[]
  errors: string[]
}> {
  const errors: string[] = []
  const providers: SyncedProvider[] = []

  try {
    // Sync Athena
    try {
      const athenaData = await syncAthenaProviders()
      const athenaProviders = athenaData.providers.map((p: AthenaProvider) => ({
        id: `athena-${p.providerid}`,
        fullName: `${p.firstname} ${p.lastname}`,
        npiNumber: p.npi,
        email: '', // Athena doesn't return email in basic provider endpoint
        phone: '', // Athena doesn't return phone in basic provider endpoint
        specialties: [p.specialty],
        source: 'athena' as const,
        status: p.status as 'active' | 'inactive'
      }))
      providers.push(...athenaProviders)
    } catch (error) {
      errors.push(`Athena sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // Sync Epic
    try {
      const epicData = await syncEpicProviders()
      const epicProviders = epicData.entry
        .map(e => convertEpicToProvider(e.resource))
        .filter(p => p.npiNumber) // Filter out providers without NPI
        .map(p => ({
          ...p,
          source: 'epic' as const,
          id: `epic-${p.id}`
        }))
      providers.push(...epicProviders)
    } catch (error) {
      errors.push(`Epic sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    return {
      success: errors.length === 0,
      providers,
      errors
    }
  } catch (error) {
    return {
      success: false,
      providers: [],
      errors: ['Critical sync failure: ' + (error instanceof Error ? error.message : 'Unknown error')]
    }
  }
}

// Sync a specific provider by NPI across all EHR systems
export async function syncProviderByNPI(npi: string): Promise<SyncedProvider | null> {
  const result = await syncAllEHRProviders()
  return result.providers.find(p => p.npiNumber === npi) || null
}