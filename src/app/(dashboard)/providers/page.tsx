'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { supabase } from '@/lib/supabase/client'
import { Search, UserPlus, Loader2, Upload, AlertCircle } from 'lucide-react'

interface Provider {
  id: string
  full_name: string
  npi_number: string
  email: string
  phone: string
  specialties: string[]
  created_at: string
}

export default function ProvidersPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [providers, setProviders] = useState<Provider[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isAddingSample, setIsAddingSample] = useState(false)

  // Fetch providers on load
  useEffect(() => {
    fetchProviders()
  }, [])

  const fetchProviders = async () => {
    setInitialLoading(true)
    setError(null)
    
    try {
      const { data, error } = await supabase
        .from('providers')
        .select('*')
        .order('full_name')

      if (error) throw error
      setProviders(data || [])
      
      // If no providers, auto-add sample providers after a moment
      if (data?.length === 0) {
        setTimeout(() => {
          addSampleProviders()
        }, 1000)
      }
    } catch (error) {
      console.error('Error fetching providers:', error)
      setError('Failed to load providers. Please try again.')
    } finally {
      setInitialLoading(false)
    }
  }

  const addSampleProviders = async () => {
    if (isAddingSample) return
    
    setIsAddingSample(true)
    setError(null)
    
    try {
      const sampleProviders = [
        {
          full_name: 'Dr. Sarah Johnson',
          npi_number: '1234567890',
          email: 'sarah.johnson@example.com',
          phone: '(555) 123-4567',
          specialties: ['Cardiology', 'Internal Medicine'],
        },
        {
          full_name: 'Dr. Michael Chen',
          npi_number: '2345678901',
          email: 'michael.chen@example.com',
          phone: '(555) 234-5678',
          specialties: ['Neurology', 'Sleep Medicine'],
        },
        {
          full_name: 'Dr. Amanda Smith',
          npi_number: '3456789012',
          email: 'amanda.smith@example.com',
          phone: '(555) 345-6789',
          specialties: ['Pediatrics', 'Adolescent Medicine'],
        },
        {
          full_name: 'Dr. James Williams',
          npi_number: '4567890123',
          email: 'james.williams@example.com',
          phone: '(555) 456-7890',
          specialties: ['Orthopedics', 'Sports Medicine'],
        },
        {
          full_name: 'Dr. Emily Davis',
          npi_number: '5678901234',
          email: 'emily.davis@example.com',
          phone: '(555) 567-8901',
          specialties: ['Dermatology', 'Cosmetic Dermatology'],
        },
        {
          full_name: 'Dr. Robert Brown',
          npi_number: '6789012345',
          email: 'robert.brown@example.com',
          phone: '(555) 678-9012',
          specialties: ['Family Medicine', 'Geriatrics'],
        },
      ]

      const { data, error } = await supabase
        .from('providers')
        .insert(sampleProviders)
        .select()

      if (error) throw error
      
      if (data) {
        setProviders(data)
        alert(`✅ Added ${data.length} sample providers! You can now create enrollments.`)
      }
    } catch (error: any) {
      console.error('Error adding providers:', error)
      setError(error.message || 'Failed to add sample providers')
    } finally {
      setIsAddingSample(false)
    }
  }

  const filteredProviders = providers.filter(provider =>
    provider.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    provider.npi_number.includes(searchTerm) ||
    provider.specialties?.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Providers</h1>
          <p className="text-muted-foreground">Manage physician profiles and credentials</p>
        </div>
        <div className="flex space-x-2">
          {providers.length === 0 && !initialLoading && (
            <Button 
              variant="outline" 
              onClick={addSampleProviders}
              disabled={isAddingSample}
            >
              {isAddingSample ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Load Sample Providers
                </>
              )}
            </Button>
          )}
          <Button>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Provider
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
          <button 
            onClick={fetchProviders}
            className="ml-auto text-sm font-medium text-red-700 hover:text-red-900 underline"
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search providers by name or NPI..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                disabled={providers.length === 0}
              />
            </div>
            {providers.length > 0 && (
              <Button variant="outline" size="sm">
                Filter
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>
              {providers.length > 0 ? `${providers.length} Providers` : 'Providers'}
            </span>
            {providers.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">
                {filteredProviders.length} shown
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {initialLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : providers.length === 0 ? (
            <div className="text-center py-12">
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-blue-50 p-4">
                  <UserPlus className="h-12 w-12 text-blue-600" />
                </div>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Providers Found
              </h3>
              <p className="text-gray-500 max-w-sm mx-auto mb-6">
                You need at least one provider before you can create enrollments. 
                Click "Load Sample Providers" to get started with demo data, or add a provider manually.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button 
                  onClick={addSampleProviders}
                  disabled={isAddingSample}
                  variant="outline"
                >
                  {isAddingSample ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Adding Sample Providers...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Load Sample Providers
                    </>
                  )}
                </Button>
                <Button>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add Provider Manually
                </Button>
              </div>
            </div>
          ) : filteredProviders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No providers match your search.</p>
              <p className="text-sm">Try adjusting your search terms.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Specialty</TableHead>
                  <TableHead>NPI</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProviders.map((provider) => (
                  <TableRow key={provider.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{provider.full_name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {provider.specialties?.map((spec, idx) => (
                          <span 
                            key={idx}
                            className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{provider.npi_number}</TableCell>
                    <TableCell className="text-sm">{provider.email}</TableCell>
                    <TableCell className="text-sm">{provider.phone}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="sm">
                        View
                      </Button>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}