 
// src/app/api/ehr-webhook/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { syncAllEHRProviders, syncProviderByNPI } from '@/lib/ehr/sync'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, providerNpi } = body

    switch (action) {
      case 'sync-all':
        const result = await syncAllEHRProviders()
        return NextResponse.json({
          success: true,
          data: result
        })

      case 'sync-provider':
        if (!providerNpi) {
          return NextResponse.json(
            { error: 'providerNpi is required' },
            { status: 400 }
          )
        }
        const provider = await syncProviderByNPI(providerNpi)
        return NextResponse.json({
          success: true,
          data: provider
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use "sync-all" or "sync-provider"' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('EHR webhook error:', error)
    return NextResponse.json(
      { error: 'Failed to sync EHR data' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'EHR Webhook is active',
    endpoints: {
      'POST /api/ehr-webhook': 'Sync EHR data',
      'Body: { action: "sync-all" }': 'Sync all providers',
      'Body: { action: "sync-provider", providerNpi: "1234567890" }': 'Sync specific provider'
    }
  })
}