"use client";

import { useEffect, useState } from "react";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Wifi,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type Verification = {
  isVerified?: boolean;
  confidence?: number;
  riskFlags?: string[];
};

type Job = {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  employmentType?: string | null;
  remoteType?: string | null;
  applicationUrl?: string | null;
  canonicalUrl?: string | null;
  postedAt?: string | null;
  discoveredAt?: string | null;
  lastVerifiedAt?: string | null;
  company?: {
    name?: string;
    website?: string | null;
    careersUrl?: string | null;
  };
  source?: {
    name?: string;
    type?: string;
  };
  latestVerification?: Verification | null;
  verification?: Verification | null;
};

type JobsResponse = {
  data: Job[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type Application = {
  id: string;
  jobId: string;
  status: string;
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

function formatDate(value?: string | null) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function cleanDescription(value?: string | null) {
  if (!value) return "No description has been provided for this opportunity.";

  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function VerificationStatus({ job }: { job: Job }) {
  const verification = job.latestVerification ?? job.verification;

  if (verification?.isVerified === true) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        <ShieldCheck size={13} />
        Verified
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
      <ShieldCheck size={13} />
      Not verified
    </span>
  );
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [remote, setRemote] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const [savedJobIds, setSavedJobIds] = useState<Set<string>>(
    new Set()
  );

  const [savingJobIds, setSavingJobIds] = useState<Set<string>>(
    new Set()
  );

  const [applicationMessage, setApplicationMessage] = useState("");
  const [applicationError, setApplicationError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadApplications() {
      try {
        const response = await apiRequest<ApplicationsResponse>(
          "/applications?limit=100"
        );

        if (cancelled) return;

        setSavedJobIds(
          new Set((response.data ?? []).map((application) => application.jobId))
        );
      } catch (error) {
        if (cancelled) return;

        console.error(
          "Unable to load saved applications:",
          error
        );
      }
    }

    void loadApplications();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const controller = new AbortController();

    async function loadJobs() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "25",
      });

      if (search.trim()) params.set("search", search.trim());
      if (location.trim()) params.set("location", location.trim());
      if (remote) params.set("remote", remote);

      try {
        const response = await apiRequest<JobsResponse>(
          `/jobs?${params.toString()}`,
          { signal: controller.signal }
        );

        if (cancelled) return;

        setJobs(response.data ?? []);
        setPagination(
          response.pagination ?? {
            page,
            limit: 25,
            total: response.data?.length ?? 0,
            totalPages: 1,
          }
        );
      } catch (err) {
        if (cancelled) return;

        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load job opportunities."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timeout = window.setTimeout(loadJobs, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [search, location, remote, page, refreshKey]);

  async function saveJobToTracker(job: Job) {
    if (savedJobIds.has(job.id) || savingJobIds.has(job.id)) {
      return;
    }

    setApplicationError("");
    setApplicationMessage("");

    setSavingJobIds((previous) => {
      const next = new Set(previous);
      next.add(job.id);
      return next;
    });

    try {
      await apiRequest("/applications", {
        method: "POST",
        body: JSON.stringify({
          jobId: job.id,
        }),
      });

      setSavedJobIds((previous) => {
        const next = new Set(previous);
        next.add(job.id);
        return next;
      });

      setApplicationMessage(
        `${job.title} has been saved to your application tracker.`
      );
    } catch (error) {
      setApplicationError(
        error instanceof Error
          ? error.message
          : "Unable to save this job."
      );
    } finally {
      setSavingJobIds((previous) => {
        const next = new Set(previous);
        next.delete(job.id);
        return next;
      });
    }
  }

  function clearFilters() {
    setSearch("");
    setLocation("");
    setRemote("");
    setPage(1);
  }

  const hasFilters = Boolean(search || location || remote);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {applicationMessage && (
        <div
          role="status"
          className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {applicationMessage}
        </div>
      )}

      {applicationError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {applicationError}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-600">
            Opportunities
          </p>

          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Find your next opportunity
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Explore real vacancies collected from employer career platforms
            and job sources.
          </p>
        </div>

        <button
          onClick={() => setRefreshKey((value) => value + 1)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh jobs
        </button>
      </div>

      {/* Trust information */}
      <div className="mt-7 flex flex-col gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:flex-row sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600">
          <ShieldCheck size={21} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Job transparency matters
          </h2>
          <p className="mt-1 text-sm leading-5 text-slate-600">
            JobPilot displays verification status separately. A listing is
            only labelled verified when a positive verification result exists.
            Always review the employer and application destination.
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="mt-7 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Job title, skill or company..."
              className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="relative">
            <MapPin
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setPage(1);
              }}
              placeholder="Location e.g. Nigeria"
              className="w-full rounded-lg border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={remote}
            onChange={(event) => {
              setRemote(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">All work arrangements</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Search updates automatically as you type.
          </p>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results heading */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">
            Available opportunities
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {loading
              ? "Loading opportunities..."
              : `${pagination.total.toLocaleString()} opportunities found`}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Wifi size={14} />
          Live database results
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-5">
          <h3 className="font-semibold text-red-800">
            We couldn't load opportunities
          </h3>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            onClick={() => setRefreshKey((value) => value + 1)}
            className="mt-3 text-sm font-semibold text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="mt-5 grid gap-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-2/3 rounded bg-slate-200" />
              <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-6 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-4/5 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Job cards */}
      {!loading && !error && jobs.length > 0 && (
        <div className="mt-5 grid gap-4">
          {jobs.map((job) => {
            const applicationUrl = job.applicationUrl || job.canonicalUrl;

            return (
              <article
                key={job.id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-blue-600">
                        {job.company?.name || "Employer"}
                      </span>
                      <VerificationStatus job={job} />
                    </div>

                    <button
                      onClick={() => setSelectedJob(job)}
                      className="mt-2 text-left text-lg font-semibold text-slate-950 transition hover:text-blue-600"
                    >
                      {job.title}
                    </button>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500">
                      {job.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={13} />
                          {job.location}
                        </span>
                      )}

                      {job.employmentType && (
                        <span className="inline-flex items-center gap-1">
                          <BriefcaseBusiness size={13} />
                          {job.employmentType}
                        </span>
                      )}

                      {job.remoteType && (
                        <span className="inline-flex items-center gap-1">
                          <Wifi size={13} />
                          {job.remoteType}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={13} />
                        {formatDate(job.postedAt || job.discoveredAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-start gap-2 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      onClick={() => saveJobToTracker(job)}
                      disabled={
                        savedJobIds.has(job.id) ||
                        savingJobIds.has(job.id)
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        savedJobIds.has(job.id)
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      } disabled:cursor-not-allowed`}
                    >
                      {savedJobIds.has(job.id) ? (
                        <>
                          <Check size={14} />
                          Saved
                        </>
                      ) : savingJobIds.has(job.id) ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Bookmark size={14} />
                          Save to tracker
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setSelectedJob(job)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View details
                    </button>

                    {applicationUrl && (
                      <a
                        href={applicationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                      >
                        Apply <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">
                  {cleanDescription(job.description)}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                  <Building2 size={13} />
                  <span>
                    Source: {job.source?.name || "JobPilot database"}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && jobs.length === 0 && (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <BriefcaseBusiness size={22} />
          </div>

          <h3 className="mt-4 font-semibold text-slate-900">
            {hasFilters
              ? "No matching opportunities found"
              : "No opportunities available yet"}
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {hasFilters
              ? "Try changing your search terms or clearing some filters."
              : "Job opportunities will appear here after the discovery service imports vacancies from supported employers."}
          </p>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Clear search and filters
            </button>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && pagination.totalPages > 1 && (
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <p className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              onClick={() =>
                setPage((current) =>
                  Math.min(pagination.totalPages, current + 1)
                )
              }
              disabled={page >= pagination.totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Job details modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedJob(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-5 sm:p-6">
              <div>
                <p className="text-sm font-medium text-blue-600">
                  {selectedJob.company?.name || "Employer"}
                </p>
                <h2
                  id="job-details-title"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  {selectedJob.title}
                </h2>
              </div>

              <button
                onClick={() => setSelectedJob(null)}
                aria-label="Close job details"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div className="flex flex-wrap gap-2">
                <VerificationStatus job={selectedJob} />

                {selectedJob.location && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                    {selectedJob.location}
                  </span>
                )}

                {selectedJob.employmentType && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                    {selectedJob.employmentType}
                  </span>
                )}

                {selectedJob.remoteType && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                    {selectedJob.remoteType}
                  </span>
                )}
              </div>

              <div>
                <h3 className="font-semibold text-slate-900">
                  Job description
                </h3>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                  {cleanDescription(selectedJob.description)}
                </p>
              </div>

              <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-400">Date posted</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(selectedJob.postedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Last verified</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {formatDate(selectedJob.lastVerifiedAt)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Job source</p>
                  <p className="mt-1 font-medium text-slate-700">
                    {selectedJob.source?.name || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => saveJobToTracker(selectedJob)}
                  disabled={
                    savedJobIds.has(selectedJob.id) ||
                    savingJobIds.has(selectedJob.id)
                  }
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
                    savedJobIds.has(selectedJob.id)
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  } disabled:cursor-not-allowed`}
                >
                  {savedJobIds.has(selectedJob.id) ? (
                    <>
                      <Check size={15} />
                      Saved to tracker
                    </>
                  ) : savingJobIds.has(selectedJob.id) ? (
                    "Saving..."
                  ) : (
                    <>
                      <Bookmark size={15} />
                      Save to tracker
                    </>
                  )}
                </button>

                <button
                  onClick={() => setSelectedJob(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>

                {(selectedJob.applicationUrl || selectedJob.canonicalUrl) && (
                  <a
                    href={
                      selectedJob.applicationUrl || selectedJob.canonicalUrl!
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Apply for this job
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}