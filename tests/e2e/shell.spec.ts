import { expect, test } from "@playwright/test";

test.describe("Gym Landing Preview & Preserved Dev Lab", () => {
  test("renders mobile-first gym landing preview without diagnostic clutter or overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("hero-slide-title")).toBeVisible();

    // Verify no Brick 02 diagnostic lab or equipment cards leaked onto Home
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("Canonical internal date");
    expect(bodyText).not.toContain("Africa/Addis_Ababa");
    expect(bodyText).not.toContain("eyJ");
    expect(bodyText).not.toContain("sb_secret_");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("controls rotating hero with indicators and keyboard navigation", async ({
    page,
  }) => {
    await page.goto("/");
    const title = page.getByTestId("hero-slide-title");
    const firstTitle = (await title.textContent()) ?? "";

    const bars=page.locator(".hero-bars button");
    await expect(page.locator(".hero-controls > button")).toHaveCount(0);
    await bars.nth(1).click();
    await expect(title).not.toHaveText(firstTitle);

    await bars.first().click();
    await expect(title).toHaveText(firstTitle);

    const carousel = page.locator('[aria-roledescription="carousel"]');
    await carousel.focus();
    await page.keyboard.press("Space");
    await expect(carousel).toHaveAttribute("data-paused","true");
    await page.keyboard.press("ArrowRight");
    await expect(title).not.toHaveText(firstTitle);
  });

  test("switches simplified preferences on / and persists across reload", async ({
    page,
    isMobile,
  }, testInfo) => {
    await page.goto("/");
    const usesDrawer =
      testInfo.project.name.includes("mobile") ||
      testInfo.project.name.includes("tablet") ||
      isMobile;

    if (usesDrawer) {
      await page.getByRole("button", { name: /Open navigation menu/i }).click();
      const drawer = page.locator("#mobile-nav-drawer");
      await drawer.locator("select").selectOption("am");
      await page.getByTestId("mobile-theme-toggle").click();
      await page.getByTestId("mobile-calendar-toggle").click();
      await page.getByTestId("mobile-clock-toggle").click();
    } else {
      await page.getByTestId("header-locale-select").selectOption("am");
      await page.getByTestId("header-theme-toggle").click();
      await page.getByTestId("display-prefs-toggle").click();
      await page.getByTestId("calendar-ethiopian").click();
      await page.getByTestId("clock-ethiopian").click();
    }

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "am");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("native-review-badge")).toBeVisible();
    const overflowAm = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowAm).toBe(false);

    // Switch to Afaan Oromoo and check overflow/wrapping cleanly
    if (usesDrawer) {
      await page.getByRole("button", { name: /ማውጫ ክፈት/i }).click();
      await page.locator("#mobile-nav-drawer select").selectOption("om");
    } else {
      await page.getByTestId("header-locale-select").selectOption("om");
    }
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "om");
    const overflowOm = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowOm).toBe(false);
  });

  test("respects prefers-reduced-motion cleanly on /", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByTestId("hero-slide-title")).toBeVisible();
    await expect(page.locator("#programs")).toBeVisible();
  });

  test("preserves Brick 02 localization lab on dev-only /dev/lab route", async ({ page }) => {
    await page.goto("/dev/lab");

    await page.getByRole("button", { name: "2024-09-11 (Meskerem 1, 2017)" }).click();
    await expect(page.getByTestId("ethiopian-output")).toHaveText("Meskerem 1, 2017");
    await expect(page.getByTestId("roundtrip-canonical")).toHaveText("2024-09-11");

    await page.getByRole("button", { name: "2023-09-11 (Pagume 6, 2015)" }).click();
    await expect(page.getByTestId("ethiopian-output")).toHaveText("Pagume 6, 2015");

    await page.getByRole("button", { name: "07:00 (1:00 Morning)" }).click();
    await expect(page.getByTestId("ethiopian-clock-output")).toHaveText("1:00 Morning");

    await page.getByRole("button", { name: "00:00 (Midnight / 6:00 Night)" }).click();
    await expect(page.getByTestId("ethiopian-clock-output")).toHaveText("6:00 Night (Midnight)");
  });

  test("health endpoint remains intact without exposing secrets", async ({ request }) => {
    const response = await request.get("/api/health");
    expect([200, 503]).toContain(response.status());

    const bodyText = await response.text();
    expect(bodyText).not.toContain("eyJ");
    expect(bodyText).not.toContain("sb_secret_");
  });
});
