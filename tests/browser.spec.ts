import { test, expect } from "@playwright/test";
test("course, practice, review and refresh", async ({ page }) => {
  await page.goto("/");
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator(".course")).toHaveCount(12);
  await click("Start lesson");
  await click("Start exercise");
  for (let i = 0; i < 3; i++) {
    const id = await page
      .locator("[role=button]:has(circle)")
      .first()
      .getAttribute("aria-label");
    await click("EBGDAE"[Number(id!.split(" ")[1]) - 1]);
    if (i < 2) await click("Next question →");
  }
  await click("Finish lesson");
  await page.reload();
  await expect(page.locator(".hero")).toContainText("Lesson 2");
  await click("Practice");
  await page.getByLabel("Exercise").selectOption("Locate a note");
  await click("Start practice");
  const c = page.getByRole("button", { name: "String 2 fret 1", exact: true });
  if (test.info().project.name === "phone") await c.tap();
  else await c.press("Enter");
  await expect(page.getByText("Correct", { exact: true })).toBeVisible();
  await click("Review");
  await expect(
    page.getByRole("heading", { name: "Daily review" }),
  ).toBeVisible();
  await click("Progress");
  await expect(page.getByText("100%").first()).toBeVisible();
});
test("no page overflow and device failure fallback", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: () => Promise.reject(new Error("Permission denied")),
        enumerateDevices: async () => [],
      },
    }),
  );
  await page.goto("/");
  for (const name of ["Learn", "Practice", "Explore", "Settings"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  await page.getByText("Enable microphone").click();
  await expect(page.getByText(/Permission denied/)).toBeVisible();
  const res = await page.request.get("/manifest.webmanifest");
  expect((await res.json()).display).toBe("standalone");
});
test("training tabs scroll within the player and ear choices stay hidden", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Technique", exact: true }).click();
  await page.locator(".studio .course").first().click();
  await page.locator(".studio .strip").first().click();
  await expect(page.locator(".score")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Ear", exact: true }).click();
  await page
    .locator(".strip")
    .filter({ hasText: "Intervals in motion" })
    .click();
  await expect(
    page.getByRole("button", { name: "Listen", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Major 2nd" })).toHaveCount(0);
});
