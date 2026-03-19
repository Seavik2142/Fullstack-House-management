import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import TextareaField from "../components/ui/TextareaField.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { tenantsService } from "../services/tenantsService.js";
import { t } from "../utils/i18n.js";

const defaultForm = {
  full_name: "",
  gender: "",
  phone: "",
  national_id: "",
  date_of_birth: "",
  address: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  move_in_date: "",
  photo_url: "",
  notes: ""
};

export default function TenantFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadTenant = async () => {
      if (!isEdit) {
        return;
      }

      try {
        const tenant = await tenantsService.get(id);
        setForm({
          full_name: tenant.full_name,
          gender: tenant.gender,
          phone: tenant.phone,
          national_id: tenant.national_id || "",
          date_of_birth: tenant.date_of_birth || "",
          address: tenant.address,
          emergency_contact_name: tenant.emergency_contact_name || "",
          emergency_contact_phone: tenant.emergency_contact_phone || "",
          move_in_date: tenant.move_in_date || "",
          photo_url: tenant.photo_url || "",
          notes: tenant.notes || ""
        });
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            t(language, { en: "Unable to load tenant", km: "មិនអាចទាញយកព័ត៌មានអ្នកជួលបានទេ។" })
        );
      } finally {
        setLoading(false);
      }
    };

    loadTenant();
  }, [id, isEdit, language]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (isEdit) {
        await tenantsService.update(id, form);
      } else {
        await tenantsService.create(form);
      }
      showSuccess(
        isEdit
          ? t(language, { en: "Tenant updated successfully", km: "បានរក្សាទុកការកែប្រែអ្នកជួលដោយជោគជ័យ។" })
          : t(language, { en: "Tenant created successfully", km: "បានបង្កើតអ្នកជួលដោយជោគជ័យ។" })
      );
      navigate("/tenants");
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        t(language, { en: "Unable to save tenant", km: "មិនអាចរក្សាទុកព័ត៌មានអ្នកជួលបានទេ។" });
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading tenant...", km: "កំពុងផ្ទុកព័ត៌មានអ្នកជួល..." })} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isEdit
            ? t(language, { en: "Edit Tenant", km: "កែប្រែអ្នកជួល" })
            : t(language, { en: "Create Tenant", km: "បង្កើតអ្នកជួល" })
        }
        subtitle={t(language, {
          en: "Store identity, contact, and emergency information for this tenant profile.",
          km: "រក្សាទុកព័ត៌មានអត្តសញ្ញាណ ទំនាក់ទំនង និងអ្នកទំនាក់ទំនងបន្ទាន់សម្រាប់អ្នកជួលនេះ។"
        })}
        actions={[
          <Link
            key="back"
            to="/tenants"
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:border-ink-300"
          >
            {t(language, { en: "Back", km: "ត្រឡប់ក្រោយ" })}
          </Link>
        ]}
      />

      <SectionCard
        title={t(language, { en: "Tenant Information", km: "ព័ត៌មានអ្នកជួល" })}
        subtitle={t(language, {
          en: "Fill in personal profile, contact channels, move-in date, and optional notes.",
          km: "បំពេញព័ត៌មានផ្ទាល់ខ្លួន ទំនាក់ទំនង ថ្ងៃចូលស្នាក់នៅ និងកំណត់ចំណាំបន្ថែម។"
        })}
      >
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <FormField
            label={t(language, { en: "Full Name", km: "ឈ្មោះពេញ" })}
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            required
          />
          <SelectField
            label={t(language, { en: "Gender", km: "ភេទ" })}
            name="gender"
            value={form.gender}
            onChange={handleChange}
            options={[
              { value: "male", label: t(language, { en: "Male", km: "ប្រុស" }) },
              { value: "female", label: t(language, { en: "Female", km: "ស្រី" }) },
              { value: "other", label: t(language, { en: "Other", km: "ផ្សេងទៀត" }) }
            ]}
            required
          />
          <FormField
            label={t(language, { en: "Phone", km: "លេខទូរស័ព្ទ" })}
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "National ID", km: "អត្តសញ្ញាណប័ណ្ណ" })}
            name="national_id"
            value={form.national_id}
            onChange={handleChange}
          />
          <FormField
            label={t(language, { en: "Date of Birth", km: "ថ្ងៃខែឆ្នាំកំណើត" })}
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={handleChange}
          />
          <FormField
            label={t(language, { en: "Move In Date", km: "ថ្ងៃចូលស្នាក់នៅ" })}
            name="move_in_date"
            type="date"
            value={form.move_in_date}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Emergency Contact Name", km: "ឈ្មោះអ្នកទំនាក់ទំនងបន្ទាន់" })}
            name="emergency_contact_name"
            value={form.emergency_contact_name}
            onChange={handleChange}
          />
          <FormField
            label={t(language, { en: "Emergency Contact Phone", km: "លេខអ្នកទំនាក់ទំនងបន្ទាន់" })}
            name="emergency_contact_phone"
            value={form.emergency_contact_phone}
            onChange={handleChange}
          />
          <div className="md:col-span-2">
            <FormField
              label={t(language, { en: "Photo URL", km: "តំណរូបភាព" })}
              name="photo_url"
              value={form.photo_url}
              onChange={handleChange}
            />
          </div>
          <div className="md:col-span-2">
            <TextareaField
              label={t(language, { en: "Address", km: "អាសយដ្ឋាន" })}
              name="address"
              value={form.address}
              onChange={handleChange}
            />
          </div>
          <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
            {t(language, {
              en: "Tenant-to-room assignment should happen through contracts, not by overwriting profile data.",
              km: "ការកំណត់អ្នកជួលទៅបន្ទប់ គួរធ្វើតាមកិច្ចសន្យា មិនមែនដោយកែទិន្នន័យផ្ទាល់លើ profile ទេ។"
            })}
          </div>
          <div className="md:col-span-2">
            <TextareaField
              label={t(language, { en: "Notes", km: "កំណត់ចំណាំ" })}
              name="notes"
              value={form.notes}
              onChange={handleChange}
            />
          </div>

          {error ? <div className="app-flash-error md:col-span-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
            >
              {submitting
                ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                : isEdit
                  ? t(language, { en: "Update Tenant", km: "រក្សាទុកការកែប្រែ" })
                  : t(language, { en: "Create Tenant", km: "បង្កើតអ្នកជួល" })}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}
