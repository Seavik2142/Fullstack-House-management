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
import { contractsService } from "../services/contractsService.js";
import { roomsService } from "../services/roomsService.js";
import { tenantsService } from "../services/tenantsService.js";
import { contractStatuses } from "../utils/constants.js";
import { buildEnumOptions, t, translateEnum } from "../utils/i18n.js";

const defaultForm = {
  tenant_id: "",
  room_id: "",
  start_date: "",
  end_date: "",
  monthly_rent: "",
  deposit_amount: "",
  contract_status: "pending",
  terms: ""
};

export default function ContractFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const isEdit = Boolean(id);
  const [form, setForm] = useState(defaultForm);
  const [tenants, setTenants] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDependencies = async () => {
      setLoading(true);

      try {
        const [tenantData, roomData] = await Promise.all([tenantsService.list(), roomsService.list()]);
        setTenants(tenantData);
        setRooms(roomData);

        if (isEdit) {
          const contract = await contractsService.get(id);
          setForm({
            tenant_id: contract.tenant_id,
            room_id: contract.room_id,
            start_date: contract.start_date,
            end_date: contract.end_date,
            monthly_rent: contract.monthly_rent,
            deposit_amount: contract.deposit_amount,
            contract_status: contract.contract_status,
            terms: contract.terms || ""
          });
        }
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            t(language, { en: "Unable to load contract form", km: "មិនអាចទាញយកទម្រង់កិច្ចសន្យាបានទេ។" })
        );
      } finally {
        setLoading(false);
      }
    };

    loadDependencies();
  }, [id, isEdit, language]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const payload = {
      ...form,
      tenant_id: Number(form.tenant_id),
      room_id: Number(form.room_id),
      monthly_rent: Number(form.monthly_rent),
      deposit_amount: Number(form.deposit_amount || 0)
    };

    try {
      if (isEdit) {
        await contractsService.update(id, payload);
      } else {
        await contractsService.create(payload);
      }
      showSuccess(
        isEdit
          ? t(language, { en: "Contract updated successfully", km: "បានរក្សាទុកការកែប្រែកិច្ចសន្យាដោយជោគជ័យ។" })
          : t(language, { en: "Contract created successfully", km: "បានបង្កើតកិច្ចសន្យាដោយជោគជ័យ។" })
      );
      navigate("/contracts");
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        t(language, { en: "Unable to save contract", km: "មិនអាចរក្សាទុកកិច្ចសន្យាបានទេ។" });
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading contract form...", km: "កំពុងផ្ទុកទម្រង់កិច្ចសន្យា..." })} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isEdit
            ? t(language, { en: "Edit Contract", km: "កែប្រែកិច្ចសន្យា" })
            : t(language, { en: "Create Contract", km: "បង្កើតកិច្ចសន្យា" })
        }
        subtitle={t(language, {
          en: "Assign tenants through contracts so room occupancy and billing stay accurate.",
          km: "កំណត់អ្នកជួលតាមកិច្ចសន្យា ដើម្បីឲ្យស្ថានភាពបន្ទប់ និងការចេញវិក្កយបត្រត្រឹមត្រូវជានិច្ច។"
        })}
        actions={[
          <Link
            key="back"
            to="/contracts"
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:border-ink-300"
          >
            {t(language, { en: "Back", km: "ត្រឡប់ក្រោយ" })}
          </Link>
        ]}
      />

      <SectionCard
        title={t(language, { en: "Contract Details", km: "ព័ត៌មានកិច្ចសន្យា" })}
        subtitle={t(language, {
          en: "Link tenant, room, dates, status, and financial terms in one clean contract record.",
          km: "ភ្ជាប់អ្នកជួល បន្ទប់ កាលបរិច្ឆេទ ស្ថានភាព និងលក្ខខណ្ឌហិរញ្ញវត្ថុក្នុងកិច្ចសន្យាតែមួយ។"
        })}
      >
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <SelectField
            label={t(language, { en: "Tenant", km: "អ្នកជួល" })}
            name="tenant_id"
            value={form.tenant_id}
            onChange={handleChange}
            options={tenants.map((tenant) => ({ value: tenant.id, label: `${tenant.full_name} - ${tenant.phone}` }))}
            required
          />
          <SelectField
            label={t(language, { en: "Room", km: "បន្ទប់" })}
            name="room_id"
            value={form.room_id}
            onChange={handleChange}
            options={rooms.map((room) => ({
              value: room.id,
              label: `${room.room_number} (${translateEnum(language, room.status)})`
            }))}
            required
          />
          <FormField
            label={t(language, { en: "Start Date", km: "ថ្ងៃចាប់ផ្តើម" })}
            name="start_date"
            type="date"
            value={form.start_date}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "End Date", km: "ថ្ងៃបញ្ចប់" })}
            name="end_date"
            type="date"
            value={form.end_date}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Monthly Rent", km: "ថ្លៃជួលប្រចាំខែ" })}
            name="monthly_rent"
            type="number"
            value={form.monthly_rent}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Deposit Amount", km: "ប្រាក់កក់" })}
            name="deposit_amount"
            type="number"
            value={form.deposit_amount}
            onChange={handleChange}
          />
          <SelectField
            label={t(language, { en: "Status", km: "ស្ថានភាព" })}
            name="contract_status"
            value={form.contract_status}
            onChange={handleChange}
            options={buildEnumOptions(language, contractStatuses)}
            required
          />
          <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
            {t(language, {
              en: "Tip: only one active contract should exist for the same room at the same time.",
              km: "សូមចងចាំថា បន្ទប់មួយមិនគួរមានកិច្ចសន្យាសកម្មលើសពីមួយនៅពេលតែមួយទេ។"
            })}
          </div>
          <div className="md:col-span-2">
            <TextareaField
              label={t(language, { en: "Terms", km: "លក្ខខណ្ឌ" })}
              name="terms"
              value={form.terms}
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
                  ? t(language, { en: "Update Contract", km: "រក្សាទុកការកែប្រែ" })
                  : t(language, { en: "Create Contract", km: "បង្កើតកិច្ចសន្យា" })}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}
