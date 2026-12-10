import { NavLink, Outlet } from "react-router";

const linkBase = "rounded-sm px-3 py-2 text-sm transition-colors";

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return isActive
    ? `${linkBase} bg-ink/10 font-semibold text-ink`
    : `${linkBase} text-muted hover:bg-ink/5 hover:text-ink`;
}

export function AdminLayout() {
  return (
    <div>
      <nav
        aria-label="Admin"
        className="flex flex-wrap items-center gap-1 border-b border-ink/10 pb-3"
      >
        <NavLink to="/admin" end className={navLinkClass}>
          Dashboard
        </NavLink>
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
