'use client'

import { useEffect, useState } from 'react'
import { X, CheckCircle, Clock, AlertCircle, FileText, Activity, Shield, Cpu, Zap, Database } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

interface Enrollment {
  id: string
  provider_name: string
  payer_name: string
  status: string
  submitted_date: string
  days_elapsed: number
}

interface AutomationLog {
  id: string
  timestamp: string
  icon: React.ReactNode
  message: string
  type: 'success' | 'info' | 'warning' | 'error'
}

interface EnrollmentDetailDrawerProps {
  isOpen: boolean
  onClose: () => void
  enrollment: Enrollment | null
}

export function EnrollmentDetailDrawer({ isOpen, onClose, enrollment }: EnrollmentDetailDrawerProps) {
  const [automationLogs, setAutomationLogs] = useState<AutomationLog[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Generate automation logs when enrollment is selected
  useEffect(() => {
    if (enrollment && isOpen) {
      setIsLoading(true)
      
      // Simulate automation history generation
      setTimeout(() => {
        const logs = generateAutomationLogs(enrollment)
        setAutomationLogs(logs)
        setIsLoading(false)
      }, 500)
    }
  }, [enrollment, isOpen])

  const generateAutomationLogs = (enrollment: Enrollment): AutomationLog[] => {
    const now = new Date()
    const baseTime = new Date()
    baseTime.setHours(baseTime.getHours() - 2)

    // Create timestamps for the logs
    const t1 = new Date(baseTime)
    t1.setMinutes(t1.getMinutes() - 45)
    
    const t2 = new Date(baseTime)
    t2.setMinutes(t2.getMinutes() - 30)
    
    const t3 = new Date(baseTime)
    t3.setMinutes(t3.getMinutes() - 15)
    
    const t4 = new Date(baseTime)
    t4.setMinutes(t4.getMinutes() - 5)
    
    const t5 = new Date(baseTime)

    const logs: AutomationLog[] = [
      {
        id: '1',
        timestamp: t1.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <Cpu className="h-4 w-4" />,
        message: `🤖 [Automation Node] Interrogated ${enrollment.payer_name} Portal endpoint - Status: ONLINE, Session validated.`,
        type: 'success',
      },
      {
        id: '2',
        timestamp: t2.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <Shield className="h-4 w-4" />,
        message: '🔒 [Shield of Compliance] Field-level verification complete. Audit entry logged. Integrity hash: a3f8b9c2d1e4',
        type: 'info',
      },
      {
        id: '3',
        timestamp: t3.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <Database className="h-4 w-4" />,
        message: `🧠 [Portal Memory] Detected layout update on ${enrollment.payer_name} interface → Dynamic configuration match applied. Edge case #${Math.floor(Math.random() * 100)} resolved.`,
        type: 'warning',
      },
      {
        id: '4',
        timestamp: t4.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <Zap className="h-4 w-4" />,
        message: `⚡ [Execution Engine] Provider ${enrollment.provider_name} data validated against ${enrollment.payer_name} requirements - 12/12 fields matched.`,
        type: 'success',
      },
      {
        id: '5',
        timestamp: t5.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <Activity className="h-4 w-4" />,
        message: `📋 [Document Pipeline] Form ${enrollment.payer_name}_Credentialing_v4.pdf generated and queued for submission.`,
        type: 'info',
      },
    ]

    // If status is approved, add approval log
    if (enrollment.status === 'approved') {
      const t6 = new Date()
      t6.setMinutes(t6.getMinutes() - 1)
      logs.push({
        id: '6',
        timestamp: t6.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <CheckCircle className="h-4 w-4" />,
        message: `✅ [Approval Gateway] ${enrollment.payer_name} approval received. Automated confirmation sent.`,
        type: 'success',
      })
    }

    // If status is action-required, add action log
    if (enrollment.status === 'action-required') {
      const t6 = new Date()
      t6.setMinutes(t6.getMinutes() - 2)
      logs.push({
        id: '6',
        timestamp: t6.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        icon: <AlertCircle className="h-4 w-4" />,
        message: `⚠️ [Action Required] ${enrollment.payer_name} requested additional documentation. Automated notification sent to provider.`,
        type: 'error',
      })
    }

    return logs
  }

  const getStatusColor = (type: 'success' | 'info' | 'warning' | 'error') => {
    switch (type) {
      case 'success':
        return 'border-green-500 bg-green-50'
      case 'info':
        return 'border-blue-500 bg-blue-50'
      case 'warning':
        return 'border-yellow-500 bg-yellow-50'
      case 'error':
        return 'border-red-500 bg-red-50'
      default:
        return 'border-gray-500 bg-gray-50'
    }
  }

  const getStatusIcon = (type: 'success' | 'info' | 'warning' | 'error') => {
    switch (type) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'info':
        return <Activity className="h-4 w-4 text-blue-600" />
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      default:
        return <Activity className="h-4 w-4 text-gray-600" />
    }
  }

  if (!isOpen || !enrollment) return null

  return (
    <div className="fixed inset-0 bg-black/50 z-50">
      <div className="absolute right-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Enrollment Details
            </h2>
            <p className="text-sm text-gray-500">
              {enrollment.provider_name} · {enrollment.payer_name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-gray-100 transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="h-[calc(100vh-73px)] overflow-y-auto p-6 space-y-6">
          {/* Enrollment Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Status</p>
              <p className="font-medium capitalize mt-1">
                {enrollment.status.replace('-', ' ')}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Days Elapsed</p>
              <p className="font-medium mt-1">
                {enrollment.days_elapsed} days
                {enrollment.days_elapsed > 30 && (
                  <span className="ml-2 text-xs text-red-600">⚠️ Overdue</span>
                )}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Submitted</p>
              <p className="font-medium mt-1">{enrollment.submitted_date}</p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Enrollment ID</p>
              <p className="font-mono text-xs mt-1">{enrollment.id.slice(0, 12)}...</p>
            </div>
          </div>

          {/* Automation Activity History */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center">
                  <Activity className="h-4 w-4 mr-2 text-blue-600" />
                  Automated Action History
                </h3>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  {automationLogs.length} events
                </span>
              </div>

              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="space-y-3">
                  {automationLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`flex items-start space-x-3 rounded-lg border-l-4 p-3 ${getStatusColor(log.type)}`}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {getStatusIcon(log.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-700 break-words">
                          {log.message}
                        </p>
                        <div className="flex items-center mt-1 space-x-2">
                          <span className="text-xs text-gray-500 font-mono">
                            {log.timestamp}
                          </span>
                          <span className="text-xs text-gray-300">|</span>
                          <span className="text-xs text-gray-400">
                            Node: automation-engine-{log.id}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>🔒 All actions audited and encrypted</span>
                  <span>⚡ Real-time automation status: Active</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Next Steps / Action Buttons */}
          <div className="space-y-2">
            {enrollment.status === 'action-required' && (
              <Button className="w-full">
                <AlertCircle className="mr-2 h-4 w-4" />
                Submit Additional Documentation
              </Button>
            )}
            <Button variant="outline" className="w-full">
              <FileText className="mr-2 h-4 w-4" />
              View All Documentation
            </Button>
            <Button variant="ghost" className="w-full">
              <Clock className="mr-2 h-4 w-4" />
              View Full Audit Trail
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}