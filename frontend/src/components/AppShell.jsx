import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const navClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? "bg-indigo-500/20 text-white ring-1 ring-indigo-400/40" : "text-slate-400 hover:text-white hover:bg-slate-800/80"
  }`;

export function AppShell() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-slate-800/80 glass md:min-h-screen p-4 flex flex-col gap-6">
        <Link to="/app/dashboard" className="flex items-center gap-2 px-1">
          <span className="h-9 w-9 rounded-lg bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center font-bold text-white text-sm shadow-lg shadow-indigo-900/40">
            E
          </span>
          <div>
            <p className="font-semibold text-white leading-tight">Ethara</p>
            <p className="text-xs text-slate-500">Team tasks</p>
          </div>
        </Link>

        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0">
          <NavLink to="/app/dashboard" className={navClass}>
            <span aria-hidden>◆</span> Dashboard
          </NavLink>
          <NavLink to="/app/projects" className={navClass}>
            <span aria-hidden>▤</span> Projects
          </NavLink>
          <NavLink to="/app/tasks" className={navClass}>
            <span aria-hidden>▹</span> Tasks
          </NavLink>
          <NavLink to="/app/settings" className={navClass}>
            <span aria-hidden>⚙</span> Settings
          </NavLink>
        </nav>

        <div className="mt-auto pt-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-slate-800/50 p-3 mb-3">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            <span
              className={`inline-flex mt-2 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ${
                isAdmin ? "bg-amber-500/20 text-amber-300" : "bg-slate-600/40 text-slate-300"
              }`}
            >
              {user?.role === "ADMIN" ? "Admin" : "Member"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="w-full rounded-lg border border-slate-700 text-slate-300 text-sm py-2 hover:bg-slate-800 transition"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
        <Outlet />
      </main>
    </div>
  );
}
