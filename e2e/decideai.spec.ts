import { test, expect, Page } from "@playwright/test";

async function startBlank(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start from blank" }).click();
  await expect(page).toHaveURL(/\/decision\//);
}

async function startPreset(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name, exact: false }).first().click();
  await expect(page).toHaveURL(/\/decision\//);
}

test.describe("US1 — manual build, live scoring, persistence", () => {
  test("preset scores recompute live and survive a reload", async ({ page }) => {
    await startPreset(page, "Relocation");

    const cityACost = page.getByLabel("Score for City A on Cost of living");
    const cityBCost = page.getByLabel("Score for City B on Cost of living");
    await cityACost.fill("9");
    await cityBCost.fill("4");

    // Ranking panel reflects a leader.
    await expect(page.getByText("Ranking")).toBeVisible();
    await expect(page.getByText("★ Leading")).toBeVisible();

    // Reload — value persisted from localStorage.
    await page.reload();
    await expect(page.getByLabel("Score for City A on Cost of living")).toHaveValue("9");
  });
});

test.describe("US2 — AI generates an editable matrix (stubbed)", () => {
  test("generate fills options, scores, and a verdict", async ({ page }) => {
    await startBlank(page);

    await page
      .getByPlaceholder("e.g. I have two job offers")
      .fill("Two job offers, Berlin vs Lisbon.");
    await page.getByRole("button", { name: "Generate matrix" }).click();

    // Stub returns Berlin/Lisbon with a verdict.
    await expect(page.getByLabel("Option name").first()).toHaveValue("Berlin offer");
    await expect(page.getByText("AI verdict")).toBeVisible();
    await expect(
      page.getByLabel("Score for Berlin offer on Salary")
    ).toHaveValue("9");

    // AI output is editable — overwrite a score.
    const cell = page.getByLabel("Score for Berlin offer on Salary");
    await cell.fill("5");
    await expect(cell).toHaveValue("5");
  });
});

test.describe("Constitution II — bad AI output never breaks the UI", () => {
  test("server error shows a friendly message and preserves the matrix", async ({
    page,
  }) => {
    await startPreset(page, "Relocation");

    // Set a user score we expect to remain untouched.
    const userCell = page.getByLabel("Score for City A on Cost of living");
    await userCell.fill("7");

    // Force the AI endpoint to fail.
    await page.route("**/api/ai", (route) =>
      route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({
          ok: false,
          error: "The assistant couldn't produce a clean result. Your matrix is unchanged — try again.",
          code: "invalid_ai_output",
        }),
      })
    );

    await page.getByPlaceholder("e.g. I have two job offers").fill("fill the scores");
    await page.getByRole("button", { name: "Refine matrix" }).click();

    // Scope to our error banner (Next also renders an empty route-announcer alert).
    await expect(page.getByText(/your matrix is unchanged/i)).toBeVisible();
    // User's score is preserved.
    await expect(page.getByLabel("Score for City A on Cost of living")).toHaveValue("7");
  });
});

test.describe("US4 — duplicate creates an independent copy", () => {
  test("editing the copy does not affect the original", async ({ page }) => {
    await startPreset(page, "Job offer");

    // Rename the original's first option so we can tell them apart.
    const firstOption = page.getByLabel("Option name").first();
    await firstOption.fill("ORIGINAL-A");
    await page.goto("/");

    // Duplicate it.
    await page.getByRole("button", { name: "Duplicate" }).first().click();
    const items = page.locator("ul li");
    await expect(items).toHaveCount(2);

    // Open the copy and change its first option.
    await page.getByText("(copy)").click();
    await expect(page).toHaveURL(/\/decision\//);
    const copyOption = page.getByLabel("Option name").first();
    await expect(copyOption).toHaveValue("ORIGINAL-A");
    await copyOption.fill("COPY-A");

    // Back home, open the original — unchanged.
    await page.goto("/");
    await page
      .locator("li")
      .filter({ hasText: "Job offer comparison" })
      .filter({ hasNotText: "(copy)" })
      .getByRole("button")
      .first()
      .click();
    await expect(page.getByLabel("Option name").first()).toHaveValue("ORIGINAL-A");
  });
});
