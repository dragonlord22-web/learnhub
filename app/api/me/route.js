import { json, needUser } from '@/lib/access'

export async function GET() {
  const { user, res } = await needUser()
  if (res) return res
  return json({ me: { id: user.id, name: user.name, role: user.role } })
}
