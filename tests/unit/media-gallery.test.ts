import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SITE_MEDIA,
  detectSafeImageExtension,
  siteMediaCollectionSchema,
} from "@/lib/media/gallery";

describe("Site media defaults & validation", () => {
  it("ships valid local licensed gym photos for hero and login panels", () => {
    const parsed = siteMediaCollectionSchema.safeParse([...DEFAULT_SITE_MEDIA]);
    expect(parsed.success).toBe(true);

    const heroSlides = DEFAULT_SITE_MEDIA.filter((m) => m.placement === "hero" && m.isActive);
    const loginSlides = DEFAULT_SITE_MEDIA.filter((m) => m.placement === "login" && m.isActive);
    expect(heroSlides.length).toBeGreaterThanOrEqual(4);
    expect(loginSlides.length).toBe(1);

    for (const item of DEFAULT_SITE_MEDIA) {
      const diskPath = path.resolve(process.cwd(), "public", item.imageUrl.replace(/^\//, ""));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it("rejects unsafe external URLs and missing active placements", () => {
    const badUrl = DEFAULT_SITE_MEDIA.map((item, idx) =>
      idx === 0 ? { ...item, imageUrl: "https://untrusted.example/x.jpg" } : item,
    );
    expect(siteMediaCollectionSchema.safeParse(badUrl).success).toBe(false);

    const noActiveHero = DEFAULT_SITE_MEDIA.map((item) =>
      item.placement === "hero" ? { ...item, isActive: false } : item,
    );
    expect(siteMediaCollectionSchema.safeParse(noActiveHero).success).toBe(false);
  });

  it("validates image magic bytes and rejects disguised files", () => {
    expect(
      detectSafeImageExtension(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    ).toBe("png");
    expect(
      detectSafeImageExtension(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toBe("jpg");
    expect(
      detectSafeImageExtension(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]),
      ),
    ).toBe("webp");

    // Disguised HTML/text file
    const fakePng = new TextEncoder().encode("<script>alert(1)</script>");
    expect(detectSafeImageExtension(fakePng)).toBeNull();
  });
});
