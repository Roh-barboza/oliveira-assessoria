import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { once } from "node:events";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { browserExecutablePath } from "../scripts/browser-path.mjs";

await import("../scripts/build-public.mjs");
process.env.SITE_ROOT = "dist-pincio-public";
process.env.PORT = "0";
const { server } = await import("../scripts/serve.mjs");
if (!server.listening) await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port;
const output = "test-results/cinema";
const errors = [];
let browser;
try {
  await mkdir(output, { recursive: true });
  browser = await chromium.launch({ executablePath: browserExecutablePath() });
  const context = await browser.newContext();
  await context.route(url => url.origin !== origin, route => route.abort());
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  const control = page.locator(".cinema-control");
  const flight = page.locator("#flight");
  const capture = () => flight.evaluate(el => el.toDataURL());

  for (const [width, height] of [[1440,900], [390,844], [320,740], [768,1024], [850,780], [1024,768], [1920,900]]) {
    await page.setViewportSize({ width, height });
    await page.goto(origin);
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".cinema-scene img").evaluate(img => img.decode());
    await control.click();
    assert.equal(await control.getAttribute("aria-label"), "Retomar animação");
    assert.equal(await page.locator(".floating-contact").isVisible(), false);
    assert.equal(await page.locator(".hero-actions a:visible").count(), 2);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    if (width === 390 || width === 1440) {
      const frozen = await capture();
      await page.waitForTimeout(250);
      assert.ok(await capture() === frozen, "pause freezes animation");
      await control.click();
      assert.equal(await control.getAttribute("aria-label"), "Pausar animação");
      await page.waitForFunction(last => document.querySelector("#flight").toDataURL() !== last, frozen);
      await page.evaluate(() => Promise.all(document.querySelector(".hero-copy").getAnimations({subtree:true})
        .filter(a => Number.isFinite(a.effect.getComputedTiming().endTime)).map(a => a.finished)));
      await page.screenshot({ path: output + "/inicio-" + width + ".png" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await control.waitFor({state:"visible"});
      await page.waitForFunction(last => document.querySelector("#flight").toDataURL() !== last, await capture());
      assert.ok(await flight.isVisible());
      await page.locator(".passport-photo").scrollIntoViewIfNeeded();
      await page.locator(".passport-photo").evaluate(img => img.decode());
      await page.screenshot({ path: output + "/passaporte-" + width + ".png" });

      const cards = page.locator("#servicos-italianos .service-card");
      const services = ["aire", "fast-it", "estado-civil", "montagem-pasta-processual"];
      assert.equal(await cards.count(), services.length);
      for (const [index, service] of services.entries()) {
        const card = cards.nth(index);
        assert.equal(await card.getAttribute("href"), "servicos/" + service + ".html");
        await card.evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
        await page.locator(".floating-contact").waitFor({state:"hidden"});
        const photo = card.locator("img");
        assert.equal(await photo.getAttribute("loading"), "lazy");
        await photo.evaluate(img => img.decode());
        const start = await photo.evaluate(img => getComputedStyle(img).transform);
        await page.waitForFunction(({index, start}) => {
          const img = document.querySelectorAll("#servicos-italianos img")[index];
          return getComputedStyle(img).transform !== start;
        }, {index, start}, {timeout:3000});
        assert(await card.evaluate(el => {
          const box = el.getBoundingClientRect();
          return el.scrollHeight <= el.clientHeight && el.contains(document.elementFromPoint(
            box.left + box.width / 2, box.top + box.height / 2));
        }));
      }
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
    for (const path of ["/", "/servicos.html"]) {
      if (path !== "/") await page.goto(origin + path);
      await page.emulateMedia({reducedMotion:"reduce"});
      if (width === 390) {
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
        assert.deepEqual(axe.violations.map(v => v.id), []);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    }
    await page.emulateMedia({reducedMotion:"no-preference"});
    console.log("OK " + width);
  }
  await page.locator("#catalog-search").fill("zzzz");
  assert.ok(await page.locator("#catalog-empty").isVisible());
  await page.locator('.catalog-hero a[href="#brasil"]').click();
  assert.ok(await page.locator("#brasil").isVisible());
  assert.equal(await page.locator("#catalog-search").inputValue(), "");
  await page.locator('.catalog-section a[href="/#contato"]').click();
  await page.waitForURL(origin + "/#contato");
  assert.ok(await page.locator("#consular-form").isVisible());
  assert.deepEqual(errors, []);
  console.log("PASS cinema, motion controls, responsive layout, catalog navigation and accessibility.");
} finally {
  await browser?.close();
  server.close();
}
