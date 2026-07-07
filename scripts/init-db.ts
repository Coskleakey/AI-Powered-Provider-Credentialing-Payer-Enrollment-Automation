import { getServiceRoleClient } from '../src/lib/supabase'
import fs from 'fs'
import path from 'path'

async function initializeDatabase() {
  const supabase = getServiceRoleClient()
  const migrationPath = path.join(__dirname, '../supabase/migrations/20260129000000_initial_schema.sql')
  const sql = fs.readFileSync(migrationPath, 'utf8')
  
  try {
    const { error } = await supabase.rpc('exec_sql', { sql })
    if (error) throw error
    console.log('✅ Database initialized successfully')
  } catch (error) {
    console.error('❌ Database initialization failed:', error)
    process.exit(1)
  }
}

initializeDatabase()