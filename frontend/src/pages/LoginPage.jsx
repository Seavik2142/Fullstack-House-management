import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BrandLogo from "../components/branding/BrandLogo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { settingsService } from "../services/settingsService.js";
import { t } from "../utils/i18n.js";

const defaultBranding = {
  business_name: "Room Rental Management System",
  logo_url: "/uploads/logos/Logo.png",
  phone: "",
  address: "",
  default_currency: "USD",
  language: "km"
};

const khmerSystemName = "ប្រព័ន្ធគ្រប់គ្រងបន្ទប់ផ្ទះជួល";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { language, toggleLanguage, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const [branding, setBranding] = useState(defaultBranding);
  const [form, setForm] = useState({
    username: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("rrms_last_username");
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const loadBranding = async () => {
      try {
        const data = await settingsService.getSettings();

        if (!mounted) {
          return;
        }

        setBranding({
          ...defaultBranding,
          ...data,
          logo_url: data.logo_url || "/uploads/logos/Logo.png"
        });

        if (typeof window !== "undefined" && !window.localStorage.getItem("rrms_language") && data.language) {
          setLanguage(data.language);
        }
      } catch (_error) {
        if (mounted) {
          setBranding(defaultBranding);
        }
      }
    };

    loadBranding();

    return () => {
      mounted = false;
    };
  }, [setLanguage]);

  const normalizedBusinessName = branding.business_name?.trim();
  const displayBusinessName =
    language === "km" &&
    (!normalizedBusinessName ||
      normalizedBusinessName === "Room Rental Management System" ||
      normalizedBusinessName === "Room Rental Management")
      ? khmerSystemName
      : normalizedBusinessName || t(language, { en: "Room Rental Management System", km: khmerSystemName });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));

    if (error) {
      setError("");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const username = form.username.trim();
      await login({ username, password: form.password });
      navigate(location.state?.from || "/", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Login failed", km: "ការចូលប្រើបានបរាជ័យ" })
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.12fr_0.88fr]">
      <section className="hidden bg-ink-900 px-10 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="mb-8 flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5">
              <BrandLogo src={branding.logo_url} size="hero" />
              <div className="min-w-0">
                <p className="text-sm uppercase tracking-[0.32em] text-sand-100/75">
                  {t(language, { en: "Secure Access", km: "ចូលប្រើប្រព័ន្ធ" })}
                </p>
                <p className="mt-2 text-sm leading-6 text-white/75 [overflow-wrap:anywhere]">
                  {displayBusinessName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-2xl border border-white/15 px-4 py-2 text-sm font-medium text-white/90"
              >
                {theme === "dark"
                  ? t(language, { en: "Dark", km: "ងងឹត" })
                  : t(language, { en: "Light", km: "ភ្លឺ" })}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className="rounded-2xl border border-white/15 px-4 py-2 text-sm font-medium text-white/90"
              >
                {language === "km" ? "EN" : "KM"}
              </button>
            </div>
          </div>

          <h1 className="mt-10 max-w-2xl font-khmer text-5xl font-bold leading-[1.12] [overflow-wrap:anywhere]">
            {displayBusinessName}
          </h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-white/75 [overflow-wrap:anywhere]">
            {t(language, {
              en: "Sign in with your real admin or staff account to manage rooms, tenants, contracts, invoices, payments, and reports.",
              km: "សូមចូលប្រើដោយគណនីអ្នកគ្រប់គ្រង ឬបុគ្គលិកពិតរបស់អ្នក ដើម្បីគ្រប់គ្រងបន្ទប់ អ្នកជួល កិច្ចសន្យា វិក្កយបត្រ ការទូទាត់ និងរបាយការណ៍។"
            })}
          </p>

          <div className="mt-6 space-y-2 text-sm text-white/70">
            {branding.phone ? (
              <p className="[overflow-wrap:anywhere]">
                {t(language, { en: "Phone", km: "លេខទូរស័ព្ទ" })}: {branding.phone}
              </p>
            ) : null}
            {branding.address ? (
              <p className="[overflow-wrap:anywhere]">
                {t(language, { en: "Address", km: "អាសយដ្ឋាន" })}: {branding.address}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
            <p className="break-words text-3xl font-bold leading-tight">{branding.default_currency}</p>
            <p className="mt-2 text-sm leading-7 text-white/70 [overflow-wrap:anywhere]">
              {t(language, {
                en: "Default billing currency from system settings",
                km: "រូបិយប័ណ្ណលំនាំដើមពីការកំណត់ប្រព័ន្ធ"
              })}
            </p>
          </div>
          <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
            <p className="break-words text-3xl font-bold leading-tight [overflow-wrap:anywhere]">
              {branding.phone || "--"}
            </p>
            <p className="mt-2 text-sm leading-7 text-white/70 [overflow-wrap:anywhere]">
              {t(language, {
                en: "Business contact from real settings data",
                km: "លេខទំនាក់ទំនងអាជីវកម្មពីទិន្នន័យការកំណត់ពិត"
              })}
            </p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[32px] border border-white/70 bg-white/90 p-8 shadow-panel backdrop-blur">
          <div className="mb-6 flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <BrandLogo src={branding.logo_url} size="auth" />
              <div className="min-w-0">
                <p className="text-sm uppercase tracking-[0.32em] text-brand-600">
                  {t(language, { en: "Welcome Back", km: "សូមស្វាគមន៍ត្រឡប់មកវិញ" })}
                </p>
                <h2 className="mt-1 text-3xl font-bold leading-tight text-ink-900 [overflow-wrap:anywhere]">
                  {t(language, { en: "Sign in", km: "ចូលប្រើ" })}
                </h2>
                <p className="mt-2 text-sm leading-6 text-ink-500 [overflow-wrap:anywhere]">
                  {t(language, {
                    en: "Use your assigned account credentials.",
                    km: "សូមប្រើព័ត៌មានគណនីដែលបានផ្តល់ឲ្យអ្នក។"
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="rounded-2xl border border-ink-100 px-4 py-2 text-sm font-medium text-ink-700"
              >
                {theme === "dark"
                  ? t(language, { en: "Dark", km: "ងងឹត" })
                  : t(language, { en: "Light", km: "ភ្លឺ" })}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className="rounded-2xl border border-ink-100 px-4 py-2 text-sm font-medium text-ink-700"
              >
                {language === "km" ? "EN" : "KM"}
              </button>
            </div>
          </div>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit} autoComplete="off">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-ink-700">
                {t(language, { en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}
              </span>
              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                autoComplete="off"
                placeholder={t(language, { en: "Enter your username", km: "បញ្ចូលឈ្មោះអ្នកប្រើ" })}
                className="w-full rounded-2xl border border-ink-200 px-4 py-3 outline-none transition focus:border-brand-500"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-ink-700">
                {t(language, { en: "Password", km: "ពាក្យសម្ងាត់" })}
              </span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                autoComplete="off"
                placeholder={t(language, { en: "Enter your password", km: "បញ្ចូលពាក្យសម្ងាត់" })}
                className="w-full rounded-2xl border border-ink-200 px-4 py-3 outline-none transition focus:border-brand-500"
              />
            </label>

            {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-70"
            >
              {submitting
                ? t(language, { en: "Signing in...", km: "កំពុងចូល..." })
                : t(language, { en: "Login", km: "ចូលប្រើ" })}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
