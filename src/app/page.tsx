import Link from "next/link";
import {plans} from "@/lib/plan-store";
import {loadPublicSite} from "@/lib/website-store";
import {publicGym} from "@/lib/gym-store";
import {labels} from "@/lib/gym";
import { cookies } from "next/headers";
import { GymLanding } from "@/components/landing/GymLanding";
import { getAuthenticatedIdentity } from "@/lib/auth/session";
import { getPublicEnvStatus } from "@/lib/env";
import { getAddisCanonicalDate } from "@/lib/ethiopia/calendar";
import { getSiteMediaConfig } from "@/lib/media/store";
import { parsePreferencesCookie, PREFERENCES_COOKIE_NAME } from "@/lib/preferences";

export const dynamic = "force-dynamic";

export default async function HomePage({searchParams}:{searchParams:Promise<{preview?:string}>}) {
  const {site,preview}=await loadPublicSite((await searchParams).preview==="1");
  const cookieStore = await cookies();
  const saved = cookieStore.get(PREFERENCES_COOKIE_NAME);
  const preferences = parsePreferencesCookie(saved?.value);
  const initialPrefs = saved ? preferences : {...preferences, theme: "light" as const};

  if(!preview && process.env.NODE_ENV==="production" && process.env.ALLOW_DEV_LAB!=="1" && !(await publicGym())){
    return <main id="main-content" className="m-auto p-8"><h1>{labels[initialPrefs.locale][21]}</h1><Link href="/login" className="underline">Admin</Link></main>;
  }
  const publicStatus = getPublicEnvStatus();
  const sessionIdentity = publicStatus.ok ? await getAuthenticatedIdentity() : null;

  const mediaItems = await getSiteMediaConfig();
  const heroSlides = mediaItems.filter(
    (item) => item.placement === "hero" && item.isActive,
  );

  const initialAddisDate = getAddisCanonicalDate(new Date());
  const pricing = await plans(true).catch(() => null);

  return (
    <GymLanding site={site} preview={preview}
      pricing={pricing?.items ?? []}
      samplePrices={process.env.NODE_ENV === "development" && !pricing?.items.length}
      initialPrefs={initialPrefs}
      initialAddisDate={initialAddisDate}
      heroSlides={heroSlides}
      sessionRole={sessionIdentity?.role ?? null}
    />
  );
}
