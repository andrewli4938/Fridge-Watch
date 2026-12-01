import { Menu } from '@base-ui/react/menu'
import { CircleUserRound, LogOut } from 'lucide-react'

import { Button } from '@/components/ui/Button'

interface AccountMenuProps {
  onLogout: () => void
}

// The top-bar "Account" button. Its menu holds Log out, so the bar stays uncluttered on phones.
// Base UI handles the menu roles, focus, and closing on Escape or a tap outside.
export function AccountMenu({ onLogout }: AccountMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger render={<Button variant="outline" className="h-11 px-3" />}>
        <CircleUserRound aria-hidden="true" />
        Account
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end" className="z-50">
          <Menu.Popup className="min-w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.Item
              onClick={onLogout}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm outline-none select-none transition-colors hover:bg-muted focus-visible:bg-muted active:bg-muted data-highlighted:bg-muted"
            >
              <LogOut aria-hidden="true" className="size-4" />
              Log out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
