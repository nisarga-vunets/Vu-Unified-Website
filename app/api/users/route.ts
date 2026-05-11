import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import fs from 'fs'
import path from 'path'
import type { User, UserRole } from '@/lib/data/users'

const usersPath = path.join(process.cwd(), 'lib/data/users.json')

function saveUsersToFile(users: User[]) {
  try {
    fs.writeFileSync(usersPath, JSON.stringify(users, null, 2))
  } catch (err) {
    console.error('Error saving users to file:', err)
  }
}

function loadUsersFromFile(): User[] {
  try {
    const data = fs.readFileSync(usersPath, 'utf-8')
    return JSON.parse(data)
  } catch {
    return []
  }
}

async function requireSuperAdmin(request: NextRequest): Promise<boolean> {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })
  return token?.role === 'super-admin'
}

export async function GET(request: NextRequest) {
  if (!(await requireSuperAdmin(request))) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 403 })
  }

  const users = loadUsersFromFile()
  return new Response(JSON.stringify(users), {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function POST(request: NextRequest) {
  if (!(await requireSuperAdmin(request))) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 403 })
  }

  const body = await request.json()
  const users = loadUsersFromFile()
  const newUser: User = {
    id: crypto.randomUUID(),
    email: body.email,
    name: body.name,
    image: body.image,
    role: body.role || 'user',
    lastLogin: new Date().toISOString(),
  }

  users.push(newUser)
  saveUsersToFile(users)

  return new Response(JSON.stringify(newUser), {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function PUT(request: NextRequest) {
  if (!(await requireSuperAdmin(request))) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')
  const role = searchParams.get('role') as UserRole

  if (!email || !role) {
    return new Response(JSON.stringify({ error: 'Email and role required' }), { status: 400 })
  }

  const validRoles: UserRole[] = ['user', 'admin', 'super-admin']
  if (!validRoles.includes(role)) {
    return new Response(JSON.stringify({ error: 'Invalid role' }), { status: 400 })
  }

  const users = loadUsersFromFile()
  const target = users.find((u: User) => u.email === email)
  if (!target) {
    return new Response(JSON.stringify({ error: 'User not found' }), { status: 404 })
  }

  if (target.role === 'super-admin') {
    return new Response(JSON.stringify({ error: 'Cannot change super-admin role' }), { status: 403 })
  }

  const updatedUsers = users.map((u: User) =>
    u.email === email ? { ...u, role } : u
  )
  saveUsersToFile(updatedUsers)

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function DELETE(request: NextRequest) {
  if (!(await requireSuperAdmin(request))) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const email = searchParams.get('email')

  if (!email) {
    return new Response(JSON.stringify({ error: 'Email required' }), { status: 400 })
  }

  const users = loadUsersFromFile()
  const target = users.find((u: User) => u.email === email)

  if (target?.role === 'super-admin') {
    return new Response(JSON.stringify({ error: 'Cannot remove super-admin' }), { status: 403 })
  }

  const updatedUsers = users.filter((u: User) => u.email !== email)
  saveUsersToFile(updatedUsers)

  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
}
