import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'
import fs from 'fs'
import path from 'path'

const usersPath = path.join(process.cwd(), 'lib/data/users.json')

function loadUsersFromFile(): any[] {
  try {
    return JSON.parse(fs.readFileSync(usersPath, 'utf-8'))
  } catch {
    return []
  }
}

function saveUsersToFile(users: any[]) {
  try {
    fs.writeFileSync(usersPath, JSON.stringify(users, null, 2))
  } catch (err) {
    console.error('Failed to save users:', err)
  }
}

function resolveInitialRole(email: string): string {
  const superAdmins = (process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAILS || '')
    .split(',').filter(Boolean).map(e => e.trim())
  if (superAdmins.includes(email.trim())) return 'super-admin'

  const admins = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || '')
    .split(',').filter(Boolean).map(e => e.trim())
  if (admins.includes(email.trim())) return 'admin'

  return 'user'
}

function upsertUserAndGetRole(email: string, name: string, image?: string): string {
  const users = loadUsersFromFile()
  const existing = users.find((u: any) => u.email === email)

  if (existing) {
    const updated = users.map((u: any) =>
      u.email === email
        ? { ...u, name, image, lastLogin: new Date().toISOString() }
        : u
    )
    saveUsersToFile(updated)
    return existing.role
  }

  const role = resolveInitialRole(email)
  const newUser = {
    id: crypto.randomUUID(),
    email,
    name,
    image,
    role,
    lastLogin: new Date().toISOString(),
  }
  users.push(newUser)
  saveUsersToFile(users)
  return role
}

function getCurrentRole(email: string): string {
  const users = loadUsersFromFile()
  const user = users.find((u: any) => u.email === email)
  return user?.role || resolveInitialRole(email)
}

const config = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      authorization: {
        params: { prompt: 'select_account' },
      },
    }),
  ],
  callbacks: {
    async signIn({ profile }: any) {
      if (!profile?.email?.endsWith('@vunetsystems.com')) return false
      upsertUserAndGetRole(
        profile.email,
        profile.name || '',
        profile.picture || profile.image || ''
      )
      return true
    },
    async jwt({ token, profile }: any) {
      if (profile) {
        token.name = profile.name
        token.email = profile.email
        token.image = profile.picture || profile.image
      }
      if (token.email) {
        token.role = getCurrentRole(token.email as string)
      }
      return token
    },
    async session({ session, token }: any) {
      if (token) {
        session.user.name = token.name
        session.user.email = token.email
        session.user.image = token.image
        session.user.role = token.role
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
}

const handler = NextAuth(config)
export { handler as GET, handler as POST }

declare module 'next-auth' {
  interface Session {
    user: {
      name?: string | null
      email?: string | null
      image?: string | null
      role?: string | null
    }
  }
}
