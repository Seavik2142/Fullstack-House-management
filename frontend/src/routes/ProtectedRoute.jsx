import { Navigate, useLocation } from "react-router-dom";
import LoadingState from "../components/ui/LoadingState.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { t } from "../utils/i18n.js";

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading...", km: "កំពុងផ្ទុក..." })} />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
