import { cookies } from "next/headers";
import { LocalizationShell } from "@/components/shell/LocalizationShell";
import { getPublicEnvStatus, validateServerEnv } from "@/lib/env";
import { getAddisCanonicalDate } from "@/lib/ethiopia/calendar";
import { formatTime24, getAddisLocalTime } from "@/lib/ethiopia/clock";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = await cookies();
  const initialPrefs = parsePreferencesCookie(cookieStore.get(PREFERENCES_COOKIE_NAME)?.value);

  const publicStatus = getPublicEnvStatus();
  const serverStatus = validateServerEnv(process.env, { requireServiceRole: false });
  const hasServiceRole = Boolean(serverStatus.data?.SUPABASE_SERVICE_ROLE_KEY);

  const now = new Date();
  const initialAddisDate = getAddisCanonicalDate(now);
  const initialAddisTime = formatTime24(getAddisLocalTime(now));

  return (
    <LocalizationShell
      initialPrefs={initialPrefs}
      initialAddisDate={initialAddisDate}
      initialAddisTime={initialAddisTime}
      envOk={publicStatus.ok}
      envIssues={publicStatus.issues.map(({ key, message }) => ({ key, message }))}
      hasServiceRole={hasServiceRole}
    />
  );
}
