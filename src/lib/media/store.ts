import {createSupabaseAdminClient} from "@/lib/supabase/admin";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_SITE_MEDIA,
  siteMediaCollectionSchema,
  sortMediaAssets,
  type SiteMediaAsset,
} from "@/lib/media/gallery";

const MEDIA_STORE_PATH = path.resolve(process.cwd(), "data/site-media.json");

/**
 * Load site media slides from local runtime override file if present,
 * falling back cleanly to DEFAULT_SITE_MEDIA.
 */
export async function getSiteMediaConfig(): Promise<SiteMediaAsset[]> {
  try {
    const store=createSupabaseAdminClient().storage.from("gym-settings");
    const list=await store.list("",{search:"slides.json"});
    if(list.data?.some(item=>item.name==="slides.json")){
      const saved=await store.download("slides.json");
      if(saved.data)return sortMediaAssets(siteMediaCollectionSchema.parse(JSON.parse(await saved.data.text())));
    }
    const raw = await fs.readFile(MEDIA_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    const validated = siteMediaCollectionSchema.safeParse(parsed);
    if (validated.success) {
      return sortMediaAssets(validated.data);
    }
  } catch {
    // Missing or unreadable override file falls back to built-in licensed mock defaults.
  }

  return sortMediaAssets(DEFAULT_SITE_MEDIA);
}

/** Persist validated hero & login media ordering, URLs, and alt text. */
export async function saveSiteMediaConfig(items: SiteMediaAsset[]): Promise<SiteMediaAsset[]> {
  const normalized = sortMediaAssets(items).map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
  const validated = siteMediaCollectionSchema.parse(normalized);

  const result=await createSupabaseAdminClient().storage.from("gym-settings").upload("slides.json",JSON.stringify(validated),{upsert:true,contentType:"application/json",cacheControl:"0"});
  if(result.error)throw result.error;
  return validated;
}

/** Reset site media configuration back to built-in mock defaults. */
export async function resetSiteMediaConfig(): Promise<SiteMediaAsset[]> {
  return saveSiteMediaConfig(DEFAULT_SITE_MEDIA.slice());
}
