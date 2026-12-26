import {AdminWorkspace} from "@/components/admin/AdminWorkspace";
import { loadGym } from "@/lib/gym-store";
import { cookies } from "next/headers";
import { MediaManager } from "@/components/admin/MediaManager";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { CredentialRotationForm } from "@/components/auth/CredentialRotationForm";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { OperatorRecoveryForm } from "@/components/auth/OperatorRecoveryForm";
import { requireAdminPage } from "@/lib/auth/session";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSiteMediaConfig } from "@/lib/media/store";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const identity = await requireAdminPage();
  const cookieStore = await cookies();
  const prefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);
  const dict = getDictionary(prefs.locale);
  const mediaItems = await getSiteMediaConfig();

  return <div className="gym-admin">
    <AuthHeader initialPrefs={prefs} role={identity.role}/>
    <AdminWorkspace calendar={prefs.calendar} clock={prefs.clock} locale={prefs.locale} initial={await loadGym()} phone={identity.phoneE164}
      logout={<LogoutButton label={dict.auth.logoutButton}/>}
      media={<MediaManager locale={prefs.locale} initialItems={mediaItems}/>}
      security={<CredentialRotationForm locale={prefs.locale} role={identity.role}/>}
      recovery={<OperatorRecoveryForm locale={prefs.locale}/>}/>
  </div>;
}
