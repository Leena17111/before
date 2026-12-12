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
