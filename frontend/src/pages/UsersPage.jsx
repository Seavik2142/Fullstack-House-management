import { useEffect, useState } from "react";
import PasswordResetDialog from "../components/users/PasswordResetDialog.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorState from "../components/ui/ErrorState.jsx";
import FormField from "../components/ui/FormField.jsx";
import LoadingState from "../components/ui/LoadingState.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import SectionCard from "../components/ui/SectionCard.jsx";
import SelectField from "../components/ui/SelectField.jsx";
import StatusBadge from "../components/ui/StatusBadge.jsx";
import SummaryStatCard from "../components/ui/SummaryStatCard.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useNotifier } from "../context/NotificationContext.jsx";
import { usersService } from "../services/usersService.js";
import { formatDate } from "../utils/format.js";
import { t } from "../utils/i18n.js";

const defaultCreateForm = {
  full_name: "",
  username: "",
  password: "",
  role: "staff",
  is_active: true
};

const defaultResetForm = {
  new_password: "",
  confirm_password: ""
};

const mapUserToEditForm = (user) => ({
  id: user.id,
  full_name: user.full_name,
  username: user.username,
  role: user.role,
  is_active: user.is_active
});

const getInitials = (fullName) =>
  fullName
    ?.split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

export default function UsersPage() {
  const { language } = useLanguage();
  const { showError, showSuccess } = useNotifier();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [createForm, setCreateForm] = useState(defaultCreateForm);
  const [editForm, setEditForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [updateSubmitting, setUpdateSubmitting] = useState(false);
  const [statusUserId, setStatusUserId] = useState(null);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetDialogUser, setResetDialogUser] = useState(null);
  const [resetForm, setResetForm] = useState(defaultResetForm);
  const [resetError, setResetError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const roleOptions = [
    { value: "admin", label: t(language, { en: "Admin", km: "អ្នកគ្រប់គ្រង" }) },
    { value: "staff", label: t(language, { en: "Staff", km: "បុគ្គលិក" }) }
  ];

  const statusOptions = [
    { value: "true", label: t(language, { en: "Active", km: "សកម្ម" }) },
    { value: "false", label: t(language, { en: "Inactive", km: "អសកម្ម" }) }
  ];

  const selectedUser = users.find((user) => user.id === selectedUserId) || null;
  const userStats = [
    {
      label: t(language, { en: "Total Users", km: "អ្នកប្រើប្រាស់សរុប" }),
      value: users.length,
      tone: "bg-white"
    },
    {
      label: t(language, { en: "Active Accounts", km: "គណនីសកម្ម" }),
      value: users.filter((user) => user.is_active).length,
      tone: "bg-emerald-50"
    },
    {
      label: t(language, { en: "Admins", km: "អ្នកគ្រប់គ្រង" }),
      value: users.filter((user) => user.role === "admin").length,
      tone: "bg-sky-50"
    },
    {
      label: t(language, { en: "Staff", km: "បុគ្គលិក" }),
      value: users.filter((user) => user.role === "staff").length,
      tone: "bg-amber-50"
    }
  ];

  const metaLabelClass =
    language === "km"
      ? "text-sm font-semibold text-ink-500"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-ink-500";

  const syncSelectedUser = (data, preferredUserId = selectedUserId) => {
    if (!data.length) {
      setSelectedUserId(null);
      setEditForm(null);
      return;
    }

    const nextUser = data.find((user) => user.id === preferredUserId) || data[0];
    setSelectedUserId(nextUser.id);
    setEditForm(mapUserToEditForm(nextUser));
  };

  const loadUsers = async (preferredUserId = selectedUserId) => {
    setLoading(true);
    setError("");

    try {
      const data = await usersService.list();
      setUsers(data);
      syncSelectedUser(data, preferredUserId);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to load users", km: "មិនអាចទាញយកទិន្នន័យអ្នកប្រើប្រាស់បានទេ។" })
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (message) {
      showSuccess(message);
    }
  }, [message, showSuccess]);

  useEffect(() => {
    if (error) {
      showError(error);
    }
  }, [error, showError]);

  useEffect(() => {
    if (resetError) {
      showError(resetError);
    }
  }, [resetError, showError]);

  const selectUser = (user) => {
    setSelectedUserId(user.id);
    setEditForm(mapUserToEditForm(user));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreateSubmitting(true);
    setError("");
    setMessage("");

    try {
      const createdUser = await usersService.create(createForm);
      setCreateForm(defaultCreateForm);
      setMessage(t(language, { en: "User created successfully", km: "បានបង្កើតអ្នកប្រើប្រាស់ដោយជោគជ័យ។" }));
      await loadUsers(createdUser.id);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to create user", km: "មិនអាចបង្កើតអ្នកប្រើប្រាស់បានទេ។" })
      );
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!editForm) {
      return;
    }

    setUpdateSubmitting(true);
    setError("");
    setMessage("");

    try {
      const updatedUser = await usersService.update(editForm.id, {
        full_name: editForm.full_name,
        username: editForm.username,
        role: editForm.role,
        is_active: editForm.is_active
      });
      setMessage(t(language, { en: "User updated successfully", km: "បានកែប្រែអ្នកប្រើប្រាស់ដោយជោគជ័យ។" }));
      await loadUsers(updatedUser.id);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to update user", km: "មិនអាចកែប្រែអ្នកប្រើប្រាស់បានទេ។" })
      );
    } finally {
      setUpdateSubmitting(false);
    }
  };

  const toggleStatus = async (user) => {
    setStatusUserId(user.id);
    setError("");
    setMessage("");

    try {
      const updatedUser = await usersService.updateStatus(user.id, { is_active: !user.is_active });
      setMessage(
        user.is_active
          ? t(language, { en: "User disabled successfully", km: "បានបិទគណនីដោយជោគជ័យ។" })
          : t(language, { en: "User enabled successfully", km: "បានបើកគណនីដោយជោគជ័យ។" })
      );
      await loadUsers(updatedUser.id);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to update user status", km: "មិនអាចប្តូរស្ថានភាពអ្នកប្រើប្រាស់បានទេ។" })
      );
    } finally {
      setStatusUserId(null);
    }
  };

  const openResetDialog = (user) => {
    setResetDialogUser(user);
    setResetForm(defaultResetForm);
    setResetError("");
  };

  const closeResetDialog = () => {
    setResetDialogUser(null);
    setResetForm(defaultResetForm);
    setResetError("");
  };

  const handleResetChange = (event) => {
    const { name, value } = event.target;
    setResetForm((current) => ({ ...current, [name]: value }));

    if (resetError) {
      setResetError("");
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (!resetDialogUser) {
      return;
    }

    if (resetForm.new_password.length < 6) {
      setResetError(t(language, { en: "Password must be at least 6 characters", km: "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច 6 តួអក្សរ។" }));
      return;
    }

    if (resetForm.new_password !== resetForm.confirm_password) {
      setResetError(t(language, { en: "Passwords do not match", km: "ពាក្យសម្ងាត់ទាំងពីរមិនដូចគ្នាទេ។" }));
      return;
    }

    setResetSubmitting(true);
    setError("");
    setMessage("");

    try {
      await usersService.resetPassword(resetDialogUser.id, { new_password: resetForm.new_password });
      setMessage(
        t(language, {
          en: `Password reset for ${resetDialogUser.username}`,
          km: `បានកំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${resetDialogUser.username} ដោយជោគជ័យ។`
        })
      );
      closeResetDialog();
    } catch (requestError) {
      setResetError(
        requestError.response?.data?.message ||
          t(language, { en: "Unable to reset password", km: "មិនអាចកំណត់ពាក្យសម្ងាត់ថ្មីបានទេ។" })
      );
    } finally {
      setResetSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingState label={t(language, { en: "Loading users...", km: "កំពុងផ្ទុកអ្នកប្រើប្រាស់..." })} />;
  }

  if (error && users.length === 0) {
    return <ErrorState message={error} onRetry={loadUsers} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t(language, { en: "Users", km: "អ្នកប្រើប្រាស់" })}
        subtitle={t(language, {
          en: "Create, update, secure, and manage admin or staff accounts.",
          km: "បង្កើត កែប្រែ ការពារ និងគ្រប់គ្រងគណនីអ្នកគ្រប់គ្រង និងបុគ្គលិក។"
        })}
      />

      {message ? <div className="app-flash-success rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div> : null}
      {error ? <div className="app-flash-error rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {userStats.map((stat) => (
          <SummaryStatCard key={stat.label} label={stat.label} value={stat.value} tone={stat.tone} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <SectionCard
          title={t(language, { en: "Create User", km: "បង្កើតអ្នកប្រើប្រាស់" })}
          subtitle={t(language, {
            en: "Add a new admin or staff account with the right role and access status.",
            km: "បន្ថែមគណនីថ្មីសម្រាប់អ្នកគ្រប់គ្រង ឬបុគ្គលិក ជាមួយតួនាទី និងស្ថានភាពត្រឹមត្រូវ។"
          })}
        >
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleCreate}>
            <FormField
              label={t(language, { en: "Full Name", km: "ឈ្មោះពេញ" })}
              name="full_name"
              value={createForm.full_name}
              onChange={(event) => setCreateForm((current) => ({ ...current, full_name: event.target.value }))}
              required
            />
            <FormField
              label={t(language, { en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}
              name="username"
              value={createForm.username}
              onChange={(event) => setCreateForm((current) => ({ ...current, username: event.target.value }))}
              required
            />
            <FormField
              label={t(language, { en: "Password", km: "ពាក្យសម្ងាត់" })}
              name="password"
              type="password"
              value={createForm.password}
              onChange={(event) => setCreateForm((current) => ({ ...current, password: event.target.value }))}
              required
            />
            <SelectField
              label={t(language, { en: "Role", km: "តួនាទី" })}
              name="role"
              value={createForm.role}
              onChange={(event) => setCreateForm((current) => ({ ...current, role: event.target.value }))}
              options={roleOptions}
              required
            />
            <div className="md:col-span-2">
              <SelectField
                label={t(language, { en: "Status", km: "ស្ថានភាព" })}
                name="is_active"
                value={String(createForm.is_active)}
                onChange={(event) =>
                  setCreateForm((current) => ({ ...current, is_active: event.target.value === "true" }))
                }
                options={statusOptions}
                required
              />
            </div>
            <div className="app-note-surface md:col-span-2 rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-600">
              {t(language, {
                en: "Use a strong password and assign only the access this account really needs.",
                km: "សូមប្រើពាក្យសម្ងាត់ដែលរឹងមាំ និងផ្តល់សិទ្ធិតែប៉ុណ្ណោះតាមតម្រូវការពិតរបស់គណនីនេះ។"
              })}
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={createSubmitting}
                className="rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-brand-600 disabled:opacity-70"
              >
                {createSubmitting
                  ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                  : t(language, { en: "Create User", km: "បង្កើតអ្នកប្រើប្រាស់" })}
              </button>
            </div>
          </form>
        </SectionCard>

        <SectionCard
          title={t(language, { en: "Edit User", km: "កែប្រែអ្នកប្រើប្រាស់" })}
          subtitle={t(language, {
            en: "Update the selected account and manage secure actions from one place.",
            km: "កែប្រែគណនីដែលបានជ្រើស និងគ្រប់គ្រងសកម្មភាពសុវត្ថិភាពពីកន្លែងតែមួយ។"
          })}
        >
          {editForm ? (
            <div className="space-y-5">
              <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="app-soft-panel rounded-[28px] border border-sand-200 bg-sand-50 p-5">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="app-avatar-badge app-soft-card flex h-14 w-14 shrink-0 items-center justify-center rounded-3xl bg-white text-lg font-semibold text-ink-900 shadow-sm">
                      {getInitials(editForm.full_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-xl font-semibold leading-tight text-ink-900 [overflow-wrap:anywhere]"
                        title={editForm.full_name}
                      >
                        {editForm.full_name}
                      </p>
                      <p className="mt-1 truncate text-sm text-ink-500" title={`@${editForm.username}`}>
                        @{editForm.username}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <StatusBadge status={editForm.role} />
                        <StatusBadge status={editForm.is_active ? "active" : "inactive"} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="app-soft-card rounded-[28px] border border-ink-100 bg-white p-5">
                  <p className={`${metaLabelClass} truncate`}>
                    {t(language, { en: "Quick Actions", km: "សកម្មភាពរហ័ស" })}
                  </p>
                  <div className="mt-4 space-y-3 text-sm text-ink-600">
                    <p>
                      <span className="font-medium text-ink-900">
                        {t(language, { en: "Created", km: "បានបង្កើត" })}:
                      </span>{" "}
                      {selectedUser ? formatDate(selectedUser.created_at, language) : "-"}
                    </p>
                    <p>
                      <span className="font-medium text-ink-900">
                        {t(language, { en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}:
                      </span>{" "}
                      @{editForm.username}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => openResetDialog(selectedUser || editForm)}
                      className="rounded-2xl border border-brand-200 px-4 py-3 text-sm font-semibold leading-tight text-brand-700 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      {t(language, { en: "Reset Password", km: "កំណត់ពាក្យសម្ងាត់ថ្មី" })}
                    </button>
                    {selectedUser ? (
                      <button
                        type="button"
                        onClick={() => toggleStatus(selectedUser)}
                        disabled={statusUserId === selectedUser.id}
                        className="rounded-2xl border border-amber-200 px-4 py-3 text-sm font-semibold leading-tight text-amber-700 transition hover:bg-amber-50 disabled:opacity-60"
                      >
                        {statusUserId === selectedUser.id
                          ? t(language, { en: "Updating...", km: "កំពុងកែ..." })
                          : selectedUser.is_active
                            ? t(language, { en: "Disable Account", km: "បិទគណនី" })
                            : t(language, { en: "Enable Account", km: "បើកគណនី" })}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>

              <form className="grid gap-4 md:grid-cols-2" onSubmit={handleUpdate}>
                <FormField
                  label={t(language, { en: "Full Name", km: "ឈ្មោះពេញ" })}
                  name="full_name"
                  value={editForm.full_name}
                  onChange={(event) => setEditForm((current) => ({ ...current, full_name: event.target.value }))}
                  required
                />
                <FormField
                  label={t(language, { en: "Username", km: "ឈ្មោះអ្នកប្រើ" })}
                  name="username"
                  value={editForm.username}
                  onChange={(event) => setEditForm((current) => ({ ...current, username: event.target.value }))}
                  required
                />
                <SelectField
                  label={t(language, { en: "Role", km: "តួនាទី" })}
                  name="role"
                  value={editForm.role}
                  onChange={(event) => setEditForm((current) => ({ ...current, role: event.target.value }))}
                  options={roleOptions}
                  required
                />
                <SelectField
                  label={t(language, { en: "Status", km: "ស្ថានភាព" })}
                  name="is_active"
                  value={String(editForm.is_active)}
                  onChange={(event) =>
                    setEditForm((current) => ({ ...current, is_active: event.target.value === "true" }))
                  }
                  options={statusOptions}
                  required
                />
                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={updateSubmitting}
                    className="rounded-2xl bg-ink-900 px-5 py-3 text-sm font-semibold leading-tight text-white transition hover:bg-ink-800 disabled:opacity-70"
                  >
                    {updateSubmitting
                      ? t(language, { en: "Saving...", km: "កំពុងរក្សាទុក..." })
                      : t(language, { en: "Update User", km: "រក្សាទុកការកែប្រែ" })}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <p className="text-sm text-ink-500">
              {t(language, {
                en: "Select a user from the table to start editing.",
                km: "សូមជ្រើសរើសអ្នកប្រើប្រាស់ពីតារាងខាងក្រោម ដើម្បីចាប់ផ្តើមកែប្រែ។"
              })}
            </p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title={t(language, { en: "User List", km: "បញ្ជីអ្នកប្រើប្រាស់" })}
        subtitle={t(language, {
          en: "Choose a user to edit, toggle access, or reset the account password.",
          km: "ជ្រើសរើសអ្នកប្រើប្រាស់ ដើម្បីកែប្រែ បិទឬបើកសិទ្ធិ និងកំណត់ពាក្យសម្ងាត់ថ្មី។"
        })}
      >
        {users.length === 0 ? (
          <EmptyState
            title={t(language, { en: "No users found", km: "មិនមានអ្នកប្រើប្រាស់" })}
            description={t(language, {
              en: "Create the first account to start managing user access.",
              km: "សូមបង្កើតគណនីដំបូងមួយ ដើម្បីចាប់ផ្តើមគ្រប់គ្រងសិទ្ធិអ្នកប្រើ។"
            })}
          />
        ) : (
          <div className="app-table-shell overflow-hidden rounded-[28px] border border-sand-200 bg-white">
            <div className="overflow-x-auto">
              <table className="app-table min-w-full table-fixed divide-y divide-sand-200">
                <thead className="bg-sand-50/80">
                  <tr>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "User", km: "អ្នកប្រើប្រាស់" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Role", km: "តួនាទី" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Status", km: "ស្ថានភាព" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Created", km: "បានបង្កើត" })}
                    </th>
                    <th className={`px-5 py-4 text-left ${metaLabelClass}`}>
                      {t(language, { en: "Actions", km: "សកម្មភាព" })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {users.map((row) => (
                    <tr
                      key={row.id}
                      className={`app-table-row align-top transition ${selectedUserId === row.id ? "app-table-row-selected" : ""}`}
                    >
                      <td className="w-[17rem] px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`app-avatar-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold ${
                              selectedUserId === row.id ? "bg-brand-500 text-white" : "bg-sand-100 text-ink-800"
                            }`}
                          >
                            {getInitials(row.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p
                              className="max-w-[14rem] font-semibold text-ink-900 [overflow-wrap:anywhere]"
                              title={row.full_name}
                            >
                              {row.full_name}
                            </p>
                            <p className="mt-1 truncate text-xs text-ink-500" title={`@${row.username}`}>
                              @{row.username}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="w-[7rem] px-5 py-4 text-sm text-ink-700">
                        <StatusBadge status={row.role} />
                      </td>
                      <td className="w-[7rem] px-5 py-4 text-sm text-ink-700">
                        <StatusBadge status={row.is_active ? "active" : "inactive"} />
                      </td>
                      <td className="w-[8rem] px-5 py-4 text-sm text-ink-600">
                        <span className="whitespace-nowrap">{formatDate(row.created_at, language)}</span>
                      </td>
                      <td className="w-[16rem] px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => selectUser(row)}
                            className={`rounded-xl px-3 py-2 text-xs font-medium leading-tight transition ${
                              selectedUserId === row.id
                                ? "border border-brand-500 bg-brand-500 text-white"
                                : "border border-ink-200 text-ink-700"
                            }`}
                          >
                            {selectedUserId === row.id
                              ? t(language, { en: "Editing", km: "កំពុងកែ" })
                              : t(language, { en: "Edit", km: "កែប្រែ" })}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatus(row)}
                            disabled={statusUserId === row.id}
                            className="rounded-xl border border-amber-200 px-3 py-2 text-xs font-medium leading-tight text-amber-700 transition hover:bg-amber-50 disabled:opacity-60"
                          >
                            {statusUserId === row.id
                              ? t(language, { en: "Updating...", km: "កំពុងកែ..." })
                              : row.is_active
                                ? t(language, { en: "Disable", km: "បិទ" })
                                : t(language, { en: "Enable", km: "បើក" })}
                          </button>
                          <button
                            type="button"
                            onClick={() => openResetDialog(row)}
                            className="rounded-xl border border-brand-200 px-3 py-2 text-xs font-medium leading-tight text-brand-700 transition hover:bg-brand-50"
                          >
                            {t(language, { en: "Reset Password", km: "កំណត់ពាក្យសម្ងាត់ថ្មី" })}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SectionCard>

      <PasswordResetDialog
        open={Boolean(resetDialogUser)}
        user={resetDialogUser}
        form={resetForm}
        error={resetError}
        submitting={resetSubmitting}
        onChange={handleResetChange}
        onClose={closeResetDialog}
        onSubmit={handleResetPassword}
      />
    </div>
  );
}
