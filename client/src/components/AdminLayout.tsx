import { NavLink, Outlet } from "react-router";

const linkBase = "rounded-sm px-3 py-2 text-sm transition-colors";

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <nav
        aria-label="Admin"
        className="flex flex-wrap items-center gap-2 border-b border-muted/20 bg-surface px-4 py-3"
      >
        <NavLink
          to="/admin/categories"
          className={({ isActive }) =>
            isActive
              ? `${linkBase} bg-accent font-semibold text-bg`
              : `${linkBase} text-muted hover:text-ink`
          }
        >
          Categories
        </NavLink>
        <NavLink
          to="/admin/questions"
          className={({ isActive }) =>
            isActive
              ? `${linkBase} bg-accent font-semibold text-bg`
              : `${linkBase} text-muted hover:text-ink`
          }
        >
          Questions
        </NavLink>
        <NavLink
          to="/admin/resources"
          className={({ isActive }) =>
            isActive
              ? `${linkBase} bg-accent font-semibold text-bg`
              : `${linkBase} text-muted hover:text-ink`
          }
        >
          Resources
        </NavLink>
      </nav>

      <main className="mx-auto max-w-5xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
