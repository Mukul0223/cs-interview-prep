import { NavLink, Outlet } from "react-router";

const linkBase = "rounded-sm px-3 py-2 text-sm transition-colors";

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? `${linkBase} bg-accent font-semibold text-bg`
    : `${linkBase} text-muted hover:text-ink`;
}

export function AdminLayout() {
  return (
    <div>
      <nav
        aria-label="Admin"
        className="flex flex-wrap items-center gap-2 border-b border-muted/20 bg-surface px-4 py-3"
      >
        <NavLink to="/admin/categories" className={navLinkClass}>
          Categories
        </NavLink>
        <NavLink to="/admin/questions" className={navLinkClass}>
          Questions
        </NavLink>
        <NavLink to="/admin/resources" className={navLinkClass}>
          Resources
        </NavLink>
      </nav>

      <div className="mt-6">
        <Outlet />
      </div>
    </div>
  );
}
