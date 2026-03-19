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
import { roomsService } from "../services/roomsService.js";
import { roomStatuses } from "../utils/constants.js";
import { buildEnumOptions, t } from "../utils/i18n.js";

const defaultForm = {
  room_number: "",
  floor: 1,
  building_block: "",
  room_type: "",
  rent_price: "",
  deposit_amount: "",
  status: "available",
  size: "",
  notes: ""
};

export default function RoomFormPage() {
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
    const loadRoom = async () => {
      if (!isEdit) {
        return;
      }

      try {
        const room = await roomsService.get(id);
        setForm({
          room_number: room.room_number,
          floor: room.floor,
          building_block: room.building_block,
          room_type: room.room_type,
          rent_price: room.rent_price,
          deposit_amount: room.deposit_amount,
          status: room.status,
          size: room.size || "",
          notes: room.notes || ""
        });
      } catch (requestError) {
        setError(
          requestError.response?.data?.message ||
            t(language, { en: "Unable to load room", km: "មិនអាចទាញយកព័ត៌មានបន្ទប់បានទេ។" })
        );
      } finally {
        setLoading(false);
      }
    };

    loadRoom();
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
      floor: Number(form.floor),
      rent_price: Number(form.rent_price),
      deposit_amount: Number(form.deposit_amount || 0)
    };

    try {
      if (isEdit) {
        await roomsService.update(id, payload);
      } else {
        await roomsService.create(payload);
      }
      showSuccess(
        isEdit
          ? t(language, { en: "Room updated successfully", km: "បានរក្សាទុកការកែប្រែបន្ទប់ដោយជោគជ័យ។" })
          : t(language, { en: "Room created successfully", km: "បានបង្កើតបន្ទប់ដោយជោគជ័យ។" })
      );
      navigate("/rooms");
    } catch (requestError) {
      const errorMessage =
        requestError.response?.data?.message ||
        t(language, { en: "Unable to save room", km: "មិនអាចរក្សាទុកព័ត៌មានបន្ទប់បានទេ។" });
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading room...", km: "កំពុងផ្ទុកព័ត៌មានបន្ទប់..." })} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isEdit
            ? t(language, { en: "Edit Room", km: "កែប្រែបន្ទប់" })
            : t(language, { en: "Create Room", km: "បង្កើតបន្ទប់" })
        }
        subtitle={t(language, {
          en: "Keep room details accurate for billing, availability, and occupancy tracking.",
          km: "រក្សាព័ត៌មានបន្ទប់ឲ្យត្រឹមត្រូវ សម្រាប់ការចេញវិក្កយបត្រ ស្ថានភាពទំនេរ និងការតាមដានអ្នកជួល។"
        })}
        actions={[
          <Link
            key="back"
            to="/rooms"
            className="rounded-2xl border border-ink-200 px-4 py-3 text-sm font-medium leading-tight text-ink-700 transition hover:border-ink-300"
          >
            {t(language, { en: "Back", km: "ត្រឡប់ក្រោយ" })}
          </Link>
        ]}
      />

      <SectionCard
        title={t(language, { en: "Room Information", km: "ព័ត៌មានបន្ទប់" })}
        subtitle={t(language, {
          en: "Update basic identity, pricing, status, and optional notes for this room.",
          km: "កែប្រែព័ត៌មានសំខាន់ៗ តម្លៃ ស្ថានភាព និងកំណត់ចំណាំសម្រាប់បន្ទប់នេះ។"
        })}
      >
        <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <FormField
            label={t(language, { en: "Room Number", km: "លេខបន្ទប់" })}
            name="room_number"
            value={form.room_number}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Floor", km: "ជាន់" })}
            name="floor"
            type="number"
            value={form.floor}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Building Block", km: "អគារ" })}
            name="building_block"
            value={form.building_block}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Room Type", km: "ប្រភេទបន្ទប់" })}
            name="room_type"
            value={form.room_type}
            onChange={handleChange}
            required
          />
          <FormField
            label={t(language, { en: "Rent Price", km: "ថ្លៃជួល" })}
            name="rent_price"
            type="number"
            value={form.rent_price}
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
            name="status"
            value={form.status}
            onChange={handleChange}
            options={buildEnumOptions(language, roomStatuses)}
            required
          />
          <FormField
            label={t(language, { en: "Size", km: "ទំហំ" })}
            name="size"
            value={form.size}
            onChange={handleChange}
            placeholder="20m2"
          />
          <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
            {t(language, {
              en: "Tip: set status to available only when there is no active contract attached to this room.",
              km: "សូមកំណត់ស្ថានភាពជាទំនេរ តែប៉ុណ្ណោះនៅពេលបន្ទប់នេះមិនមានកិច្ចសន្យាសកម្ម។"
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
                  ? t(language, { en: "Update Room", km: "រក្សាទុកការកែប្រែ" })
                  : t(language, { en: "Create Room", km: "បង្កើតបន្ទប់" })}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  );
}
