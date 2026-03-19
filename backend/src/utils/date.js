const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const BILLING_MONTH_REGEX = /^\d{4}-\d{2}$/;

export const normalizeDateInput = (value) => {
  if (!value) {
    return null;
  }

  if (ISO_DATE_REGEX.test(value)) {
    return value;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString().slice(0, 10);
};

export const normalizeBillingMonth = (value) => {
  if (!value) {
    return null;
  }

  if (BILLING_MONTH_REGEX.test(value)) {
    return `${value}-01`;
  }

  const normalizedDate = normalizeDateInput(value);

  if (!normalizedDate) {
    return null;
  }

  return `${normalizedDate.slice(0, 7)}-01`;
};

export const addDays = (dateValue, days) => {
  const normalizedDate = normalizeDateInput(dateValue);
  const date = new Date(`${normalizedDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const today = () => new Date().toISOString().slice(0, 10);

export const currentMonthStart = () => {
  const currentDate = new Date();
  const year = currentDate.getUTCFullYear();
  const month = `${currentDate.getUTCMonth() + 1}`.padStart(2, "0");
  return `${year}-${month}-01`;
};
