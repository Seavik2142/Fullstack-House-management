import { NavLink } from "react-router-dom";
import BrandLogo from "../branding/BrandLogo.jsx";
import { navItems } from "../../utils/constants.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";

function NavIcon({ route }) {
  const iconClass = "h-5 w-5 flex-none";

  switch (route) {
    case "/":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M9.5 20v-5h5v5" />
        </svg>
      );
    case "/rooms":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M9 5v14M15 5v14M4 10h16M4 14h16" />
        </svg>
      );
    case "/tenants":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M15 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1" />
          <circle cx="9" cy="7" r="3" />
          <path d="M21 19v-1a4 4 0 0 0-3-3.87" />
          <path d="M16 4.13a3 3 0 0 1 0 5.74" />
        </svg>
      );
    case "/contracts":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
          <path d="M10 13h6M10 17h6" />
        </svg>
      );
    case "/utilities":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3s4 4.35 4 7.5A4 4 0 1 1 8 10.5C8 7.35 12 3 12 3Z" />
          <path d="M17 5v8" />
          <path d="M14 8h6" />
        </svg>
      );
    case "/invoices":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
          <path d="M10 12h6M10 16h6M10 8h2" />
        </svg>
      );
    case "/payments":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <path d="M3 10h18" />
          <path d="M7 15h3" />
        </svg>
      );
    case "/reports":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M5 19V9" />
          <path d="M12 19V5" />
          <path d="M19 19v-7" />
        </svg>
      );
    case "/settings":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 1-2 0 1.65 1.65 0 0 0-1-.6 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1 1.65 1.65 0 0 1 0-2 1.65 1.65 0 0 0 .6-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-.6 1.65 1.65 0 0 1 2 0 1.65 1.65 0 0 0 1 .6 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.24.36.44.76.6 1.18a1.65 1.65 0 0 1 0 1.64c-.16.42-.36.82-.6 1.18Z" />
        </svg>
      );
    case "/users":
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

export default function Sidebar({ logoUrl, isOpen, isCollapsed, onClose }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const allowedItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <>
      <button
        type="button"
        aria-label={language === "km" ? "បិទម៉ឺនុយ" : "Close menu"}
        onClick={onClose}
        className={`print-hidden fixed inset-0 z-30 bg-ink-900/45 transition lg:hidden ${
          isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`app-sidebar print-hidden fixed inset-y-0 left-0 z-40 w-72 max-w-[86vw] border-r border-white/60 bg-white/85 p-3 backdrop-blur transition-transform duration-300 lg:sticky lg:top-0 lg:z-10 lg:h-screen lg:max-w-none lg:translate-x-0 lg:overflow-y-auto ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "lg:w-24" : "lg:w-56"}`}
      >
        <div className={`mb-5 px-2 py-2 ${isCollapsed ? "lg:px-0" : ""}`}>
          <div className={`flex items-center ${isCollapsed ? "justify-center" : "justify-between"} lg:justify-center`}>
            <BrandLogo
              src={logoUrl || "/uploads/logos/Logo.png"}
              size={isCollapsed ? "topbar" : "sidebar"}
            />
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-ink-100 px-3 py-2 text-sm font-medium text-ink-700 transition hover:border-brand-500 hover:text-brand-600 lg:hidden"
            >
              {language === "km" ? "បិទ" : "Close"}
            </button>
          </div>
        </div>

        <nav className="space-y-1">
          {allowedItems.map((item) => {
            const label = language === "km" ? item.khmerLabel : item.label;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `app-nav-link flex items-center rounded-xl px-3 py-2.5 text-sm transition ${
                    isCollapsed ? "gap-0 lg:justify-center lg:px-0" : "gap-2.5"
                  } ${
                    isActive
                      ? "app-nav-link-active bg-brand-500 text-white shadow-panel"
                      : "text-ink-700 hover:bg-sand-100 hover:text-ink-900"
                  }`
                }
                title={label}
              >
                <NavIcon route={item.to} />
                <span
                  className={`block min-w-0 truncate font-medium leading-6 ${
                    isCollapsed ? "lg:hidden" : ""
                  }`}
                >
                  {label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
