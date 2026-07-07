'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table'
import { NewEnrollmentModal } from '@/components/dashboard/NewEnrollmentModal'
import { EnrollmentDetailDrawer } from '@/components/dashboard/EnrollmentDetailDrawer'
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  FileText, 
  Users, 
  Plus,
  Calendar,
  TrendingUp
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'

interface Enrollment {
  id: string
  provider_name: string
  payer_name: string
  status: 'draft' | 'submitted' | 'in-review' | 'approved' | 'rejected' | 'action-required'
  submitted_date: string
  days_elapsed: number
  created_at: string
}

export default function DashboardPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalProviders: 0,
    activeEnrollments: 0,
    expiringCredentials: 0,
    pendingTasks: 0,
  })

  // Calculate days elapsed between two dates
  const calculateDaysElapsed = (dateString: string): number => {
    const submitted = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - submitted.getTime())
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  }

  // Fetch enrollments and calculate days
  const fetchEnrollments = async () => {
    setLoading(true)
    try {
      // Fetch enrollments with provider and payer info
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          id,
          status,
          notes,
          created_at,
          providers (
            full_name,
            npi_number
          ),
          payers (
            name,
            type
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Transform data with calculated days
      const enrichedEnrollments = data?.map((enrollment: any) => {
        const submittedDate = enrollment.created_at
        const daysElapsed = calculateDaysElapsed(submittedDate)
        
        return {
          id: enrollment.id,
          provider_name: enrollment.providers?.full_name || 'Unknown Provider',
          payer_name: enrollment.payers?.name || 'Unknown Payer',
          status: enrollment.status || 'draft',
          submitted_date: new Date(submittedDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          }),
          days_elapsed: daysElapsed,
          created_at: submittedDate,
        }
      }) || []

      setEnrollments(enrichedEnrollments)

      // Update stats
      const totalEnrollments = enrichedEnrollments.length
      const active = enrichedEnrollments.filter(e => 
        e.status === 'submitted' || e.status === 'in-review'
      ).length
      
      setStats({
        totalProviders: 24, // This would come from a separate query
        activeEnrollments: active,
        expiringCredentials: 3, // This would come from a separate query
        pendingTasks: active + 5, // Combined active + overdue
      })

    } catch (error) {
      console.error('Error fetching enrollments:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEnrollments()
  }, [refreshKey])

  const handleViewEnrollment = (enrollment: Enrollment) => {
    setSelectedEnrollment(enrollment)
    setIsDrawerOpen(true)
  }

  const handleEnrollmentSuccess = () => {
    setRefreshKey(prev => prev + 1)
  }

  // Status badge component
  const StatusBadge = ({ status, daysElapsed }: { status: string, daysElapsed: number }) => {
    const statusConfig = {
      'approved': {
        icon: CheckCircle,
        className: 'bg-green-100 text-green-700',
        label: 'Approved'
      },
      'in-review': {
        icon: Clock,
        className: 'bg-blue-100 text-blue-700',
        label: 'In Review'
      },
      'submitted': {
        icon: Clock,
        className: 'bg-yellow-100 text-yellow-700',
        label: 'Submitted'
      },
      'action-required': {
        icon: AlertCircle,
        className: 'bg-red-100 text-red-700',
        label: 'Action Required'
      },
      'rejected': {
        icon: AlertCircle,
        className: 'bg-red-100 text-red-700',
        label: 'Rejected'
      },
      'draft': {
        icon: FileText,
        className: 'bg-gray-100 text-gray-700',
        label: 'Draft'
      }
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['draft']
    const Icon = config.icon

    // Determine days elapsed display
    let daysDisplay = null
    if (status !== 'approved' && status !== 'rejected' && daysElapsed > 0) {
      const isUrgent = daysElapsed > 30
      daysDisplay = (
        <span className={`ml-1 text-xs ${isUrgent ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
          ({daysElapsed}d {isUrgent && '⚠️'})
        </span>
      )
    }

    return (
      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${config.className}`}>
        <Icon className="mr-1 h-3 w-3" />
        {config.label}
        {daysDisplay}
      </span>
    )
  }

  // Stat cards with dynamic data
  const statCards = [
    {
      title: 'Total Providers',
      value: stats.totalProviders,
      icon: Users,
      change: '+4 this month',
      color: 'text-blue-600',
    },
    {
      title: 'Active Enrollments',
      value: stats.activeEnrollments,
      icon: FileText,
      change: `${stats.activeEnrollments} in review`,
      color: 'text-green-600',
    },
    {
      title: 'Expiring Credentials',
      value: stats.expiringCredentials,
      icon: AlertCircle,
      change: 'Action required',
      color: 'text-red-600',
    },
    {
      title: 'Pending Tasks',
      value: stats.pendingTasks,
      icon: Clock,
      change: '5 overdue',
      color: 'text-yellow-600',
    },
  ]

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your credentialing operations</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="shadow-lg hover:shadow-xl transition-shadow">
          <Plus className="mr-2 h-4 w-4" />
          New Enrollment
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{stat.change}</p>
                  </div>
                  <div className={`${stat.color} bg-opacity-10 p-2 rounded-full`}>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Recent Enrollments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center">
              <Calendar className="mr-2 h-5 w-5 text-muted-foreground" />
              Recent Enrollments
            </span>
            <Button variant="outline" size="sm">
              View All
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : enrollments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
              <p>No enrollments yet</p>
              <p className="text-sm">Click "New Enrollment" to get started</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Provider</TableHead>
                  <TableHead>Payer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollments.map((enrollment) => (
                  <TableRow key={enrollment.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{enrollment.provider_name}</TableCell>
                    <TableCell>{enrollment.payer_name}</TableCell>
                    <TableCell>
                      <StatusBadge 
                        status={enrollment.status} 
                        daysElapsed={enrollment.days_elapsed} 
                      />
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{enrollment.submitted_date}</div>
                      {enrollment.status !== 'approved' && enrollment.days_elapsed > 0 && (
                        <div className={`text-xs mt-1 flex items-center ${
                          enrollment.days_elapsed > 30 ? 'text-red-600' : 'text-gray-500'
                        }`}>
                          <TrendingUp className={`h-3 w-3 mr-1 ${
                            enrollment.days_elapsed > 30 ? 'text-red-600' : 'text-gray-400'
                          }`} />
                          {enrollment.days_elapsed} days elapsed
                        </div>
                      )}
                      {enrollment.status === 'approved' && (
                        <div className="text-xs text-green-600 mt-1 flex items-center">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Completed in {enrollment.days_elapsed} days
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleViewEnrollment(enrollment)}
                      >
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Activity Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Activity className="mr-2 h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {enrollments.slice(0, 4).map((enrollment, index) => (
              <div key={index} className="flex items-start space-x-3">
                <div className={`relative flex h-8 w-8 items-center justify-center rounded-full ${
                  enrollment.status === 'approved' 
                    ? 'bg-green-100 text-green-700'
                    : enrollment.status === 'in-review'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {enrollment.status === 'approved' ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : enrollment.status === 'in-review' ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <Activity className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm">
                    <span className="font-medium">{enrollment.provider_name}</span> enrollment with {enrollment.payer_name} was 
                    <span className={`font-medium ${
                      enrollment.status === 'approved' 
                        ? 'text-green-600' 
                        : enrollment.status === 'in-review'
                        ? 'text-blue-600'
                        : 'text-yellow-600'
                    }`}>
                      {' '}{enrollment.status.replace('-', ' ')}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {enrollment.days_elapsed} days ago
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Modals and Drawers */}
      <NewEnrollmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleEnrollmentSuccess}
      />

      <EnrollmentDetailDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        enrollment={selectedEnrollment}
      />
    </div>
  )
}