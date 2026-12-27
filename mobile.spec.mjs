import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [375, 667],
  [393, 852],
  [844, 390],
]) {
  test("Fielding " + width, async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:4175");
    const $ = (s) => page.locator(s);
    expect(
      await page.evaluate(
        () =>
          document.body.scrollHeight <= innerHeight &&
          document.body.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await $("#settings").tap();
    await $("#mode").selectOption({ label: "Double play" });
    await page.getByText("Apply & reset").tap();
    await $("#go").tap();
    await expect($("#msg")).toContainText("Grounder");
    await $("#stats").tap();
    const t = await $("time").innerText();
    await page.waitForTimeout(200);
    expect(await $("time").innerText()).toBe(t);
    await page.getByText("Return").tap();
    await $("#retry").tap();
    await expect($("#type")).toContainText("Double play");
    await expect($("#go")).toContainText("Next play", { timeout: 9000 });
    expect(errors).toEqual([]);
    await page.close();
  });
}
