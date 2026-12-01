
const { chromium } = require("playwright");
const { expect } = require("@playwright/test");

// 执行单个测试用例
async function runCase(testCase) {
    const browser = await chromium.launch({
        channel: "msedge",
        headless: false
    });

    const page = await browser.newPage();

    try {
        for (const step of testCase.steps) {
            switch (step.action) {
                case "goto":
                    await page.goto(step.url);
                    break;

                case "fill":
                    await page.locator(step.selector).fill(step.value);
                    break;

                case "click":
                    await page.locator(step.selector).click();
                    break;

                case "assertText":
                    await expect(page.locator(step.selector)).toHaveText(step.value);
                    break;

                default:
                    throw new Error(`不支持的操作类型：${step.action}`);
            }
        }

        return {
            success: true,
            caseId: testCase.id,
            caseName: testCase.name,
            message: "测试执行成功"
        };

    } catch (error) {
        return {
            success: false,
            caseId: testCase.id,
            caseName: testCase.name,
            message: error.message
        };

    } finally {
        await browser.close();
    }
}

module.exports = {
    runCase
};
