import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { settingsService } from "../../services/settingsService.js";

export default function AppLayout() {
  const [businessName, setBusinessName] = useState("");
  const [logoUrl, setLogoUrl] = useState("/uploads/logos/Logo.png");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem("rrms_sidebar_collapsed") === "true";
  });
  const { setLanguage } = useLanguage();
  const location = useLocation();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settings = await settingsService.getSettings();
        setBusinessName(settings.business_name);
        setLogoUrl(settings.logo_url || "/uploads/logos/Logo.png");

        if (!window.localStorage.getItem("rrms_language")) {
          setLanguage(settings.language);
        }
      } catch (_error) {
        setBusinessName("Room Rental Management");
        setLogoUrl("/uploads/logos/Logo.png");
      }
    };

    fetchSettings();
  }, [setLanguage]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("rrms_sidebar_collapsed", String(isSidebarCollapsed));
    }
  }, [isSidebarCollapsed]);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  const toggleSidebarDrawer = () => {
    setIsSidebarOpen((current) => !current);
  };

  const closeSidebarDrawer = () => {
    setIsSidebarOpen(false);
  };

  const toggleSidebarCollapse = () => {
    setIsSidebarCollapsed((current) => !current);
  };

  return (
    <div className="min-h-screen lg:flex lg:items-start">
      <Sidebar
        logoUrl={logoUrl}
        isOpen={isSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        onClose={closeSidebarDrawer}
      />
      <div className="min-w-0 flex-1 p-3 md:p-4 lg:p-5">
        <div className="mx-auto max-w-6xl space-y-4 lg:space-y-5">
          <Topbar
            businessName={businessName}
            logoUrl={logoUrl}
            onMenuClick={toggleSidebarDrawer}
            onDesktopSidebarToggle={toggleSidebarCollapse}
            isSidebarCollapsed={isSidebarCollapsed}
          />
          <main>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
