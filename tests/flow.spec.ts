import { test, expect, Page } from "@playwright/test";
async function login(page: Page, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Email").fill("customer@acme.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}
test("login, create a ticket and find it in the queue", async ({ page }) => {
  await login(page, "DeskFlow123!");
  await page.getByRole("link", { name: "Tickets", exact: true }).click();
  await page.getByText("+ New ticket").click();
  const title = "Account export " + Date.now();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Description").fill("Please send my account export.");
  await page.getByText("Create ticket", { exact: true }).click();
  await expect(page.getByText(title)).toBeVisible();
});
test("wrong password shows an inline error", async ({ page }) => {
  await login(page, "wrong-pass");
  await expect(page.locator("form [role=alert]")).toContainText(
    "Incorrect email or password",
  );
});
