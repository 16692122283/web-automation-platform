const { test, expect } = require("@playwright/test");

test.describe("登录功能测试", () => {

    test.beforeEach(async ({ page }) => {
    await page.goto("http://localhost:3000/login.html");
});

test("测试用户登录成功", async ({ page }) => {

    await page.locator("#username").fill("admin");

    await page.locator("#password").fill("123456");

    await page.locator("#login").click();

    await expect(page.locator("#message")).toHaveText("登录成功");
});

test("测试用户登录失败", async ({ page }) => {

    await page.locator("#username").fill("admin");

    await page.locator("#password").fill("111111");

    await page.locator("#login").click();

    await expect(page.locator("#message")).toHaveText("用户名或密码错误");
});

});