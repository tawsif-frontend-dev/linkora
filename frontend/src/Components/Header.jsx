import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Moon, Search, SquarePen, Sun, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import useGlobalSettings from "../context/useGlobalSettings.js";
import GlobalSearch from "./GlobalSearch.jsx";
import "./Header.css";

const getAvatarUrl = (user) =>
  user?.avatarUrl ||
  `https://ui-avatars.com/api/?name=${encodeURIComponent(
    user?.displayName || user?.username || "user"
  )}&background=5b4de0&color=fff`;

export default function Header({
  children,
  showWrite = true,
  showSearch = true,
  hideOnScroll = false,
}) {
  const { account } = useAuth();
  const { settings, updateSettings } = useGlobalSettings();
  const location = useLocation();
  const [isHidden, setIsHidden] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const isDark = settings.theme !== "light";

  useEffect(() => {
    if (!hideOnScroll) return undefined;

    let previousY = window.scrollY;
    let directionDistance = 0;

    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - previousY;
      previousY = currentY;

      if (currentY <= 8) {
        directionDistance = 0;
        setIsHidden(false);
        return;
      }

      if (delta === 0) return;
      if (Math.sign(delta) !== Math.sign(directionDistance)) {
        directionDistance = delta;
      } else {
        directionDistance += delta;
      }

      if (directionDistance >= 8) {
        setIsHidden(true);
        directionDistance = 0;
      } else if (directionDistance <= -8) {
        setIsHidden(false);
        directionDistance = 0;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hideOnScroll]);

  return (
    <header
      className={`topbar topbar-no-search ${
        children ? "topbar-has-context" : ""
      } ${hideOnScroll ? "topbar-auto-hide" : ""} ${
        hideOnScroll && isHidden ? "is-hidden" : ""
      }`}
      onFocusCapture={() => setIsHidden(false)}
    >
      <Link to="/" className="brand" aria-label="Linkora home">
        <span className="brand-mark" aria-hidden="true">L</span>
        <span>Linkora</span>
      </Link>

      {children && <div className="topbar-context">{children}</div>}

      <div className="topbar-right">
        <div className="topbar-tools">
          {showSearch && (
            <button
              type="button"
              className="topbar-icon-btn"
              aria-label={searchOpen ? "Close search" : "Open search"}
              aria-expanded={searchOpen}
              aria-controls="header-global-search"
              title={searchOpen ? "Close search" : "Search (/)"}
              onClick={() => setSearchOpen((open) => !open)}
            >
              <Search aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            className="topbar-icon-btn topbar-theme-btn"
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            title={isDark ? "Light mode" : "Dark mode"}
            onClick={() => updateSettings({ theme: isDark ? "light" : "dark" })}
          >
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>

          {showWrite && (
            <Link
              to="/write"
              className="btn btn-primary btn-sm topbar-write"
              aria-label="Write a post"
              title="Write a post"
            >
              <SquarePen aria-hidden="true" />
              <span className="topbar-write-label">Write</span>
            </Link>
          )}

          <Link
            to={account ? "/dashboard" : "/signin"}
            state={
              account
                ? undefined
                : {
                    from: `${location.pathname}${location.search}${location.hash}`,
                  }
            }
            className="topbar-avatar"
            aria-label={
              account
                ? `Open ${
                    account.displayName || account.username || "your"
                  } dashboard`
                : "Sign in to your profile"
            }
            title={
              account?.displayName ||
              account?.username ||
              "Sign in"
            }
          >
            {account ? (
              <img
                src={getAvatarUrl(account)}
                alt={account.username || "Your profile"}
                className="topbar-avatar-image"
              />
            ) : (
              <UserRound className="topbar-profile-icon" aria-hidden="true" />
            )}
          </Link>
        </div>
      </div>

      {showSearch && (
        <div
          id="header-global-search"
          className="topbar-search-popover"
          hidden={!searchOpen}
        >
          <GlobalSearch
            autoFocus={searchOpen}
            onClose={() => setSearchOpen(false)}
            onOpen={() => setSearchOpen(true)}
          />
        </div>
      )}
    </header>
  );
}
