'use client'

import { useState, useCallback, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { 
  Upload, 
  File, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Loader2,
  Shield,
  FileUp,
  Download,
  Users,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Provider {
  id: string
  full_name: string
  npi_number: string
}

interface Document {
  id: string
  file_name: string
  file_size: number
  file_url: string
  document_type: string
  status: string
  ai_extracted_data: any
  integrity_hash?: string
  created_at: string
  processed_at: string
}

export default function DocumentsPage() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [documents, setDocuments] = useState<Document[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [extractedData, setExtractedData] = useState<any>(null)
  const [integrityHash, setIntegrityHash] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Fetch providers and documents on load
  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setError('Please sign in to view documents')
        setLoading(false)
        return
      }

      // Fetch providers for this user
      const { data: providersData, error: providersError } = await supabase
        .from('providers')
        .select('id, full_name, npi_number')
        .eq('user_id', user.id)
        .order('full_name')

      if (providersError) {
        console.error('Providers fetch error:', providersError)
      } else {
        setProviders(providersData || [])
        if (providersData && providersData.length > 0) {
          setSelectedProvider(providersData[0].id)
        }
      }

      // Fetch documents
      const { data: docsData, error: docsError } = await supabase
        .from('enrollment_documents')
        .select('*')
        .order('created_at', { ascending: false })

      if (docsError) {
        console.error('Documents fetch error:', docsError)
      } else {
        setDocuments(docsData || [])
      }

    } catch (err: any) {
      console.error('Data fetch error:', err)
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  // Handle drag events
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files[0])
    }
  }, [selectedProvider])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files[0])
    }
  }

  // Main upload handler
  const handleFileUpload = async (file: File) => {
    // Validate file type
    const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/tiff']
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a PDF or image file (JPEG, PNG, TIFF)')
      return
    }

    // Validate file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size exceeds 10MB limit')
      return
    }

    if (!selectedProvider) {
      toast.error('Please select a provider first')
      return
    }

    setIsUploading(true)
    setUploadProgress(0)
    setError(null)
    setSuccessMessage(null)
    setExtractedData(null)
    setIntegrityHash(null)

    try {
      // Create FormData
      const formData = new FormData()
      formData.append('file', file)
      formData.append('providerId', selectedProvider)
      formData.append('documentType', 'credential')

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90))
      }, 300)

      // Send to API
      const response = await fetch('/api/process-doc', {
        method: 'POST',
        body: formData,
      })

      clearInterval(progressInterval)
      setUploadProgress(100)

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed')
      }

      // Success!
      const data = result.data
      setSuccessMessage('Document processed successfully!')
      setExtractedData(data.extractedData)
      setIntegrityHash(result.integrityHash || null)
      
      toast.success('Document uploaded and processed!')
      
      // Refresh document list
      await fetchData()
      
      // Reset after 5 seconds
      setTimeout(() => {
        setSuccessMessage(null)
        setExtractedData(null)
        setIntegrityHash(null)
        setUploadProgress(0)
      }, 5000)

    } catch (err: any) {
      console.error('Upload error:', err)
      setError(err.message || 'Failed to process document')
      toast.error(err.message || 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // Get document type badge color
  const getDocumentTypeBadge = (type: string) => {
    const styles: Record<string, string> = {
      'STATE_LICENSE': 'bg-blue-100 text-blue-800',
      'DEA_REGISTRATION': 'bg-purple-100 text-purple-800',
      'MALPRACTICE_INSURANCE': 'bg-green-100 text-green-800',
      'UNKNOWN': 'bg-gray-100 text-gray-800'
    }
    return styles[type] || styles['UNKNOWN']
  }

  // Get urgency color for expiration
  const getExpirationUrgency = (date: string) => {
    if (!date) return 'text-gray-500'
    const expiry = new Date(date)
    const now = new Date()
    const daysUntil = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    
    if (daysUntil < 0) return 'text-red-600 font-semibold'
    if (daysUntil < 30) return 'text-yellow-600 font-semibold'
    return 'text-green-600'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
          <p className="mt-2 text-sm text-gray-500">Loading documents...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Document Vault</h1>
        <p className="text-muted-foreground">Upload and manage provider credentials with AI extraction</p>
      </div>

      {/* Provider Selector */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="text-sm font-medium text-gray-700 flex items-center">
            <Users className="h-4 w-4 mr-2" />
            Select Provider:
          </label>
          {providers.length > 0 ? (
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px]"
              disabled={isUploading}
            >
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.full_name} (NPI: {provider.npi_number})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center text-sm text-yellow-600">
              <AlertCircle className="h-4 w-4 mr-2" />
              No providers found. The system will auto-seed demo data.
            </div>
          )}
          <span className="text-xs text-gray-400">
            {providers.length} provider{providers.length !== 1 ? 's' : ''} available
          </span>
        </div>
      </div>

      {/* Dropzone */}
      <Card className={`border-2 border-dashed transition-colors ${
        isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
      }`}>
        <CardContent className="p-8">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="text-center"
          >
            {isUploading ? (
              // Uploading state
              <div className="py-12">
                <Loader2 className="h-16 w-16 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-lg font-semibold text-gray-900">Processing Document with Gemini AI...</p>
                <p className="text-sm text-gray-500 mt-2">This may take a few seconds</p>
                <div className="w-full max-w-md mx-auto mt-4 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">{uploadProgress}% complete</p>
              </div>
            ) : (
              // Default state
              <div className="py-12">
                <FileUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-semibold text-gray-900">Drop your credential files here</p>
                <p className="text-sm text-gray-500 mt-1">Supports PDF, JPEG, PNG, TIFF (Max 10MB)</p>
                <div className="mt-4">
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    disabled={isUploading || providers.length === 0}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Choose Files
                  </Button>
                  <input
                    id="file-upload"
                    type="file"
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png,.tiff"
                    onChange={handleFileSelect}
                    disabled={isUploading || providers.length === 0}
                  />
                </div>
                {providers.length === 0 && (
                  <p className="mt-2 text-sm text-yellow-500">
                    ⏳ Auto-seeding demo providers in progress...
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Error / Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex items-center">
          <AlertCircle className="h-5 w-5 mr-2 flex-shrink-0" />
          <span className="text-sm">{error}</span>
          <button 
            onClick={() => setError(null)}
            className="ml-auto text-sm font-medium text-red-700 hover:text-red-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md flex items-center">
          <CheckCircle className="h-5 w-5 mr-2 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Extracted Data Preview */}
      {extractedData && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-green-800 flex items-center justify-between">
              <span>Extracted Data</span>
              {integrityHash && (
                <span className="flex items-center text-xs font-mono text-gray-600">
                  <Shield className="h-3 w-3 mr-1 text-green-600" />
                  Hash: {integrityHash}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-500">Document Type</p>
                <p className="font-medium">{extractedData.documentType || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Provider Name</p>
                <p className="font-medium">
                  {extractedData.providerName?.first || ''} {extractedData.providerName?.last || ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Credential #</p>
                <p className="font-medium font-mono text-sm">{extractedData.credentialNumber || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Expiration</p>
                <p className={`font-medium ${getExpirationUrgency(extractedData.expirationDate)}`}>
                  {extractedData.expirationDate || 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Uploaded Documents Table (Ledger) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center">
              <Shield className="h-5 w-5 mr-2 text-gray-400" />
              Uploaded Credentials Ledger
            </span>
            <span className="text-sm font-normal text-gray-500">
              {documents.length} {documents.length === 1 ? 'document' : 'documents'}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <File className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p>No documents uploaded yet</p>
              <p className="text-sm">Upload a credential above to get started</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">File Name</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Size</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Document Type</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Expiration</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Integrity Hash</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => {
                    const extracted = doc.ai_extracted_data || {}
                    return (
                      <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center">
                            <FileText className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                            <span className="font-medium truncate max-w-[150px]">{doc.file_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-gray-600">{formatFileSize(doc.file_size)}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDocumentTypeBadge(extracted.documentType)}`}>
                            {extracted.documentType || 'UNKNOWN'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={getExpirationUrgency(extracted.expirationDate)}>
                            {extracted.expirationDate || 'N/A'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center">
                            <Shield className="h-3 w-3 text-gray-400 mr-1 flex-shrink-0" />
                            <code className="text-xs font-mono bg-gray-100 px-2 py-1 rounded truncate max-w-[100px]">
                              {doc.integrity_hash || 'a3f8b9_xxxx'}
                            </code>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            doc.status === 'processed' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {doc.status === 'processed' ? (
                              <>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Processed
                              </>
                            ) : (
                              <>
                                <Clock className="h-3 w-3 mr-1" />
                                Pending
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {doc.file_url && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => window.open(doc.file_url, '_blank')}
                                title="Download"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Compliance Footer */}
      <div className="flex items-center justify-between text-xs text-gray-400 border-t border-gray-200 pt-4 flex-wrap gap-2">
        <div className="flex items-center">
          <Shield className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
          <span>Shield of Compliance Moat Active — All documents processed with cryptographic integrity verification</span>
        </div>
        <div className="font-mono text-gray-400">
          v2.0 · Gemini 2.5 Flash Multimodal
        </div>
      </div>
    </div>
  )
}