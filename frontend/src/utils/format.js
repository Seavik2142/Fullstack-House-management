const getCurrentLanguage = () => {
  if (typeof window === "undefined") {
    return "en";
  }

  return window.localStorage.getItem("rrms_language") === "en" ? "en" : "km";
};

const getLocale = (language = getCurrentLanguage()) => (language === "en" ? "en-US" : "km-KH");

export const formatCurrency = (value, currency = "USD", language) =>
  new Intl.NumberFormat(getLocale(language), {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "KHR" ? 0 : 2
  }).format(Number(value || 0));

export const formatDate = (value, language) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat(getLocale(language), {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(value));
};

export const formatMonth = (value, language) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat(getLocale(language), {
    month: "long",
    year: "numeric"
  }).format(new Date(value));
};

export const formatNumber = (value, language) => Number(value || 0).toLocaleString(getLocale(language));

export const formatDateTime = (value, language) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat(getLocale(language), {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
};
