"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

interface LogoutButtonProps {
  label: string;
}

export function LogoutButton({ label }: LogoutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if(localStorage.getItem("gym-desk-pending")&&!window.confirm("Unsynced reception entries will be lost. Sign out anyway?"))return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      if("indexedDB" in window){
        const channel=new BroadcastChannel("gym-desk");
        channel.postMessage("clear");
        channel.close();
        indexedDB.deleteDatabase("gym-desk");
        localStorage.removeItem("gym-desk-pending");
      }
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-opacity disabled:opacity-60"
      style={{
        borderColor: "var(--border)",
        backgroundColor: "var(--surface-alt)",
        color: "var(--fg)",
      }}
    >
      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}
