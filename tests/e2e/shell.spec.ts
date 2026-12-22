import { expect, test } from "@playwright/test";

test.describe("Brick 01 Foundation Shell", () => {
  test("renders accessible shell without errors or horizontal overflow", async ({ page }) => {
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

    await expect(
      page.getByRole("heading", { name: /Application foundation & environment verification/i }),
    ).toBeVisible();
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Environment Configuration/i })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(hasHorizontalOverflow).toBe(false);

    // Ensure no secret-looking tokens appear in rendered page text
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("eyJ");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("health endpoint reports status cleanly without exposing secrets", async ({ request }) => {
    const response = await request.get("/api/health");
    expect([200, 503]).toContain(response.status());

    const bodyText = await response.text();
    const body = JSON.parse(bodyText) as {
      ok: boolean;
      status: string;
      missingKeys: string[];
      checkedAt: string;
    };

    expect(typeof body.ok).toBe("boolean");
    expect(["configured", "missing_configuration"]).toContain(body.status);
    expect(Array.isArray(body.missingKeys)).toBe(true);
    expect(typeof body.checkedAt).toBe("string");
    expect(bodyText).not.toContain("eyJ");
  });
});
