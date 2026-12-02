
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Save,
  UserRound,
  BriefcaseBusiness,
  MapPin,
  Code2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

type CandidateProfile = {
  id?: string;
  headline: string | null;
  summary: string | null;
  location: string | null;
  yearsExperience: number | null;
  targetRoles: string[];
  preferredLocations: string[];
  skills: string[];
  industries: string[];
  employmentTypes: string[];
  remotePreference: string | null;
};

type ProfileResponse = {
  profile: CandidateProfile | null;
};

const emptyProfile: CandidateProfile = {
  headline: "",
  summary: "",
  location: "",
  yearsExperience: null,
  targetRoles: [],
  preferredLocations: [],
  skills: [],
  industries: [],
  employmentTypes: [],
  remotePreference: "",
};

function toList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .filter((item, index, array) =>
      array.findIndex(
        (other) => other.toLowerCase() === item.toLowerCase()
      ) === index
    );
}

function fromList(value: string[]) {
  return value.join(", ");
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<CandidateProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [matchingMessage, setMatchingMessage] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest<ProfileResponse>(
        "/candidate/profile"
      );

      setProfile({
        ...emptyProfile,
        ...(response.profile ?? {}),
        headline: response.profile?.headline ?? "",
        summary: response.profile?.summary ?? "",
        location: response.profile?.location ?? "",
        yearsExperience: response.profile?.yearsExperience ?? null,
        targetRoles: response.profile?.targetRoles ?? [],
        preferredLocations: response.profile?.preferredLocations ?? [],
        skills: response.profile?.skills ?? [],
        industries: response.profile?.industries ?? [],
        employmentTypes: response.profile?.employmentTypes ?? [],
        remotePreference: response.profile?.remotePreference ?? "",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your candidate profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  function updateField<K extends keyof CandidateProfile>(
    field: K,
    value: CandidateProfile[K]
  ) {
    setProfile((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");
    setMatchingMessage("");

    const payload = {
      headline: profile.headline?.trim() || null,
      summary: profile.summary?.trim() || null,
      location: profile.location?.trim() || null,
      yearsExperience: profile.yearsExperience,
      targetRoles: profile.targetRoles,
      preferredLocations: profile.preferredLocations,
      skills: profile.skills,
      industries: profile.industries,
      employmentTypes: profile.employmentTypes,
      remotePreference: profile.remotePreference || null,
    };

    try {
      await apiRequest("/candidate/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setSuccess("Your candidate profile has been saved successfully.");

      try {
        const result = await apiRequest<{
          matchesUpdated: number;
          jobsConsidered: number;
        }>("/matches/refresh", {
          method: "POST",
        });

        setMatchingMessage(
          `Your recommendations have been refreshed: ${result.matchesUpdated} matches updated from ${result.jobsConsidered} jobs.`
        );
      } catch {
        setMatchingMessage(
          "Your profile is saved. Match refresh was unsuccessful, but you can retry it from your matches page."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your candidate profile."
      );
    } finally {
      setSaving(false);
    }
  }

  const completionFields = [
    Boolean(profile.headline?.trim()),
    Boolean(profile.summary?.trim()),
    Boolean(profile.location?.trim()),
    profile.yearsExperience !== null,
    profile.targetRoles.length > 0,
    profile.preferredLocations.length > 0,
    profile.skills.length > 0,
    profile.industries.length > 0,
    profile.employmentTypes.length > 0,
    Boolean(profile.remotePreference),
  ];

  const completion = Math.round(
    (completionFields.filter(Boolean).length / completionFields.length) * 100
  );

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <LoaderCircle className="animate-spin" size={18} />
          Loading your candidate profile...
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-600">
            Your professional identity
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
            Candidate profile
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Tell JobPilot about your experience, skills and career
            preferences. This information helps us identify relevant
            opportunities.
          </p>
        </div>

        <Link
          href="/dashboard/matches"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          View my matches <ArrowRight size={16} />
        </Link>
      </div>

      {/* Profile completion */}
      <section className="mt-7 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900">
              Profile completeness
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete more fields to give matching better information.
            </p>
          </div>

          <span className="text-2xl font-bold text-blue-600">
            {completion}%
          </span>
        </div>

        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-label="Profile completion"
          aria-valuenow={completion}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${completion}%` }}
          />
        </div>
      </section>

      {error && (
        <div className="mt-5 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mt-5 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} className="shrink-0" />
          {success}
        </div>
      )}

      {matchingMessage && (
        <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
          {matchingMessage}
        </div>
      )}

      <form onSubmit={saveProfile} className="mt-7 space-y-6">
        {/* Professional identity */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <UserRound size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">
                Professional identity
              </h2>
              <p className="text-sm text-slate-500">
                Introduce yourself professionally.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <Field label="Professional headline">
              <input
                value={profile.headline ?? ""}
                onChange={(e) => updateField("headline", e.target.value)}
                placeholder="e.g. Data Engineer | Python | SQL | Cloud"
                className={inputClass}
                maxLength={160}
              />
            </Field>

            <Field label="Professional summary">
              <textarea
                value={profile.summary ?? ""}
                onChange={(e) => updateField("summary", e.target.value)}
                placeholder="Describe your professional background, strengths and career goals..."
                className={`${inputClass} min-h-32`}
                rows={5}
                maxLength={3000}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Current location">
                <input
                  value={profile.location ?? ""}
                  onChange={(e) => updateField("location", e.target.value)}
                  placeholder="e.g. Lagos, Nigeria"
                  className={inputClass}
                />
              </Field>

              <Field label="Years of experience">
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={profile.yearsExperience ?? ""}
                  onChange={(e) =>
                    updateField(
                      "yearsExperience",
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  placeholder="e.g. 3"
                  className={inputClass}
                />
              </Field>
            </div>
          </div>
        </section>

        {/* Career preferences */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <BriefcaseBusiness size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">
                Career preferences
              </h2>
              <p className="text-sm text-slate-500">
                Tell us what kinds of opportunities you want.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <Field
              label="Target job roles"
              hint="Separate multiple roles with commas."
            >
              <input
                value={fromList(profile.targetRoles)}
                onChange={(e) =>
                  updateField("targetRoles", toList(e.target.value))
                }
                placeholder="e.g. Data Engineer, Backend Developer, DevOps Engineer"
                className={inputClass}
              />
            </Field>

            <Field
              label="Preferred work locations"
              hint="Include countries or cities where you are willing to work."
            >
              <input
                value={fromList(profile.preferredLocations)}
                onChange={(e) =>
                  updateField("preferredLocations", toList(e.target.value))
                }
                placeholder="e.g. Nigeria, United Kingdom, Remote"
                className={inputClass}
              />
            </Field>

            <Field label="Employment types">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  "Full-time",
                  "Part-time",
                  "Contract",
                  "Internship",
                  "Freelance",
                ].map((type) => {
                  const selected = profile.employmentTypes.includes(type);

                  return (
                    <label
                      key={type}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) =>
                          updateField(
                            "employmentTypes",
                            e.target.checked
                              ? [...profile.employmentTypes, type]
                              : profile.employmentTypes.filter(
                                  (item) => item !== type
                                )
                          )
                        }
                        className="h-4 w-4 accent-blue-600"
                      />
                      {type}
                    </label>
                  );
                })}
              </div>
            </Field>

            <Field label="Remote work preference">
              <select
                value={profile.remotePreference ?? ""}
                onChange={(e) =>
                  updateField("remotePreference", e.target.value)
                }
                className={inputClass}
              >
                <option value="">Select preference</option>
                <option value="REMOTE">Fully remote</option>
                <option value="HYBRID">Hybrid</option>
                <option value="ONSITE">On-site</option>
                <option value="ANY">Open to any arrangement</option>
              </select>
            </Field>
          </div>
        </section>

        {/* Skills and industries */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Code2 size={20} />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">
                Skills and industries
              </h2>
              <p className="text-sm text-slate-500">
                Help JobPilot understand your capabilities.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <Field
              label="Technical and professional skills"
              hint="Separate skills with commas."
            >
              <textarea
                value={fromList(profile.skills)}
                onChange={(e) =>
                  updateField("skills", toList(e.target.value))
                }
                placeholder="e.g. Python, SQL, PostgreSQL, AWS, Docker, Data Engineering"
                className={`${inputClass} min-h-24`}
                rows={3}
              />
            </Field>

            <Field
              label="Industries of interest"
              hint="Separate industries with commas."
            >
              <input
                value={fromList(profile.industries)}
                onChange={(e) =>
                  updateField("industries", toList(e.target.value))
                }
                placeholder="e.g. Technology, Finance, Agriculture, Logistics"
                className={inputClass}
              />
            </Field>
          </div>
        </section>

        {/* Resume connection */}
        <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 text-blue-600" size={21} />
            <div className="flex-1">
              <h2 className="font-semibold text-slate-900">
                Improve your profile with your resume
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Your resume can provide additional information about your
                skills and experience. Keep it updated alongside your
                candidate profile.
              </p>
              <Link
                href="/dashboard/applications"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Go to applications <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* Save */}
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => void loadProfile()}
            disabled={saving}
            className="rounded-lg border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Reload profile
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              <>
                <LoaderCircle className="animate-spin" size={17} />
                Saving profile...
              </>
            ) : (
              <>
                <Save size={17} />
                Save profile
              </>
            )}
          </button>
        </div>
      </form>
    </main>
  );
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
