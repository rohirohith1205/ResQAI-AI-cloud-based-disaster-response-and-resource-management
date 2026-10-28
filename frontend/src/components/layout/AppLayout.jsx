import { Sidebar } from "./Sidebar"
import { Header } from "./Header"

/**
 * Shared layout wrapper for all authenticated pages.
 * Renders the UI-design sidebar + topbar, with children in the main content area.
 */
export default function AppLayout({ title, subtitle, children, pendingCount = 0 }) {
  return (
    <div className="shell">
      <Sidebar pendingCount={pendingCount} />
      <main>
        <Header title={title} subtitle={subtitle} />
        <div className="content">
          {children}
        </div>
      </main>
    </div>
  )
}
