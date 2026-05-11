export type UserRole = 'user' | 'admin' | 'super-admin'

export type User = {
  id: string
  email: string
  name: string
  image?: string
  role: UserRole
  lastLogin: string
}

export const users: User[] = []