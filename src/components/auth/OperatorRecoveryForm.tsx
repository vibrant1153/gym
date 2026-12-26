"use client";

import { useState, type FormEvent } from "react";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

interface OperatorRecoveryFormProps {
  locale: Locale;
}

export function OperatorRecoveryForm({ locale }: OperatorRecoveryFormProps) {
  const dict = getDictionary(locale);

  const [adminCurrentPassword, setAdminCurrentPassword] = useState("");
  const [targetPhone, setTargetPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [verificationReason, setVerificationReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/operator-recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminCurrentPassword,
          targetPhone,
          newPassword: newPassword.trim() || undefined,
          newPhone: newPhone.trim() || undefined,
          verificationReason,
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        recoveredPhone?: string;
        revokedSessions?: number;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? "Recovery failed.");
        setSubmitting(false);
        return;
      }

      setSuccess(
        `Recovered ${data.recoveredPhone} and revoked ${data.revokedSessions ?? 0} prior session(s).`,
      );
      setAdminCurrentPassword("");
      setNewPassword("");
      setNewPhone("");
      setVerificationReason("");
      setSubmitting(false);
    } catch {
      setError("Network error while performing recovery.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-400"
        >
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-xl border px-3.5 py-2.5 text-xs font-medium"
          style={{
            borderColor: "var(--brand-accent-text)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--brand-accent-text)",
          }}
        >
          {success}
        </p>
      )}

      <div>
        <label htmlFor="recover-admin-password" className="block text-xs font-semibold">
          {dict.auth.currentPasswordLabel}
        </label>
        <input
          id="recover-admin-password"
          type="password"
          required
          value={adminCurrentPassword}
          onChange={(event) => setAdminCurrentPassword(event.target.value)}
          className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--fg)",
          }}
        />
      </div>

      <div>
        <label htmlFor="recover-target-phone" className="block text-xs font-semibold">
          {dict.auth.targetPhoneLabel}
        </label>
        <input
          id="recover-target-phone"
          type="tel"
          required
          placeholder="09... or +251..."
          value={targetPhone}
          onChange={(event) => setTargetPhone(event.target.value)}
          className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--fg)",
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="recover-new-password" className="block text-xs font-semibold">
            {dict.auth.newPasswordLabel}
          </label>
          <input
            id="recover-new-password"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
          />
        </div>
        <div>
          <label htmlFor="recover-new-phone" className="block text-xs font-semibold">
            {dict.auth.newPhoneLabel}
          </label>
          <input
            id="recover-new-phone"
            type="tel"
            placeholder="Optional replacement phone"
            value={newPhone}
            onChange={(event) => setNewPhone(event.target.value)}
            className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
          />
        </div>
      </div>

      <div>
        <label htmlFor="recover-reason" className="block text-xs font-semibold">
          {dict.auth.recoveryReasonLabel}
        </label>
        <input
          id="recover-reason"
          type="text"
          required
          minLength={5}
          placeholder="Verified member ID card at reception"
          value={verificationReason}
          onChange={(event) => setVerificationReason(event.target.value)}
          className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--fg)",
          }}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl border px-4 py-2.5 text-xs font-bold transition-opacity disabled:opacity-60"
        style={{
          borderColor: "var(--brand-accent)",
          backgroundColor: "var(--surface-alt)",
          color: "var(--brand-accent-text)",
        }}
      >
        {dict.auth.recoverButton}
      </button>
    </form>
  );
}
