// src/lib/ehr/athena.ts
export interface AthenaProvider {
  providerid: string
  firstname: string
  lastname: string
  npi: string
  specialty: string
  status: 'active' | 'inactive'
}

export interface AthenaResponse {
  totalcount: number
  providers: AthenaProvider[]
}

// Public test practice ID for MVP
const DEFAULT_PRACTICE_ID = process.env.ATHENA_PUBLIC_PRACTICE_ID || '195900'
const ATHENA_BASE_URL = process.env.ATHENA_API_BASE_URL || 'https://api.preview.platform.athenahealth.com'

// Mock data that matches Athena's exact response structure
const getAthenaMockProviders = (): AthenaResponse => {
  return {
    totalcount: 4,
    providers: [
      {
        providerid: '1001',
        firstname: 'Sarah',
        lastname: 'Johnson',
        npi: '1234567890',
        specialty: 'Cardiology',
        status: 'active'
      },
      {
        providerid: '1002',
        firstname: 'Michael',
        lastname: 'Chen',
        npi: '2345678901',
        specialty: 'Neurology',
        status: 'active'
      },
      {
        providerid: '1003',
        firstname: 'Amanda',
        lastname: 'Smith',
        npi: '3456789012',
        specialty: 'Pediatrics',
        status: 'active'
      },
      {
        providerid: '1004',
        firstname: 'James',
        lastname: 'Williams',
        npi: '4567890123',
        specialty: 'Orthopedics',
        status: 'inactive'
      }
    ]
  }
}

export async function syncAthenaProviders(): Promise<AthenaResponse> {
  try {
    // Check if we have credentials
    if (!process.env.ATHENA_CLIENT_ID || !process.env.ATHENA_CLIENT_SECRET) {
      console.warn('⚠️ Athena credentials missing, using mock data')
      return getAthenaMockProviders()
    }

    // Attempt real API call
    const url = `${ATHENA_BASE_URL}/v1/${DEFAULT_PRACTICE_ID}/providers`
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${process.env.ATHENA_CLIENT_SECRET}`,
        'Content-Type': 'application/json'
      }
    })

    if (!response.ok) {
      console.warn(`⚠️ Athena API returned ${response.status}, using mock data`)
      return getAthenaMockProviders()
    }

    const data = await response.json()
    return data
  } catch (error) {
    console.warn('⚠️ Athena API unreachable, using mock data', error)
    return getAthenaMockProviders()
  }
}

export async function syncAthenaProviderById(providerId: string): Promise<AthenaProvider | null> {
  try {
    const providers = await syncAthenaProviders()
    return providers.providers.find(p => p.providerid === providerId) || null
  } catch (error) {
    console.error('Error fetching provider:', error)
    return null
  }
}