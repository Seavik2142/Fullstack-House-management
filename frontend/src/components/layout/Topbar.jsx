import BrandLogo from "../branding/BrandLogo.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useTheme } from "../../context/ThemeContext.jsx";
import { t, translateEnum } from "../../utils/i18n.js";

export default function Topbar({
  businessName,
  logoUrl,
  onMenuClick,
  onDesktopSidebarToggle,
  isSidebarCollapsed
}) {
  const { user, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const normalizedBusinessName = businessName?.trim();
  const defaultKhmerName = "ប្រព័ន្ធគ្រប់គ្រងបន្ទប់ផ្ទះជួល";

  const displayBusinessName =
    language === "km" &&
    (!normalizedBusinessName ||
      normalizedBusinessName === "Room Rental Management System" ||
      normalizedBusinessName === "Room Rental Management")
      ? defaultKhmerName
      : normalizedBusinessName || t(language, { en: "Room Rental Management System", km: defaultKhmerName });

  const themeLabel =
    theme === "dark"
      ? t(language, { en: "Dark", km: "ងងឹត" })
      : t(language, { en: "Light", km: "ភ្លឺ" });

  return (
    <header className="app-topbar print-hidden sticky top-3 z-20 flex flex-col gap-3 rounded-[24px] border border-white/80 bg-white/92 px-4 py-3 shadow-panel backdrop-blur md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink-100 text-ink-700 transition hover:border-brand-500 hover:text-brand-600 lg:hidden"
          title={t(language, { en: "Open menu", km: "បើកម៉ឺនុយ" })}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onDesktopSidebarToggle}
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-ink-100 text-ink-700 transition hover:border-brand-500 hover:text-brand-600 lg:inline-flex"
          title={t(language, {
            en: isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar",
            km: isSidebarCollapsed ? "ពង្រីករបារចំហៀង" : "បង្រួមរបារចំហៀង"
          })}
        >
          {isSidebarCollapsed ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 5h16v14H4z" />
              <path d="M9 5v14" />
              <path d="m13 9 3 3-3 3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M4 5h16v14H4z" />
              <path d="M15 5v14" />
              <path d="m11 9-3 3 3 3" />
            </svg>
          )}
        </button>

        <BrandLogo src={logoUrl || "/uploads/logos/Logo.png"} size="topbar" />
        <div className="min-w-0 flex-1">
          <h2
            className="truncate text-xl font-semibold leading-tight text-ink-900 lg:text-[1.7rem]"
            title={displayBusinessName}
          >
            {displayBusinessName}
          </h2>
        </div>
      </div>

      <div className="flex max-w-full flex-wrap items-center gap-2.5 md:justify-end">
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-100 px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:border-brand-500 hover:text-brand-600"
          title={t(language, {
            en: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
            km: theme === "dark" ? "ប្តូរទៅផ្ទៃភ្លឺ" : "ប្តូរទៅផ្ទៃងងឹត"
          })}
        >
          {theme === "dark" ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2.75v2.2M12 19.05v2.2M4.95 4.95l1.55 1.55M17.5 17.5l1.55 1.55M2.75 12h2.2M19.05 12h2.2M4.95 19.05l1.55-1.55M17.5 6.5l1.55-1.55" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 12.8A8.8 8.8 0 1 1 11.2 3 7.1 7.1 0 0 0 21 12.8Z" />
            </svg>
          )}
          <span>{themeLabel}</span>
        </button>

        <button
          type="button"
          onClick={toggleLanguage}
          className="inline-flex items-center gap-2 rounded-xl border border-ink-100 px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:border-brand-500 hover:text-brand-600"
          title={t(language, {
            en: "Switch to Khmer",
            km: "ប្តូរទៅភាសាអង់គ្លេស"
          })}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Z" />
            <path d="M2 12h20" />
            <path d="M12 2a15 15 0 0 1 0 20" />
            <path d="M12 2a15 15 0 0 0 0 20" />
          </svg>
          <span>{language === "km" ? "EN" : "KM"}</span>
        </button>

        <div className="app-user-chip min-w-0 max-w-full rounded-xl bg-sand-50 px-3.5 py-2 text-right md:max-w-[16rem]">
          <p className="truncate text-sm font-semibold text-ink-900" title={user?.full_name || ""}>
            {user?.full_name}
          </p>
          <p className="truncate text-xs text-ink-500" title={translateEnum(language, user?.role)}>
            {translateEnum(language, user?.role)}
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="rounded-xl border border-ink-100 px-3.5 py-2 text-sm font-medium text-ink-700 transition hover:border-brand-500 hover:text-brand-600"
        >
          {t(language, { en: "Logout", km: "ចាកចេញ" })}
        </button>
      </div>
    </header>
  );
}
