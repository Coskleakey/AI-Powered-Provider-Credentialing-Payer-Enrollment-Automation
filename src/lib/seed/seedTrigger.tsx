// src/lib/seed/SeedTrigger.tsx
'use client'

import { useEffect } from 'react'
import { useAuth } from '@/lib/auth/AuthContext'
import { seedDemoData } from './seedData'
import { supabase } from '@/lib/supabase/client'

export function SeedTrigger({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()

  useEffect(() => {
    async function triggerSeed() {
      if (isLoading || !user) return

      console.log('Checking seeding for user ID:', user.id)
      
      try {
        const { data, error } = await supabase
          .from('providers')
          .select('id')
          .eq('user_id', user.id)
          .limit(1)

        if (error) {
          console.error('Error checking providers:', error)
          return
        }

        if (!data || data.length === 0) {
          console.log('No providers found. Starting data seed...')
          await seedDemoData(user.id)
          window.location.reload()
        } else {
          console.log('Providers exist. Skipping seed.')
        }
      } catch (error) {
        console.error('Seed trigger error:', error)
      }
    }

    triggerSeed()
  }, [user, isLoading])

  return <>{children}</>
}
