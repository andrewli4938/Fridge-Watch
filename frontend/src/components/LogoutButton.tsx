import { LogOut } from 'lucide-react'

import { Button } from '@/components/ui/Button'

interface LogoutButtonProps {
  onLogout: () => void
  className?: string
}

export function LogoutButton({ onLogout, className }: LogoutButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      onClick={onLogout}
    >
      <LogOut aria-hidden="true" />
      <span>Log out</span>
    </Button>
  )
}

