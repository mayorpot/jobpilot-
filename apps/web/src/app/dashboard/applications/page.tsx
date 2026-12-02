
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  FileText,
  RefreshCw,
  Search,
  CalendarDays,
  Save,
  Trash2,
  BriefcaseBusiness,
  Building2,
  MapPin,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { apiRequest } from "@/lib/api";

const APPLICATION_STATUSES = [
  "SAVED",
  "DRAFT",
  "READY",
  "PENDING_APPROVAL",
  "APPROVED",
  "SUBMITTED",
  "ASSESSMENT",
  "INTERVIEWING",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;

type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

type Application = {
  id: string;
  jobId: string;
  status: ApplicationStatus;
  notes: string | null;
  followUpAt: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
  job: {
    id: string;
    title: string;
    location: string | null;
    employmentType: string | null;
    remoteType: string | null;
    applicationUrl: string | null;
    canonicalUrl: string | null;
    status: string;
    company: {
      name: string;
      website?: string | null;
    } | null;
    source: {
      name: string;
      type: string;
    } | null;
  };
};

type ApplicationsResponse = {
  data: Application[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  SAVED: "Saved",
  DRAFT: "Draft",
  READY: "Ready",
  PENDING_APPROVAL: "Pending approval",
  APPROVED: "Approved",
  SUBMITTED: "Submitted",
  ASSESSMENT: "Assessment",
  INTERVIEWING: "Interviewing",
  OFFER: "Offer",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  SAVED: "bg-slate-100 text-slate-700",
  DRAFT: "bg-gray-100 text-gray-700",
  READY: "bg-blue-50 text-blue-700",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700",
  APPROVED: "bg-indigo-50 text-indigo-700",
  SUBMITTED: "bg-emerald-50 text-emerald-700",
  ASSESSMENT: "bg-purple-50 text-purple-700",
  INTERVIEWING: "bg-violet-50 text-violet-700",
  OFFER: "bg-green-100 text-green-800",
  REJECTED: "bg-red-50 text-red-700",
  WITHDRAWN: "bg-orange-50 text-orange-700",
};

function formatDate(value: string | null) {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not set";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function toLocalDateTimeInput(value: string | null) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function getJobUrl(application: Application) {
  return (
    application.job.applicationUrl ||
    application.job.canonicalUrl ||
    null
  );
}

function ApplicationCard({
  application,
  onUpdated,
  onRemoved,
}: {
  application: Application;
  onUpdated: (updated: Application) => void;
  onRemoved: (id: string) => void;
}) {
  const [notes, setNotes] = useState(application.notes ?? "");
  const [followUpAt, setFollowUpAt] = useState(
    toLocalDateTimeInput(application.followUpAt)
  );
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function updateApplication(
    payload: Record<string, unknown>
  ) {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await apiRequest<{ data: Application }>(
        `/applications/${application.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      onUpdated(response.data);
      setMessage("Changes saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update application."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(status: ApplicationStatus) {
    await updateApplication({ status });
  }

  async function handleSaveDetails() {
    await updateApplication({
      notes,
      followUpAt: followUpAt
        ? new Date(followUpAt).toISOString()
        : null,
    });
  }

  async function handleRemove() {
    const confirmed = window.confirm(
      "Remove this application from your tracker? The original job listing will not be deleted."
    );

    if (!confirmed) return;

    setRemoving(true);
    setError("");

    try {
      await apiRequest(`/applications/${application.id}`, {
        method: "DELETE",
      });

      onRemoved(application.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove application."
      );
    } finally {
      setRemoving(false);
    }
  }

  const jobUrl = getJobUrl(application);

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                STATUS_STYLES[application.status]
              }`}
            >
              {STATUS_LABELS[application.status]}
            </span>

            {application.job.status !== "ACTIVE" && (
              <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                Vacancy no longer active
              </span>
            )}
          </div>

          <h2 className="mt-3 text-lg font-semibold text-slate-950">
            {application.job.title}
          </h2>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm text-slate-500">
            {application.job.company?.name && (
              <span className="flex items-center gap-1.5">
                <Building2 size={15} />
                {application.job.company.name}
              </span>
            )}

            {application.job.location && (
              <span className="flex items-center gap-1.5">
                <MapPin size={15} />
                {application.job.location}
              </span>
            )}

            {application.job.employmentType && (
              <span>{application.job.employmentType}</span>
            )}

            {application.job.remoteType && (
              <span>{application.job.remoteType}</span>
            )}
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Added {formatDate(application.createdAt)}
            {application.submittedAt &&
              ` · Submitted ${formatDate(application.submittedAt)}`}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {jobUrl && (
            <a
              href={jobUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              View listing
              <ExternalLink size={14} />
            </a>
          )}

          <button
            type="button"
            onClick={handleRemove}
            disabled={removing}
            title="Remove from tracker"
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={15} />
            {removing ? "Removing..." : "Remove"}
          </button>
        </div>
      </div>

      <div className="my-5 border-t border-slate-100" />

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label
            htmlFor={`status-${application.id}`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Application status
          </label>

          <select
            id={`status-${application.id}`}
            value={application.status}
            onChange={(event) =>
              handleStatusChange(
                event.target.value as ApplicationStatus
              )
            }
            disabled={saving}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
          >
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`followup-${application.id}`}
            className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
          >
            <CalendarDays size={15} />
            Follow-up date
          </label>

          <input
            id={`followup-${application.id}`}
            type="datetime-local"
            value={followUpAt}
            onChange={(event) => setFollowUpAt(event.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-xs text-slate-400">
            Current follow-up: {formatDate(application.followUpAt)}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor={`notes-${application.id}`}
          className="mb-2 block text-sm font-medium text-slate-700"
        >
          Private application notes
        </label>

        <textarea
          id={`notes-${application.id}`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={5000}
          rows={3}
          placeholder="Record recruiter details, interview preparation, application requirements or other useful information..."
          className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            {notes.length}/5000 characters
          </span>

          <button
            type="button"
            onClick={handleSaveDetails}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Save size={15} />
            )}
            {saving ? "Saving..." : "Save notes and follow-up"}
          </button>
        </div>
      </div>

      {message && (
        <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 size={15} />
          {message}
        </p>
      )}

      {error && (
        <p className="mt-3 flex items-center gap-2 text-sm text-red-600">
          <AlertCircle size={15} />
          {error}
        </p>
      )}
    </article>
  );
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });

      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }

      const response = await apiRequest<ApplicationsResponse>(
        `/applications?${params.toString()}`
      );

      setApplications(response.data);
      setTotal(response.pagination.total);
      setTotalPages(Math.max(1, response.pagination.totalPages));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your applications."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  function handleUpdated(updated: Application) {
    setApplications((previous) =>
      previous.map((application) =>
        application.id === updated.id ? updated : application
      )
    );
  }

  function handleRemoved(id: string) {
    setApplications((previous) =>
      previous.filter((application) => application.id !== id)
    );

    setTotal((previous) => Math.max(0, previous - 1));
  }

  const filteredApplications = applications.filter((application) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      application.job.title.toLowerCase().includes(query) ||
      application.job.company?.name?.toLowerCase().includes(query) ||
      application.job.location?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-600">
            Application workspace
          </p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Applications
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage your saved opportunities, track application progress,
            record important notes and stay ahead of follow-ups.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshKey((previous) => previous + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 text-slate-500">
            <BriefcaseBusiness size={19} />
            <span className="text-sm font-medium">Tracked applications</span>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-950">
            {total}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 text-slate-500">
            <FileText size={19} />
            <span className="text-sm font-medium">On this page</span>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-950">
            {applications.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3 text-slate-500">
            <CalendarDays size={19} />
            <span className="text-sm font-medium">Follow-up reminders</span>
          </div>
          <p className="mt-3 text-3xl font-semibold text-slate-950">
            {
              applications.filter(
                (application) =>
                  application.followUpAt &&
                  new Date(application.followUpAt).getTime() >= Date.now()
              ).length
            }
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Scheduled on this page
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by job title, company or location..."
            className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          <option value="ALL">All statuses</option>
          {APPLICATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Unable to load applications</p>
            <p className="mt-1">{error}</p>
            <button
              type="button"
              onClick={() => setRefreshKey((previous) => previous + 1)}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="mt-8 flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-sm text-slate-500">
          <RefreshCw size={18} className="mr-3 animate-spin" />
          Loading your application tracker...
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <FileText size={21} />
          </div>

          <h2 className="mt-4 font-semibold text-slate-900">
            {search || statusFilter !== "ALL"
              ? "No matching applications"
              : "Your application tracker is empty"}
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {search || statusFilter !== "ALL"
              ? "Try changing your search or status filter."
              : "Visit the Jobs page and use Save to tracker on opportunities you want to pursue. They will appear here."}
          </p>

          {(search || statusFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
              }}
              className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              Showing {filteredApplications.length} of {total} applications
            </span>
            <span>
              Page {page} of {totalPages}
            </span>
          </div>

          {filteredApplications.map((application) => (
            <ApplicationCard
              key={application.id}
              application={application}
              onUpdated={handleUpdated}
              onRemoved={handleRemoved}
            />
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={() => setPage((previous) => Math.max(1, previous - 1))}
                disabled={page <= 1}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setPage((previous) => Math.min(totalPages, previous + 1))
                }
                disabled={page >= totalPages}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}