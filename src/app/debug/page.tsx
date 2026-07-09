'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'

export default function DebugPage() {
  const [user, setUser] = useState<any>(null)
  const [providers, setProviders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchData() {
      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser()
        setUser(user)
        console.log('✅ User:', user)
        console.log('✅ User ID:', user?.id)
        console.log('✅ Email:', user?.email)

        if (user) {
          // Get providers for this user
          const { data, error } = await supabase
            .from('providers')
            .select('*')
            .eq('user_id', user.id)
          
          if (error) throw error
          setProviders(data || [])
          console.log('✅ Providers:', data)
        }
      } catch (err: any) {
        console.error('❌ Error:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-sm text-gray-500">Loading debug info...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">🔍 Debug Info</h1>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">User Info</h2>
        {user ? (
          <div className="space-y-2">
            <p><strong>User ID:</strong> <code className="bg-gray-100 px-2 py-1 rounded text-sm">{user.id}</code></p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Created:</strong> {new Date(user.created_at).toLocaleString()}</p>
          </div>
        ) : (
          <p className="text-red-600">❌ No user logged in</p>
        )}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Providers ({providers.length})</h2>
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-md mb-4">
            {error}
          </div>
        )}
        {providers.length === 0 ? (
          <p className="text-gray-500">No providers found for this user.</p>
        ) : (
          <div className="space-y-2">
            {providers.map((p) => (
              <div key={p.id} className="border-b border-gray-100 py-2">
                <p><strong>{p.full_name}</strong> (NPI: {p.npi_number})</p>
                <p className="text-sm text-gray-500">ID: <code className="text-xs">{p.id}</code></p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-sm text-gray-500">
        <p>💡 Copy your User ID to use in SQL queries.</p>
      </div>
    </div>
  )
}