'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { X, Loader2 } from 'lucide-react'

interface Provider {
  id: string
  full_name: string
  npi_number: string
  specialties: string[]
}

interface Payer {
  id: string
  name: string
  type: string
  state: string
}

interface NewEnrollmentModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function NewEnrollmentModal({ isOpen, onClose, onSuccess }: NewEnrollmentModalProps) {
  const [loading, setLoading] = useState(false)
  const [providers, setProviders] = useState<Provider[]>([])
  const [payers, setPayers] = useState<Payer[]>([])
  const [selectedProvider, setSelectedProvider] = useState('')
  const [selectedPayer, setSelectedPayer] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Fetch providers and payers when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchData()
    }
  }, [isOpen])

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setError('Please sign in to create enrollments')
        setLoading(false)
        return
      }

      // Fetch providers for this user
      const { data: providersData, error: providersError } = await supabase
        .from('providers')
        .select('id, full_name, npi_number, specialties')
        .eq('user_id', user.id)
        .order('full_name')

      if (providersError) throw providersError

      // Fetch payers
      const { data: payersData, error: payersError } = await supabase
        .from('payers')
        .select('*')
        .order('name')

      if (payersError) throw payersError

      setProviders(providersData || [])
      
      // If payers exist, use them; otherwise use sample payers
      if (payersData && payersData.length > 0) {
        setPayers(payersData)
      } else {
        // Sample payers if none exist in database
        const samplePayers: Payer[] = [
          { id: 'medicare-1', name: 'Medicare', type: 'medicare', state: 'National' },
          { id: 'uhc-1', name: 'UnitedHealthcare', type: 'commercial', state: 'National' },
          { id: 'bcbs-1', name: 'Blue Cross Blue Shield', type: 'commercial', state: 'National' },
          { id: 'aetna-1', name: 'Aetna', type: 'commercial', state: 'National' },
          { id: 'cigna-1', name: 'Cigna', type: 'commercial', state: 'National' },
          { id: 'humana-1', name: 'Humana', type: 'commercial', state: 'National' },
        ]
        setPayers(samplePayers)
      }
    } catch (err: any) {
      console.error('Error fetching data:', err)
      setError('Failed to load data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (!selectedProvider || !selectedPayer) {
        throw new Error('Please select both a provider and a payer')
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        throw new Error('Please sign in to create enrollments')
      }

      // Prepare enrollment data
      const enrollmentData = {
        provider_id: selectedProvider,
        user_id: user.id,
        payer_id: selectedPayer,
        status: 'submitted',
        notes: notes || null,
        created_at: new Date().toISOString(),
      }

      console.log('Creating enrollment with data:', enrollmentData)

      const { data, error } = await supabase
        .from('enrollments')
        .insert(enrollmentData)
        .select()

      if (error) {
        console.error('Supabase error:', error)
        throw error
      }

      // Create initial milestone
      if (data && data.length > 0) {
        await supabase
          .from('enrollment_milestones')
          .insert({
            enrollment_id: data[0].id,
            title: 'Enrollment Initiated',
            description: 'Enrollment record created and submitted',
            status: 'completed',
            completed_at: new Date().toISOString(),
          })
      }

      onSuccess()
      onClose()
      resetForm()
      
      // Show success message
      alert('✅ Enrollment created successfully!')
    } catch (err: any) {
      console.error('Error creating enrollment:', err)
      setError(err.message || 'Failed to create enrollment')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setSelectedProvider('')
    setSelectedPayer('')
    setNotes('')
    setError(null)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">New Enrollment</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Provider *
            </label>
            {loading ? (
              <div className="flex items-center space-x-2 text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading providers...</span>
              </div>
            ) : (
              <select
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Choose a provider...</option>
                {providers.map((provider) => (
                  <option key={provider.id} value={provider.id}>
                    {provider.full_name} (NPI: {provider.npi_number})
                  </option>
                ))}
              </select>
            )}
            {providers.length === 0 && !loading && (
              <p className="mt-1 text-xs text-red-500">
                No providers found. Please add a provider first from the Providers page.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Select Payer *
            </label>
            <select
              value={selectedPayer}
              onChange={(e) => setSelectedPayer(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">Choose a payer...</option>
              {payers.map((payer) => (
                <option key={payer.id} value={payer.id}>
                  {payer.name} ({payer.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Add any additional notes about this enrollment..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !selectedProvider || !selectedPayer}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Enrollment'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}