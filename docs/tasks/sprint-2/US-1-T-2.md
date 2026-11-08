US-1-T-2: Log out from the inventory view (story US-1, sprint 2, assignee Jennifer, 2h)

Description: Serves US-1 (Register, Log In, and Log Out). Adds a logout button accessible when the user is logged in that logs them out and returns them to the login screen. The backend auth token invalidation (if any), the login page form, and inventory list items are out of scope.

Specs

frontend/src/components/LogoutButton.tsx exports LogoutButton (named export) with props onLogout: () => void and optional className?: string.
It renders the shadcn Button from @/components/ui/Button with variant="outline" (or ghost) and accessible label "Log out" (using a LogOut icon from lucide-react with aria-hidden="true" or text "Log out").
Clicking the button calls onLogout().
App.tsx renders LogoutButton when isLoggedIn is true (e.g., in a top navigation header or above InventoryList), passing an onLogout callback that resets isLoggedIn to false and clears any saved authentication token.
When logged out, App.tsx renders the Login page instead of the inventory list.
Login.tsx, InventoryList.tsx, and InventoryRow.tsx are not modified.

Requirements

Follow guidelines/code-rules/code-style.md: named exports, camelCase, PascalCase components.
Use the existing Button from @/components/ui/Button. Do not edit frontend/src/components/ui/.
Only create LogoutButton.tsx and edit the wiring in App.tsx.
No new dependencies.

Acceptance criteria (verified manually, per the constitution)

1. When the user logs in, the "Log out" button is visible on the page.
2. Clicking "Log out" transitions the user immediately back to the login screen (showing <Login />).
3. Any active user session or token state in App.tsx is cleared upon logout.
4. Logging in again after logging out successfully re-renders the inventory list.
5. Component adheres to accessibility requirements (button has accessible name "Log out").

