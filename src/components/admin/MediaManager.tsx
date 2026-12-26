"use client";

import { useState, type ChangeEvent } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImageIcon, RotateCcw, Save } from "lucide-react";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/types";
import type { SiteMediaAsset } from "@/lib/media/gallery";

interface MediaManagerProps {
  locale: Locale;
  initialItems: SiteMediaAsset[];
}

export function MediaManager({ locale, initialItems }: MediaManagerProps) {
  const dict = getDictionary(locale);
  const [language,setLanguage]=useState(locale);
  const [selected, select] = useState(initialItems[0]?.id);
  const [items, setItems] = useState<SiteMediaAsset[]>(initialItems);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function moveItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const current = next[index]!;
      const swapped = next[target]!;
      next[index] = swapped;
      next[target] = current;
      return next.map((item, idx) => ({ ...item, sortOrder: idx }));
    });
  }

  function updateItem(id: string, updater: (item: SiteMediaAsset) => SiteMediaAsset) {
    setItems((prev) => prev.map((item) => (item.id === id ? updater(item) : item)));
  }

  async function handleFileReplace(id: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setStatusMessage(null);
    setUploadingId(id);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/media/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        ok: boolean;
        imageUrl?: string;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.imageUrl) {
        setError(data.error ?? "Upload failed.");
      } else {
        updateItem(id, (item) => ({ ...item, imageUrl: data.imageUrl! }));
      }
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploadingId(null);
      event.target.value = "";
    }
  }

  async function handleSave() {
    setError(null);
    setStatusMessage(null);
    setSaving(true);
    try {
      const response = await fetch("/api/admin/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        items?: SiteMediaAsset[];
        error?: string;
      };
      if (!response.ok || !data.ok || !data.items) {
        setError(data.error ?? "Could not save media settings.");
      } else {
        setItems(data.items);
        setStatusMessage(dict.mediaAdmin.savedSuccess);
      }
    } catch {
      setError("Network error while saving media settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setError(null);
    setStatusMessage(null);
    setSaving(true);
    try {
      const response = await fetch("/api/admin/media", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        items?: SiteMediaAsset[];
        error?: string;
      };
      if (!response.ok || !data.ok || !data.items) {
        setError(data.error ?? "Could not reset media settings.");
      } else {
        setItems(data.items);
        setStatusMessage(dict.mediaAdmin.savedSuccess);
      }
    } catch {
      setError("Network error while resetting media settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      className="rounded-2xl border p-4 sm:p-6"
      style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ImageIcon className="h-5 w-5" style={{ color: "var(--brand-accent-text)" }} aria-hidden="true" />
            {dict.mediaAdmin.heading}
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {dict.mediaAdmin.subheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={()=>{if(window.confirm(dict.mediaAdmin.resetDefaults+"?"))void handleReset()}}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-alt)",
              color: "var(--fg)",
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {dict.mediaAdmin.resetDefaults}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
            style={{
              backgroundColor: "var(--brand-accent)",
              color: "var(--brand-accent-fg)",
            }}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? dict.mediaAdmin.saving : dict.mediaAdmin.saveChanges}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm font-medium text-red-400"
        >
          {error}
        </p>
      )}

      {statusMessage && (
        <p
          role="status"
          className="mt-4 rounded-xl border px-3.5 py-2.5 text-sm font-medium"
          style={{
            borderColor: "var(--brand-accent-text)",
            backgroundColor: "var(--surface-alt)",
            color: "var(--brand-accent-text)",
          }}
        >
          {statusMessage}
        </p>
      )}

      <div className="mt-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          {items.map((photo,i)=><button type="button" key={photo.id} onClick={()=>select(photo.id)}
            aria-pressed={photo.id===(items.some(p=>p.id===selected)?selected:items[0]?.id)}
            className="relative w-32 overflow-hidden rounded-lg border-2 border-transparent aria-pressed:border-[var(--brand-accent-text)]">
            <Image unoptimized width={128} height={65} src={photo.imageUrl} alt="" className="h-16 w-full object-cover"/>
            <span className="block p-1 text-sm">{photo.placement==="hero"?dict.mediaAdmin.heroPlacement+" "+(i+1):dict.mediaAdmin.loginPlacement}</span>
          </button>)}
        </div>
        {items.map((item, idx) => item.id!==(items.some(p=>p.id===selected)?selected:items[0]?.id)?null:(
          <div
            key={item.id}
            className="grid grid-cols-1 gap-4 rounded-2xl border p-4 md:grid-cols-12"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-alt)" }}
          >
            <div className="space-y-2 md:col-span-4">
              <div className="relative aspect-video overflow-hidden rounded-xl border" style={{ borderColor: "var(--border)" }}>
                <Image
                  src={item.imageUrl}
                  alt={item.alt[locale]}
                  fill
                  unoptimized
                  sizes="(max-width: 768px) 100vw, 320px"
                  className="object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span
                  className="rounded-full px-2.5 py-0.5 font-semibold"
                  style={{
                    backgroundColor: "var(--surface)",
                    color: "var(--brand-accent-text)",
                  }}
                >
                  {item.placement === "hero"
                    ? dict.mediaAdmin.heroPlacement
                    : dict.mediaAdmin.loginPlacement}
                </span>

                <label className="flex items-center gap-1.5 font-medium">
                  <input
                    type="checkbox"
                    checked={item.isActive}
                    onChange={(event) =>
                      updateItem(item.id, (cur) => ({ ...cur, isActive: event.target.checked }))
                    }
                  />
                  <span>{dict.mediaAdmin.activeLabel}</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label={dict.mediaAdmin.moveUp}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-sm disabled:opacity-40"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                >
                  <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  {dict.mediaAdmin.moveUp}
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === items.length - 1}
                  aria-label={dict.mediaAdmin.moveDown}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-sm disabled:opacity-40"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
                >
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  {dict.mediaAdmin.moveDown}
                </button>
              </div>
            </div>

            <div className="space-y-3 md:col-span-8">
              <div>
                <label className="block text-sm font-semibold">
                  {dict.mediaAdmin.replaceImageLabel}
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => handleFileReplace(item.id, event)}
                  className="mt-1 block w-full text-sm"
                />
                {uploadingId === item.id && (
                  <p className="mt-1 text-sm" style={{ color: "var(--brand-accent-text)" }}>
                    {dict.mediaAdmin.uploading}
                  </p>
                )}
              </div>

              <select aria-label={dict.controls.languageLabel} className="rounded border p-2 bg-[var(--surface)]" value={language} onChange={e=>setLanguage(e.target.value as Locale)}>
                <option value="en">English</option><option value="am">አማርኛ</option><option value="om">Afaan Oromoo</option>
              </select>
              {(["title","highlight","subtitle","alt"] as const).map((key,i)=><label key={key} className="block text-sm">
                {{en:["Headline","Highlight","Description","Image description"],am:["ርዕስ","ድምቀት","መግለጫ","የፎቶ መግለጫ"],om:["Mata duree","Cimsa","Ibsa","Ibsa suuraa"]}[locale][i]}
                <input className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2" maxLength={160} value={item[key][language]} onChange={e=>{
                  const v=e.target.value;updateItem(item.id,cur=>({...cur,[key]:{...cur[key],[language]:v}}))
                }}/>
              </label>)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
