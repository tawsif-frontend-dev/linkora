import { Link, useLocation } from "react-router-dom";
import { Bell, LogIn, Moon, PenLine, Settings, Sun, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import useGlobalSettings from "../context/useGlobalSettings.js";
import { NAV_ITEMS } from "../pages/Feed/constants.js";
import "./SideRail.css";

const MINE = [
  { path: "/notifications", label: "Notifications", Icon: Bell },
  { path: "/profile", label: "Profile", Icon: UserRound },
  { path: "/settings", label: "Settings", Icon: Settings },
];

const getAvatarUrl = (user) =>
  user?.avatarUrl ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(
    user?.displayName || user?.username || "user"
  )}&background=5b4de0&color=fff`;

export default function SideRail() {
  const { pathname, search } = useLocation();
  const { account } = useAuth();
  const { settings, updateSettings } = useGlobalSettings();
  const isDark = settings.theme !== "light";
  const items = [...NAV_ITEMS, ...(account ? MINE : [])];

  const toggleTheme = () => {
    updateSettings({ theme: isDark ? "light" : "dark" });
  };

  const sort = new URLSearchParams(search).get("sort");

  const isActiveLink = (item) => {
    const target = (item.path || item.to || `/?sort=${item.sortBy}`).toLowerCase();
    const curPath = pathname.toLowerCase();

    if (item.path) return curPath === item.path.toLowerCase();
    if (item.to === "/") return curPath === "/" && !sort;
    if (item.sortBy) return curPath === "/" && sort === item.sortBy;
    return `${curPath}${curPath === "/" ? search : ""}`.toLowerCase() === target;
  };

  return (
    <aside className="rail" aria-label="Sidebar navigation">
      <div className="rail-top">
        <Link to="/" className="rail-brand" aria-label="Linkora home">
          <span className="brand-mark" aria-hidden="true">L</span>
          <span>Linkora</span>
        </Link>

        <nav className="rail-nav" aria-label="Main">
          {items.map((item) => {
            const { path, to, sortBy, label, Icon } = item;
            const href = path || to || `/?sort=${sortBy}`;
            const active = isActiveLink(item);
            return (
              <Link
                key={label}
                to={href}
                className="rail-link"
                aria-current={active ? "page" : undefined}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <Link
          to={account ? "/write" : "/signup"}
          className="btn btn-primary rail-action"
        >
          <PenLine size={17} aria-hidden="true" />
          <span>{account ? "Write a post" : "Join Linkora"}</span>
        </Link>
      </div>

      <div className="rail-footer">
        <button
          type="button"
          className="rail-theme-btn"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          title={isDark ? "Switch to light theme" : "Switch to dark theme"}
        >
          {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          <span>{isDark ? "Light mode" : "Dark mode"}</span>
        </button>

        {account ? (
          <Link
            to="/dashboard"
            className="rail-account"
            aria-label={`Open ${account.displayName || account.username} dashboard`}
          >
            <img
              src={getAvatarUrl(account)}
              alt=""
              className="rail-account-avatar"
            />
            <span className="rail-account-copy">
              <strong>{account.displayName || account.username}</strong>
              <small>@{account.username}</small>
            </span>
          </Link>
        ) : (
          <Link to="/signin" className="rail-link rail-signin">
            <LogIn size={18} aria-hidden="true" />
            <span>Sign in</span>
          </Link>
        )}
      </div>
    </aside>
  );
}
