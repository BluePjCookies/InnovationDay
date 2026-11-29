import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data } = await supabase.from('entries').select('id, name').order('name')
  return Response.json(data ?? [])
}