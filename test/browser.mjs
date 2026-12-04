// Run against npm run preview with CHROME_PATH pointing to a Chromium executable.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1280, height: 800 },
      hasTouch: mobile,
      isMobile: mobile,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.PREVIEW_URL || "http://localhost:4173");
    await page.locator(".person").first().waitFor();
    assert.equal(await page.locator(".person").count(), 32);
    const transform = () =>
      page
        .locator(".react-flow__viewport")
        .evaluate((el) => el.style.transform);
    const k = async () =>
      Number((await transform()).match(/scale\(([^)]+)/)[1]);
    const initial = await k();
    await page.getByRole("button", { name: "Zoom in", exact: true }).click();
    assert.ok((await k()) > initial);
    await page.getByRole("button", { name: "Fit tree" }).click();
    assert.equal(await k(), initial);
    if (mobile) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [
        { x: 145, y: 350 },
        { x: 205, y: 350 },
      ]);
      await touch("touchMove", [
        { x: 115, y: 350 },
        { x: 235, y: 350 },
      ]);
      await touch("touchEnd", []);
      assert.ok((await k()) > initial, "pinch increases zoom");
    } else {
      const before = await transform();
      await page.mouse.move(180, 300);
      await page.mouse.down();
      await page.mouse.move(235, 350, { steps: 5 });
      await page.mouse.up();
      assert.notEqual(await transform(), before);
    }
    const firstPerson = page.getByRole("button", {
      name: "Ruth Ellis",
      exact: true,
    });
    await firstPerson.click();
    await page.locator(".profile").waitFor();
    assert.match(await page.locator(".profile h2").innerText(), /Ruth Ellis/);
    assert.ok((await page.locator(".canopy-connectors path").count()) > 0);
    await page.getByRole("searchbox").fill("Maya");
    await page.locator(".results button").first().click();
    assert.match(page.url(), /person=I9/);
    await page.getByLabel("Viewing as", { exact: true }).selectOption("I11");
    assert.match(await page.locator(".profile").innerText(), /First cousin/);
    await page.reload();
    await page.locator(".profile").waitFor();
    assert.equal(await k(), 1.8);
    await page.getByRole("button", { name: "People", exact: true }).click();
    assert.equal(await page.locator(".card").count(), 32);
    assert.ok(
      await page
        .locator(".card img")
        .first()
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    );
    await page.getByRole("button", { name: "Map", exact: true }).click();
    assert.equal(await page.locator(".map g").count(), 3);
    await page.locator(".list button").first().click();
    await page.locator(".profile").waitFor();
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      ),
      false,
    );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      mobile ? "Mobile touch checks passed" : "Desktop checks passed",
    );
  }
} finally {
  await browser.close();
}
