import { test, expect } from "@playwright/test";
test("generate, correct, complete, persist offline and undo deletion", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Generate routine", exact: true })
    .click();
  await page
    .getByLabel("Your routine", { exact: true })
    .fill("drink water and stretch, read notes for 15 min");
  await page.getByRole("button", { name: "Preview routine" }).click();
  await page.getByLabel("Task title").first().fill("Drink a glass of water");
  await page.getByRole("button", { name: "Add to my day" }).click();
  await page
    .getByRole("button", { name: "Toggle Drink a glass of water" })
    .click();
  await expect(page.locator(".metric").first()).toContainText("33%");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Toggle Drink a glass of water" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Edit task", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Delete task" }).click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(
    page.getByRole("button", { name: "Toggle Drink a glass of water" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(
    page.getByRole("button", { name: "Toggle Drink a glass of water" }),
  ).toBeVisible();
});
test("goals, templates, future dates and language preferences", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Quick task", { exact: true }).fill("Review notes");
  await page.getByLabel("Quick task", { exact: true }).press("Enter");
  await page.getByRole("link", { name: "Goals", exact: true }).first().click();
  await page.getByRole("button", { name: "Add goal" }).click();
  await page.getByRole("textbox").fill("Finish a chapter");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("link", { name: "Templates", exact: true }).click();
  await page.getByRole("button", { name: "Save selected day" }).click();
  await page.getByRole("textbox").fill("Reading day");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Next day").click();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.locator(".datenav")).toContainText("Tomorrow");
  await expect(
    page
      .locator(".routine")
      .getByRole("button", { name: "Review notes", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await page.getByLabel("Appearance").selectOption("light");
  await page.getByLabel("Language").selectOption("fr");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
});
test("mobile navigation and layout", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("link", { name: "Planner", exact: true }).click();
  await page.getByRole("button", { name: "Week view" }).click();
  await expect(page.locator(".grid7 button")).toHaveCount(7);
  await page.getByRole("button", { name: "Tomorrow", exact: true }).click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("link", { name: "History", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Previous days" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
