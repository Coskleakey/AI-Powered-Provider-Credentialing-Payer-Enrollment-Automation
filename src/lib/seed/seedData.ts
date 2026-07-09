// src/lib/seed/seedData.ts
import { supabase } from '@/lib/supabase/client'

export async function seedDemoData(userId: string) {
  console.log('🌱 Starting demo data seeding for user:', userId)
  
  try {
    // Check if user already has providers
    const { data: existingProviders, error: checkError } = await supabase
      .from('providers')
      .select('id')
      .eq('user_id', userId)
      .limit(1)

    if (checkError) {
      console.error('Error checking providers:', checkError)
      return
    }

    // If providers exist, skip seeding
    if (existingProviders && existingProviders.length > 0) {
      console.log('✅ Providers already exist, skipping seed')
      return
    }

    console.log('🔄 Seeding demo providers and enrollments...')

    // 1. Insert 2 Mock Providers with 45-day old dates
    const { data: providers, error: providerError } = await supabase
      .from('providers')
      .insert([
        {
          user_id: userId,
          full_name: 'Dr. Sarah Johnson',
          npi_number: '1234567890',
          email: 'sarah.johnson@example.com',
          phone: '(555) 123-4567',
          specialties: ['Cardiology', 'Internal Medicine'],
          created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          user_id: userId,
          full_name: 'Dr. Michael Chen',
          npi_number: '2345678901',
          email: 'michael.chen@example.com',
          phone: '(555) 234-5678',
          specialties: ['Neurology', 'Sleep Medicine'],
          created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
        },
      ])
      .select()

    if (providerError) {
      console.error('Error seeding providers:', providerError)
      return
    }

    console.log('✅ Seeded 2 providers')

    if (!providers || providers.length === 0) {
      console.error('No providers returned from insert')
      return
    }

    // 2. Get payer IDs
    const { data: payers, error: payerError } = await supabase
      .from('payers')
      .select('id, name')
      .in('name', ['Medicare', 'UnitedHealthcare'])

    if (payerError) {
      console.error('Error fetching payers:', payerError)
      return
    }

    if (!payers || payers.length === 0) {
      console.error('No payers found. Please seed payers first.')
      return
    }

    // 3. Insert 2 Mock Enrollments with 45-day old dates
    const enrollmentsData = [
      {
        provider_id: providers[0].id,
        user_id: userId,
        payer_id: payers.find(p => p.name === 'Medicare')?.id,
        status: 'in-review',
        notes: 'Initial enrollment - awaiting credential verification',
        created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        provider_id: providers[1].id,
        user_id: userId,
        payer_id: payers.find(p => p.name === 'UnitedHealthcare')?.id,
        status: 'action-required',
        notes: 'Additional documentation required for DEA registration',
        created_at: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ]

    const { data: enrollments, error: enrollmentError } = await supabase
      .from('enrollments')
      .insert(enrollmentsData)
      .select()

    if (enrollmentError) {
      console.error('Error seeding enrollments:', enrollmentError)
      return
    }

    console.log('✅ Seeded 2 enrollments')

    // 4. Add milestones for the enrollments
    if (enrollments && enrollments.length > 0) {
      const milestonesData = [
        {
          enrollment_id: enrollments[0].id,
          title: 'Application Submitted',
          description: 'Enrollment application submitted to Medicare',
          status: 'completed',
          completed_at: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          enrollment_id: enrollments[0].id,
          title: 'Credential Review',
          description: 'Medicare reviewing provider credentials',
          status: 'in-progress',
          completed_at: null,
        },
        {
          enrollment_id: enrollments[1].id,
          title: 'Application Submitted',
          description: 'Enrollment application submitted to UnitedHealthcare',
          status: 'completed',
          completed_at: new Date(Date.now() - 38 * 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          enrollment_id: enrollments[1].id,
          title: 'Action Required',
          description: 'DEA registration needs renewal - provider notified',
          status: 'pending',
          completed_at: null,
        },
      ]

      const { error: milestoneError } = await supabase
        .from('enrollment_milestones')
        .insert(milestonesData)

      if (milestoneError) {
        console.error('Error seeding milestones:', milestoneError)
      } else {
        console.log('✅ Seeded milestones')
      }
    }

    console.log('🎉 Demo data seeding complete!')
    
    // Return the seeded data for the UI
    return {
      providers: providers,
      enrollments: enrollments,
    }

  } catch (error) {
    console.error('❌ Seed failed:', error)
  }
}