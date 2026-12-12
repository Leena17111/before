import { test, expect } from "@playwright/test";
test("student workflow", async ({ page: p }) => {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await p.goto("/");
  await click("Brain Dump");
  await click("Try an example");
  await click("Extract responsibilities");
  await expect(p.getByLabel("Due date")).toHaveCount(3);
  await p.keyboard.press("Escape");
  await click("Smart Planner");
  await click("Generate plan");
  await expect(p.getByText("Optimal plan")).toBeVisible();
  await click("Overview");
  await click("Complete Clean AC filter");
  await click("Confirm completion");
  await click("Timeline");
  await click("History");
  await expect(p.getByText("Clean AC filter")).toHaveCount(2);
  await click("Scan");
  await p.locator("input[type=file]").setInputFiles("public/receipt.png");
  await expect(p.getByLabel("Actual cost")).toHaveValue("85");
  await click("Confirm and save");
  await click("Insights");
  await expect(p.getByText("RM 392", { exact: true })).toBeVisible();
  await p.reload();
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Menu");
  await click("My Life");
  await expect(
    p.getByText("Perodua Myvi service", { exact: true }),
  ).toBeVisible();
});

test("subscription screenshot autofills an editable draft", async ({
  page: p,
}) => {
  await p.goto("/");
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("My Life");
  await click("Add belonging");
  await p
    .getByLabel("Belonging image")
    .setInputFiles("public/subscription.png");
  const dialog = p.getByRole("dialog");
  await expect(dialog.getByLabel("Name")).toHaveValue("Spotify");
  await expect(dialog.getByLabel("Category")).toHaveValue("Subscriptions");
  await expect(dialog.getByLabel("Next renewal")).toHaveValue("2027-01-18");
  await expect(dialog.getByLabel("Subscription price")).toHaveValue("15.9");
  await dialog.getByLabel("Name").fill("Spotify Student");
  await click("Save belonging");
  await p.reload();
  await click("My Life");
  await p.getByText("Spotify Student").click();
  await expect(p.getByText(/Next renewal · 18 Jan 2027/)).toBeVisible();
});
