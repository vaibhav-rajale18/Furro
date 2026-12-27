import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { Menu, X, PawPrint, ChevronDown, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { useApp } from "../context/App";
const links = [
  ["Dashboard", "dashboard"],
  ["My Pets", "pets"],
  ["Schedule", "schedule"],
  ["Health Vault", "health"],
  ["AI Assistant", "assistant"],
];
export default function Nav() {
  const { user, pets, active, choose, logout } = useApp();
  const [open, toggle] = useState(false);
  const go = useNavigate(),
    location = useLocation();
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
    document.querySelector("details")?.removeAttribute("open");
  }, [location, user]);
  return (
    <header>
      <div className="wrap flex items-center justify-between min-h-20 gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-2xl tracking-tight font-bold"
        >
          <span className="logo">
            <PawPrint size={25} fill="currentColor" />
          </span>
          PlawPlus
        </Link>
        <nav className={open ? "expanded" : ""}>
          {links.map(([title, path]) => (
            <NavLink key={path} to={"/" + path}>
              {title}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-4 md:gap-6">
          {user ? (
            <>
              {active && (
                <label className="relative flex items-center gap-1 text-sm font-semibold">
                  <span className="truncate max-w-20">{active.name}</span>
                  <ChevronDown size={15} />
                  <select
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    aria-label="Active pet"
                    value={active._id}
                    onChange={(e) => {
                      choose(e.target.value);
                      go(
                        (location.pathname === "/assistant"
                          ? "/assistant?petId="
                          : "/pets/") + e.target.value,
                      );
                    }}
                  >
                    {pets.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <details className="relative">
                <summary className="logo cursor-pointer list-none">
                  {user.name[0]}
                </summary>
                <button
                  onClick={logout}
                  className="panel absolute right-0 top-12 p-4 flex gap-2 whitespace-nowrap"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </details>
            </>
          ) : (
            <>
              <Link className="text-sm font-semibold" to="/login">
                Log in
              </Link>
              <Link className="btn small" to="/register">
                Sign up
              </Link>
            </>
          )}
          <button
            className="lg:hidden"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
