'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'

export default function EHRTestPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  const testSync = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/ehr-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync-all' })
      })
      const data = await response.json()
      setResult(data)
    } catch (error) {
      setResult({ error: String(error) })
    }
    setLoading(false)
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">EHR Integration Test</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Sync EHR Providers</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={testSync} disabled={loading}>
            {loading ? 'Syncing...' : 'Test EHR Sync'}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>Sync Results</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96">
              {JSON.stringify(result, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}