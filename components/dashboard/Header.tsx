'use client'

import { useState, useEffect } from 'react'
import { signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { Sun, Moon, Search, LogOut, User, Settings, Users, Shield } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useWebsiteStore } from '@/lib/store/websiteStore'

export function Header() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { data: session } = useSession()
  const searchQuery = useWebsiteStore((state) => state.searchQuery)
  const setSearch = useWebsiteStore((state) => state.setSearch)

  useEffect(() => {
    setMounted(true)
  }, [])

  const userName = session?.user?.name || ''
  const userEmail = session?.user?.email || ''
  const userImage = session?.user?.image || ''
  const userRole = (session?.user as any)?.role || ''

  const roleBadgeVariant = (role: string) => {
    if (role === 'super-admin') return 'default' as const
    if (role === 'admin') return 'secondary' as const
    return 'outline' as const
  }

  const roleLabel = (role: string) => {
    if (role === 'super-admin') return 'Super Admin'
    if (role === 'admin') return 'Admin'
    if (role === 'user') return 'User'
    return ''
  }

  if (!mounted) {
    return (
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center px-4">
          <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 animate-pulse" />
              <span className="font-semibold text-lg">Loading...</span>
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center px-4">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6" />
                <path d="M7 9l4-4 4 4" />
                <path d="M12 5v14" />
              </svg>
            </div>
            <span className="font-semibold text-lg hidden sm:inline">Internal Tools</span>
          </div>

          <div className="flex-1 max-w-md mx-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search websites..."
                value={searchQuery}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 bg-card border-border"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="relative"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={userImage} />
                    <AvatarFallback>
                      {userName ? (
                        <span className="text-xs font-medium">
                          {userName.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="flex items-center gap-2 p-2">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarImage src={userImage} />
                    <AvatarFallback>
                      {userName ? (
                        <span className="text-sm font-medium">
                          {userName.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-sm font-medium truncate">{userName}</span>
                    <span className="text-xs text-muted-foreground truncate">{userEmail}</span>
                    {userRole && (
                      <Badge
                        variant={roleBadgeVariant(userRole)}
                        className="w-fit mt-1 text-xs px-1.5 py-0"
                      >
                        {roleLabel(userRole)}
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="my-1 h-px bg-border" />
                <DropdownMenuItem className="cursor-pointer">
                  <Settings className="w-4 h-4 mr-2" />
                  Account Settings
                </DropdownMenuItem>
                {userRole === 'super-admin' && (
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link href="/admin/users" className="flex items-center">
                      <Users className="w-4 h-4 mr-2" />
                      User Management
                    </Link>
                  </DropdownMenuItem>
                )}
                {(userRole === 'admin' || userRole === 'super-admin') && (
                  <DropdownMenuItem className="cursor-pointer pointer-events-none text-muted-foreground text-xs">
                    <Shield className="w-4 h-4 mr-2" />
                    Role: {roleLabel(userRole)}
                  </DropdownMenuItem>
                )}
                <div className="my-1 h-px bg-border" />
                <DropdownMenuItem
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  className="text-red-600 focus:text-red-700 dark:text-red-400"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}
