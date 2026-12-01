const { test, expect } = require("@playwright/test");
test("启动 Microsoft Edge 并打开网页", async ({ page }) => {
    await page.goto("https://playwright.dev/");
    await expect(page).toHaveTitle(/Playwright/);
});