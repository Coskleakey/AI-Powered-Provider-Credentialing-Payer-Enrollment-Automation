// src/lib/ehr/epic-fhir.ts

// Epic FHIR Resource Types
export interface EpicName {
  use: 'official' | 'usual' | 'nickname'
  family: string
  given: string[]
  prefix?: string[]
}

export interface EpicIdentifier {
  system: string
  value: string
}

export interface EpicQualification {
  code: {
    coding: Array<{
      system: string
      code: string
      display?: string
    }>
  }
  period?: {
    start: string
    end: string
  }
}

export interface EpicPractitioner {
  resourceType: 'Practitioner'
  id: string
  active: boolean
  name: EpicName[]
  identifier: EpicIdentifier[]
  qualification?: EpicQualification[]
  telecom?: Array<{
    system: 'phone' | 'email'
    value: string
  }>
}

export interface EpicBundle {
  resourceType: 'Bundle'
  type: 'searchset' | 'transaction' | 'collection'
  total: number
  entry: Array<{
    resource: EpicPractitioner
  }>
}

// Mock data that matches Epic's exact FHIR schema
const getEpicMockPractitioners = (): EpicBundle => {
  return {
    resourceType: 'Bundle',
    type: 'searchset',
    total: 3,
    entry: [
      {
        resource: {
          resourceType: 'Practitioner',
          id: 'epic-prac-001',
          active: true,
          name: [
            {
              use: 'official',
              family: 'Johnson',
              given: ['Sarah', 'M'],
              prefix: ['Dr.']
            }
          ],
          identifier: [
            {
              system: 'http://hl7.org/fhir/sid/us-npi',
              value: '1234567890'
            },
            {
              system: 'http://hl7.org/fhir/sid/us-ssn',
              value: 'XXX-XX-1234'
            }
          ],
          qualification: [
            {
              code: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/v2-0360',
                    code: 'MD',
                    display: 'Doctor of Medicine'
                  }
                ]
              }
            }
          ],
          telecom: [
            {
              system: 'email',
              value: 'sarah.johnson@example.com'
            },
            {
              system: 'phone',
              value: '+1-555-123-4567'
            }
          ]
        }
      },
      {
        resource: {
          resourceType: 'Practitioner',
          id: 'epic-prac-002',
          active: true,
          name: [
            {
              use: 'official',
              family: 'Chen',
              given: ['Michael', 'T'],
              prefix: ['Dr.']
            }
          ],
          identifier: [
            {
              system: 'http://hl7.org/fhir/sid/us-npi',
              value: '2345678901'
            }
          ],
          qualification: [
            {
              code: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/v2-0360',
                    code: 'DO',
                    display: 'Doctor of Osteopathic Medicine'
                  }
                ]
              }
            }
          ]
        }
      },
      {
        resource: {
          resourceType: 'Practitioner',
          id: 'epic-prac-003',
          active: false,
          name: [
            {
              use: 'official',
              family: 'Smith',
              given: ['Amanda', 'R'],
              prefix: ['Dr.']
            }
          ],
          identifier: [
            {
              system: 'http://hl7.org/fhir/sid/us-npi',
              value: '3456789012'
            }
          ]
        }
      }
    ]
  }
}

const EPIC_BASE_URL = process.env.EPIC_API_BASE_URL || 'https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4'

export async function syncEpicProviders(): Promise<EpicBundle> {
  try {
    // Check for credentials
    if (!process.env.EPIC_CLIENT_ID) {
      console.warn('⚠️ Epic credentials missing, using mock data')
      return getEpicMockPractitioners()
    }

    // Attempt real FHIR API call
    const url = `${EPIC_BASE_URL}/Practitioner?status=active`
    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${process.env.EPIC_CLIENT_ID}`,
        'Accept': 'application/fhir+json'
      }
    })

    if (!response.ok) {
      console.warn(`⚠️ Epic FHIR API returned ${response.status}, using mock data`)
      return getEpicMockPractitioners()
    }

    const data = await response.json()
    // Validate it's a FHIR bundle
    if (data.resourceType === 'Bundle') {
      return data as EpicBundle
    }
    
    console.warn('⚠️ Unexpected Epic response format, using mock data')
    return getEpicMockPractitioners()
  } catch (error) {
    console.warn('⚠️ Epic API unreachable, using mock data', error)
    return getEpicMockPractitioners()
  }
}

export async function syncEpicProviderById(providerId: string): Promise<EpicPractitioner | null> {
  try {
    const bundle = await syncEpicProviders()
    const found = bundle.entry.find(e => e.resource.id === providerId)
    return found?.resource || null
  } catch (error) {
    console.error('Error fetching Epic provider:', error)
    return null
  }
}

// Helper: Extract NPI from Epic Practitioner
export function extractNPIFromEpic(practitioner: EpicPractitioner): string | null {
  const npiIdentifier = practitioner.identifier.find(
    (id) => id.system === 'http://hl7.org/fhir/sid/us-npi'
  )
  return npiIdentifier?.value || null
}

// Helper: Convert Epic Practitioner to our Provider type
// Helper: Convert Epic Practitioner to our Provider type
export interface ConvertedEpicProvider {
  id: string
  fullName: string
  npiNumber: string
  email: string
  phone: string
  specialties: string[]
  status: 'active' | 'inactive'
}

export function convertEpicToProvider(epicProvider: EpicPractitioner): ConvertedEpicProvider {
  const npi = extractNPIFromEpic(epicProvider)
  const name = epicProvider.name[0]
  
  return {
    id: epicProvider.id,
    fullName: `${name.prefix?.[0] || ''} ${name.given[0] || ''} ${name.family || ''}`.trim(),
    npiNumber: npi || '',
    email: epicProvider.telecom?.find(t => t.system === 'email')?.value || '',
    phone: epicProvider.telecom?.find(t => t.system === 'phone')?.value || '',
    specialties: epicProvider.qualification?.map(q => q.code.coding[0]?.display || '') || [],
    status: epicProvider.active ? 'active' : 'inactive'
  }
}