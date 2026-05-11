import { create } from 'zustand'
import type { User, UserRole } from '../data/users'

let fs: any = null
let path: any = null

if (typeof window === 'undefined') {
  fs = require('fs')
  path = require('path')
}

const usersPath = typeof window === 'undefined'
  ? path.join(process.cwd(), 'lib/data/users.json')
  : null

function saveUsersToFile(users: User[]) {
  if (typeof window !== 'undefined' || !fs || !usersPath) return
  try {
    fs.writeFileSync(usersPath, JSON.stringify(users, null, 2))
  } catch (err) {
    console.error('Error saving users to file:', err)
  }
}

function loadUsersFromFile(): User[] {
  if (typeof window !== 'undefined' || !fs || !usersPath) return []
  try {
    const data = fs.readFileSync(usersPath, 'utf-8')
    return JSON.parse(data)
  } catch (err) {
    return []
  }
}

interface UserStore {
  users: User[]
  loaded: boolean
  loadUsers: () => Promise<void>
  getUserByEmail: (email: string) => User | undefined
  upsertUser: (email: string, name: string, image?: string) => User
  setUserRole: (email: string, role: UserRole) => void
  removeUser: (email: string) => void
}

export const useUserStore = create<UserStore>()((set, get) => ({
  users: typeof window === 'undefined' ? loadUsersFromFile() : [],
  loaded: typeof window === 'undefined',

  loadUsers: async () => {
    try {
      const res = await fetch('/api/users')
      const users: User[] = await res.json()
      set({ users, loaded: true })
    } catch (err) {
      console.error('Error loading users:', err)
    }
  },

  getUserByEmail: (email) => {
    return get().users.find(u => u.email === email)
  },

  upsertUser: (email, name, image) => {
    const newUser: User = {
      id: crypto.randomUUID(),
      email,
      name,
      image,
      role: 'user',
      lastLogin: new Date().toISOString(),
    }

    set((state) => {
      const existing = state.users.find(u => u.email === email)
      let newUsers: User[]
      
      if (existing) {
        newUsers = state.users.map(u =>
          u.email === email
            ? { ...u, name, image, lastLogin: newUser.lastLogin }
            : u
        )
      } else {
        newUsers = [...state.users, newUser]
      }
      
      saveUsersToFile(newUsers)
      return { users: newUsers }
    })

    return newUser
  },

  setUserRole: (email, role) => {
    set((state) => {
      const newUsers = state.users.map(u =>
        u.email === email ? { ...u, role } : u
      )
      saveUsersToFile(newUsers)
      fetch(`/api/users?email=${encodeURIComponent(email)}&role=${role}`, {
        method: 'PUT',
        credentials: 'include',
      }).catch(() => {})
      return { users: newUsers }
    })
  },

  removeUser: (email) => {
    set((state) => {
      const newUsers = state.users.filter(u => u.email !== email)
      saveUsersToFile(newUsers)
      return { users: newUsers }
    })
  },
}))