import { expect, test } from "@playwright/test";

test.describe("Brick 04 Phone Login, Photo Panel & Protected Routes", () => {
  test("redirects unauthenticated visitors from protected routes to /login", async ({ page }) => {
    for (const protectedPath of ["/admin", "/portal", "/account/security"]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("renders branded split /login photo panel cleanly and rejects invalid phone format", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /Sign in with Ethiopian phone/i })).toBeVisible();

    const loginImg = page.locator('img[src*="/images/gym/login-studio"]');
    await expect(loginImg).toBeVisible();
    const loaded = await loginImg.evaluate(
      (img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0,
    );
    expect(loaded).toBe(true);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);

    await page.getByLabel(/Mobile phone number/i).fill("12345");
    await page.getByLabel(/Password/i).fill("WrongPassword123");
    await page.getByRole("button", { name: /^Sign in$/i }).click();

    await expect(page.getByTestId("login-error")).toContainText(/Ethiopian mobile/i);
    expect(consoleErrors).toEqual([]);
  });

  test("rejects unauthenticated API calls to auth mutations and admin media settings", async ({
    request,
  }) => {
    const badPhoneRes = await request.post("/api/auth/login", {
      data: { phone: "12345", password: "WrongPassword123" },
    });
    expect(badPhoneRes.status()).toBe(400);

    const rotateRes = await request.post("/api/auth/rotate-credentials", {
      data: { currentPassword: "x", newPassword: "NewPassword123" },
    });
    expect(rotateRes.status()).toBe(401);

    const recoverRes = await request.post("/api/auth/operator-recover", {
      data: {
        adminCurrentPassword: "x",
        targetPhone: "0911223344",
        newPassword: "NewPassword123",
        verificationReason: "test check",
      },
    });
    expect(recoverRes.status()).toBe(401);

    const mediaGetRes = await request.get("/api/admin/media");
    expect(mediaGetRes.status()).toBe(401);

    const mediaPutRes = await request.put("/api/admin/media", {
      data: { reset: true },
    });
    expect(mediaPutRes.status()).toBe(401);

    const mediaUploadRes = await request.post("/api/admin/media/upload");
    expect(mediaUploadRes.status()).toBe(401);
  });
});

test("provider outage gives members a clear next step without setup details", async ({ page }) => {
  await page.route("**/api/auth/login", route => route.fulfill({
    status: 503,
    json: { ok: false, error: "Internal provider setup instructions" },
  }));
  await page.goto("/login");
  await page.getByLabel(/Mobile phone number/i).fill("0911223344");
  await page.getByLabel(/Password/i).fill("SyntheticTest123");
  const submit = page.getByRole("button", { name: /^Sign in$/i });
  await submit.click();
  await expect(page.getByTestId("login-error")).toHaveText(
    "Sign-in is temporarily unavailable. Please contact reception.",
  );
  await expect(submit).toBeEnabled();
  await expect(page).toHaveURL(/\/login/);
});
