'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/auth/AuthProvider'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'

type User = {
  id: string
  email: string
  name: string
  image?: string
  role: 'user' | 'admin' | 'super-admin'
  lastLogin: string
}

export default function UsersPage() {
  const router = useRouter()
  const { data: session, status } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'loading') return

    const role = (session?.user as any)?.role
    if (!role || role !== 'super-admin') {
      router.replace('/dashboard')
      return
    }

    fetch('/api/users')
      .then(res => {
        if (!res.ok) throw new Error('Unauthorized')
        return res.json()
      })
      .then((data: User[]) => setUsers(data))
      .catch(() => router.replace('/dashboard'))
      .finally(() => setLoading(false))
  }, [status, session, router])

  const updateUserRole = async (email: string, role: string) => {
    try {
      const res = await fetch(
        `/api/users?email=${encodeURIComponent(email)}&role=${role}`,
        { method: 'PUT' }
      )
      if (res.ok) {
        setUsers(prev =>
          prev.map(u => u.email === email ? { ...u, role: role as User['role'] } : u)
        )
        toast.success('Role updated successfully')
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to update role')
      }
    } catch {
      toast.error('Failed to update role')
    }
  }

  const removeUser = async (email: string) => {
    try {
      const res = await fetch(
        `/api/users?email=${encodeURIComponent(email)}`,
        { method: 'DELETE' }
      )
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.email !== email))
        toast.success('User removed')
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to remove user')
      }
    } catch {
      toast.error('Failed to remove user')
    }
  }

  const roleBadgeVariant = (role: string) => {
    if (role === 'super-admin') return 'default' as const
    if (role === 'admin') return 'secondary' as const
    return 'outline' as const
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">User Management</h2>
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">User Management</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {users.length} registered {users.length === 1 ? 'user' : 'users'} — promote or demote user roles below.
        </p>
      </div>

      <div className="grid gap-4">
        {users.map((user) => (
          <Card key={user.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden shrink-0">
                  {user.image ? (
                    <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-medium">{user.name?.charAt(0)?.toUpperCase() || '?'}</span>
                  )}
                </div>
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <p className="text-xs text-muted-foreground">
                    Last login: {new Date(user.lastLogin).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant={roleBadgeVariant(user.role)}>
                  {user.role}
                </Badge>

                {user.role !== 'super-admin' ? (
                  <>
                    <Select
                      value={user.role}
                      onValueChange={(value) => updateUserRole(user.email, value)}
                    >
                      <SelectTrigger className="w-28">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                      onClick={() => removeUser(user.email)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground italic pr-1">Protected</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {users.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No users have signed in yet.
          </div>
        )}
      </div>
    </div>
  )
}
