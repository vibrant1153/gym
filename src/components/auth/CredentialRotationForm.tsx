"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AppRole } from "@/lib/db/types";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";

interface CredentialRotationFormProps {
  locale: Locale;
  role: AppRole;
}

export function CredentialRotationForm({ locale, role }: CredentialRotationFormProps) {
  const dict = getDictionary(locale);
  const router = useRouter();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [verificationConfirmed, setVerificationConfirmed] = useState(false);
  const [verificationNote, setVerificationNote] = useState("");
  const [isHandover, setIsHandover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/auth/rotate-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword: newPassword.trim() || undefined,
          newPhone: role === "admin" && newPhone.trim() ? newPhone.trim() : undefined,
          verificationConfirmed,
          verificationNote: verificationNote.trim() || undefined,
          isHandover: role === "admin" ? isHandover : false,
        }),
      });

      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok || !data.ok) {
        setError(data.error ?? "Failed updating credentials.");
        setSubmitting(false);
        return;
      }

      router.push(data.redirectTo ?? "/login?rotated=1");
      router.refresh();
    } catch {
      setError("Network error while rotating credentials.");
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

      <div>
        <label htmlFor="rotate-current-password" className="block text-xs font-semibold">
          {dict.auth.currentPasswordLabel}
        </label>
        <input
          id="rotate-current-password"
          type="password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--fg)",
          }}
        />
      </div>

      <div>
        <label htmlFor="rotate-new-password" className="block text-xs font-semibold">
          {dict.auth.newPasswordLabel}
        </label>
        <input
          id="rotate-new-password"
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

      {role === "admin" && (
        <>
          <div>
            <label htmlFor="rotate-new-phone" className="block text-xs font-semibold">
              {dict.auth.newPhoneLabel}
            </label>
            <input
              id="rotate-new-phone"
              type="tel"
              placeholder="09... or +251..."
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

          {newPhone.trim().length > 0 && (
            <div className="space-y-3 rounded-xl border p-3.5" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}>
              <label className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={verificationConfirmed}
                  onChange={(event) => setVerificationConfirmed(event.target.checked)}
                  className="mt-0.5"
                />
                <span>{dict.auth.verificationCheckLabel}</span>
              </label>

              <div>
                <label htmlFor="rotate-verification-note" className="block text-xs font-semibold">
                  {dict.auth.verificationNoteLabel}
                </label>
                <input
                  id="rotate-verification-note"
                  type="text"
                  value={verificationNote}
                  onChange={(event) => setVerificationNote(event.target.value)}
                  placeholder="Verified new owner phone in person"
                  className="mt-1 w-full rounded-lg border px-3 py-1.5 text-xs"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: "var(--surface)",
                    color: "var(--fg)",
                  }}
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isHandover}
              onChange={(event) => setIsHandover(event.target.checked)}
            />
            <span>{dict.auth.handoverCheckLabel}</span>
          </label>
        </>
      )}

      <p className="text-xs" style={{ color: "var(--muted)" }}>
        {dict.auth.smsNotice}
      </p>

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl px-4 py-2.5 text-xs font-bold transition-opacity disabled:opacity-60"
        style={{
          backgroundColor: "var(--brand-accent)",
          color: "var(--brand-accent-fg)",
        }}
      >
        {dict.auth.rotateButton}
      </button>
    </form>
  );
}
