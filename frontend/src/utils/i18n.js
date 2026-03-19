export const t = (language, copy) => {
  if (copy == null) {
    return "";
  }

  if (typeof copy === "string" || typeof copy === "number") {
    return String(copy);
  }

  return copy?.[language] || copy?.en || copy?.km || "";
};

export const enumLabels = {
  admin: { en: "Admin", km: "អ្នកគ្រប់គ្រង" },
  staff: { en: "Staff", km: "បុគ្គលិក" },
  active: { en: "Active", km: "សកម្ម" },
  inactive: { en: "Inactive", km: "អសកម្ម" },
  available: { en: "Available", km: "ទំនេរ" },
  occupied: { en: "Occupied", km: "មានអ្នកជួល" },
  reserved: { en: "Reserved", km: "បានកក់" },
  maintenance: { en: "Maintenance", km: "ជួសជុល" },
  expired: { en: "Expired", km: "ផុតកំណត់" },
  terminated: { en: "Terminated", km: "បញ្ចប់" },
  pending: { en: "Pending", km: "រង់ចាំ" },
  unpaid: { en: "Unpaid", km: "មិនទាន់បង់" },
  partial: { en: "Partial", km: "បង់ខ្លះ" },
  paid: { en: "Paid", km: "បានបង់" },
  cancelled: { en: "Cancelled", km: "បានបោះបង់" },
  cash: { en: "Cash", km: "សាច់ប្រាក់" },
  bank_transfer: { en: "Bank Transfer", km: "ផ្ទេរធនាគារ" },
  qr: { en: "QR", km: "QR" },
  male: { en: "Male", km: "ប្រុស" },
  female: { en: "Female", km: "ស្រី" },
  other: { en: "Other", km: "ផ្សេងទៀត" },
  khmer: { en: "Khmer", km: "ខ្មែរ" },
  english: { en: "English", km: "អង់គ្លេស" }
};

export const translateEnum = (language, value) => {
  if (value == null || value === "") {
    return "-";
  }

  const normalizedValue = String(value).toLowerCase();
  return t(language, enumLabels[normalizedValue]) || String(value).replaceAll("_", " ");
};

export const buildEnumOptions = (language, values) =>
  values.map((value) => ({
    value,
    label: translateEnum(language, value)
  }));
