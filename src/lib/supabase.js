import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ctegkdiqzagubczjkgrh.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0ZWdrZGlxemFndWJjemprZ3JoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQyMjUyOTUsImV4cCI6MjA2OTgwMTI5NX0.-swmAeMu_yhyY_CLB7UApbPPU5EzdoqOH9M44eyNSYU'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)