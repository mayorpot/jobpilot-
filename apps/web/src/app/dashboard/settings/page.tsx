"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

type WhatsAppConnection = {
  phoneNumber: string | null;
  phoneNumberVerifiedAt: string | null;
  consentAt: string | null;
  optedOutAt: string | null;
  notificationsEnabled: boolean;
  jobAlertsEnabled: boolean;
  applicationUpdatesEnabled: boolean;
  interviewRemindersEnabled: boolean;
};

type ConnectionResponse = {
  connected: boolean;
  connection: WhatsAppConnection | null;
};

type LinkCodeResponse = {
  code: string;
  expiresAt: string;
  expiresInMinutes: number;
};

type Preferences = {
  jobAlertsEnabled: boolean;
  applicationUpdatesEnabled: boolean;
  interviewRemindersEnabled: boolean;
};

const defaultPreferences: Preferences = {
  jobAlertsEnabled: false,
  applicationUpdatesEnabled: false,
  interviewRemindersEnabled: false
};

export default function SettingsPage() {
  const [connection, setConnection] =
    useState<WhatsAppConnection | null>(null);
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);
  const [linkCode, setLinkCode] = useState<LinkCodeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadConnection = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");

    try {
      const result = await apiRequest<ConnectionResponse>(
        "/whatsapp/connection"
      );

      setConnection(result.connection);

      if (result.connection) {
        setPreferences({
          jobAlertsEnabled: result.connection.jobAlertsEnabled,
          applicationUpdatesEnabled:
            result.connection.applicationUpdatesEnabled,
          interviewRemindersEnabled:
            result.connection.interviewRemindersEnabled
        });
      } else {
        setPreferences(defaultPreferences);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load WhatsApp settings."
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConnection();
  }, [loadConnection]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void loadConnection(false);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [loadConnection]);

  const connected = Boolean(connection?.phoneNumberVerifiedAt);
  const consentGiven = Boolean(
    connection?.consentAt && !connection.optedOutAt
  );

  async function generateLinkCode() {
    setGenerating(true);
    setError("");
    setSuccess("");
    setLinkCode(null);

    try {
      const result = await apiRequest<LinkCodeResponse>(
        "/whatsapp/link-code",
        { method: "POST" }
      );

      setLinkCode(result);
      setSuccess("Your linking code is ready.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate a linking code."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function copyCode() {
    if (!linkCode) return;

    try {
      await navigator.clipboard.writeText(
        `LINK ${linkCode.code}`
      );
      setSuccess("Linking command copied.");
    } catch {
      setError("Unable to copy. Please copy the code manually.");
    }
  }

  async function savePreferences() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest("/whatsapp/preferences", {
        method: "PATCH",
        body: JSON.stringify(preferences)
      });

      setSuccess("Notification preferences saved.");
      await loadConnection();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save notification preferences."
      );
    } finally {
      setSaving(false);
    }
  }

  async function disconnectWhatsApp() {
    const confirmed = window.confirm(
      "Disconnect your WhatsApp number from JobPilot? You will stop receiving WhatsApp notifications."
    );

    if (!confirmed) return;

    setDisconnecting(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest("/whatsapp/connection", {
        method: "DELETE"
      });

      setConnection(null);
      setPreferences(defaultPreferences);
      setLinkCode(null);
      setSuccess("WhatsApp has been disconnected.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to disconnect WhatsApp."
      );
    } finally {
      setDisconnecting(false);
    }
  }

  function updatePreference(
    key: keyof Preferences,
    value: boolean
  ) {
    setPreferences(current => ({
      ...current,
      [key]: value
    }));
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p className="text-sm text-slate-500">
          Loading account settings...
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="text-sm font-medium text-blue-600">
        Account
      </p>

      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
        Settings
      </h1>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        Manage your account and choose how JobPilot keeps you informed.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-950">
                WhatsApp notifications
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  connected
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {connected ? "Connected" : "Not connected"}
              </span>
            </div>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Connect your WhatsApp account to receive JobPilot
              notifications and manage your notification preferences.
            </p>
          </div>
        </div>

        {!connected ? (
          <div className="mt-6">
            <h3 className="font-medium text-slate-900">
              Connect your WhatsApp number
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Generate a one-time code, then send it to the
              official JobPilot WhatsApp number.
            </p>

            <button
              type="button"
              onClick={generateLinkCode}
              disabled={generating}
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? "Generating..." : "Generate linking code"}
            </button>

            {linkCode && (
              <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-sm font-medium text-blue-900">
                  Your one-time linking command
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <code className="rounded-lg bg-white px-4 py-3 text-xl font-bold tracking-widest text-slate-900">
                    LINK {linkCode.code}
                  </code>

                  <button
                    type="button"
                    onClick={copyCode}
                    className="rounded-lg border border-blue-200 bg-white px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                  >
                    Copy command
                  </button>
                </div>

                <p className="mt-3 text-xs text-blue-800">
                  Expires at {new Date(linkCode.expiresAt).toLocaleTimeString()}.
                  Generate a new code if it expires.
                </p>

                <p className="mt-2 text-sm leading-6 text-blue-900">
                  Send this command to your JobPilot WhatsApp
                  number. Your number will be linked after
                  successful verification.
                </p>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Linked WhatsApp number
              </p>

              <p className="mt-1 text-lg font-semibold text-slate-900">
                {connection?.phoneNumber
                  ? `+${connection.phoneNumber}`
                  : "Verified number"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Connected on{" "}
                {connection?.phoneNumberVerifiedAt
                  ? new Date(
                      connection.phoneNumberVerifiedAt
                    ).toLocaleDateString()
                  : ""}
              </p>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="font-semibold text-slate-950">
                Notification consent
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Linking your number does not automatically
                subscribe you to notifications. Send START to
                JobPilot on WhatsApp to give consent.
              </p>

              <div className="mt-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    consentGiven
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {consentGiven
                    ? "Consent recorded"
                    : connection?.optedOutAt
                      ? "You have opted out"
                      : "Consent required"}
                </span>

                {connection?.notificationsEnabled && (
                  <p className="mt-2 text-sm font-medium text-green-700">
                    WhatsApp notifications are enabled.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="font-semibold text-slate-950">
                Choose your notifications
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Select the updates you want to receive.
              </p>

              <div className="mt-4 space-y-4">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={preferences.jobAlertsEnabled}
                    disabled={!consentGiven}
                    onChange={event =>
                      updatePreference(
                        "jobAlertsEnabled",
                        event.target.checked
                      )
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">
                      Job alerts
                    </span>
                    <span className="block text-xs leading-5 text-slate-500">
                      Receive relevant job opportunities and
                      new matches.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={preferences.applicationUpdatesEnabled}
                    disabled={!consentGiven}
                    onChange={event =>
                      updatePreference(
                        "applicationUpdatesEnabled",
                        event.target.checked
                      )
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">
                      Application updates
                    </span>
                    <span className="block text-xs leading-5 text-slate-500">
                      Receive updates about applications you
                      track in JobPilot.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={preferences.interviewRemindersEnabled}
                    disabled={!consentGiven}
                    onChange={event =>
                      updatePreference(
                        "interviewRemindersEnabled",
                        event.target.checked
                      )
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900">
                      Interview reminders
                    </span>
                    <span className="block text-xs leading-5 text-slate-500">
                      Receive reminders for interview dates
                      you have recorded.
                    </span>
                  </span>
                </label>
              </div>

              <button
                type="button"
                onClick={savePreferences}
                disabled={!consentGiven || saving}
                className="mt-5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save preferences"}
              </button>
            </div>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={disconnectWhatsApp}
                disabled={disconnecting}
                className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {disconnecting
                  ? "Disconnecting..."
                  : "Disconnect WhatsApp"}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}