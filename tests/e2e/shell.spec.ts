import { expect, test } from "@playwright/test";

test.describe("Brick 02 Branding, Themes & Ethiopian Localization", () => {
  test("renders themed shell without console errors or horizontal overflow", async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("main#main-content")).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("eyJ");
    expect(bodyText).not.toContain("sb_secret_");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("switches languages, theme, calendar, and clock independently and persists across reload", async ({
    page,
  }) => {
    await page.goto("/");

    // Switch independently: Amharic -> Light -> Ethiopian Calendar -> Ethiopian Clock
    await page.getByTestId("lang-am").click();
    await expect(page.getByTestId("native-review-banner")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "am");

    await page.getByTestId("theme-light").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.getByTestId("calendar-ethiopian").click();
    await page.getByTestId("clock-ethiopian").click();

    // Reload and confirm all four preferences persist via SSR cookie
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByTestId("lang-am")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("theme-light")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("calendar-ethiopian")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("clock-ethiopian")).toHaveAttribute("aria-pressed", "true");

    // Switch to Afaan Oromoo and reload
    await page.getByTestId("lang-om").click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "om");
    await expect(page.getByTestId("native-review-banner")).toBeVisible();
  });

  test("verifies Meskerem 1, 2017, Pagume 6 leap round-trip, 07:00 morning, and midnight", async ({
    page,
  }) => {
    await page.goto("/");

    // 2024-09-11 -> Meskerem 1, 2017
    await page.getByRole("button", { name: "2024-09-11 (Meskerem 1, 2017)" }).click();
    await expect(page.getByTestId("ethiopian-output")).toHaveText("Meskerem 1, 2017");
    await expect(page.getByTestId("roundtrip-canonical")).toHaveText("2024-09-11");

    // 2023-09-11 -> Pagume 6, 2015 (leap year)
    await page.getByRole("button", { name: "2023-09-11 (Pagume 6, 2015)" }).click();
    await expect(page.getByTestId("ethiopian-output")).toHaveText("Pagume 6, 2015");
    await expect(page.getByTestId("roundtrip-canonical")).toHaveText("2023-09-11");

    // 07:00 -> 1:00 Morning
    await page.getByRole("button", { name: "07:00 (1:00 Morning)" }).click();
    await expect(page.getByTestId("ethiopian-clock-output")).toHaveText("1:00 Morning");

    // 00:00 -> 6:00 Night (Midnight)
    await page.getByRole("button", { name: "00:00 (Midnight / 6:00 Night)" }).click();
    await expect(page.getByTestId("ethiopian-clock-output")).toHaveText("6:00 Night (Midnight)");
  });

  test("toggles mobile navigation drawer on phone viewport", async ({ page, isMobile }, testInfo) => {
    test.skip(!testInfo.project.name.includes("mobile") && !isMobile, "Mobile viewport check");

    await page.goto("/");
    const menuButton = page.getByRole("button", { name: /Open navigation menu/i });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Calendar & Clock" }).click();
    await expect(drawer).toBeHidden();
  });

  test("health endpoint remains intact without exposing secrets", async ({ request }) => {
    const response = await request.get("/api/health");
    expect([200, 503]).toContain(response.status());

    const bodyText = await response.text();
    expect(bodyText).not.toContain("eyJ");
    expect(bodyText).not.toContain("sb_secret_");
  });
});
