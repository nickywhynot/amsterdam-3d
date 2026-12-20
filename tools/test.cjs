const { chromium } = require("playwright-core")
const assert = require("node:assert/strict")
const port = process.env.PORT || 4193
async function exercise(b, w, h, reduced = false, blocked = false) {
  const page = await b.newPage({
    viewport: { width: w, height: h },
    isMobile: w < 760,
    hasTouch: w < 760,
    reducedMotion: reduced ? "reduce" : "no-preference",
  })
  const err = []
  page.on("pageerror", (e) => err.push(e.message))
  page.on("console", (e) => {
    if (e.type() === "error") err.push(e.text().slice(0,380))
  })
  page.on("requestfailed", (r) => {
    if (r.failure()?.errorText !== "net::ERR_ABORTED") err.push(r.url())
  })
  const name = "checks/" + w + (reduced ? "r" : "") + (blocked ? "b" : "")
  const ss = (n) => page.screenshot({ path: name + "-" + n + ".jpg", quality: 90 })
  page.setDefaultTimeout(7500)
  const click = (s) => page.locator(s).first().click()
  const wait = (t) => page.waitForTimeout(t)
  const settle = async (v, t = 400) => {
    await page.waitForSelector("html[data-view=" + v + "]:not(.unfolding)")
    await wait(t)
  }
  if (blocked)
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
  try {
    await page.goto("http://127.0.0.1:" + port + "/")
    await page.evaluate(() => document.fonts.ready)
    if (w < 760 || reduced) {
      await ss("poster")
      if (!reduced) {
        await click(".menu")
        await page.locator("nav").waitFor()
        await click(".menu")
      }
    }
    assert.equal(await page.locator("#activate").count(), 0)
    if (!reduced && !blocked) {
      await page.locator("html.live").waitFor({ timeout: 18000 })
      await click("#sound")
      await page.locator("#sound[aria-pressed=true]").waitFor()
      await click("#sound")
      await click("#cinema")
      await page.locator(".cinema").waitFor()
      await click(".exit")
      await wait(2450)
      await ss("rain")
    }
    if (w > 1150 && !reduced && !blocked) await page.mouse.wheel(0, 200)
    else await click(".invite button")
    await settle("rooms", 460)
    await ss("rooms")
    await click('.mark[data-hall="1"]')
    await settle("detail", 820)
    await ss("photo")
    assert.equal(await page.inputValue("[name=hall]"), "1")
    await click('[data-slide="1"]')
    assert.equal(await page.locator("#current").textContent(), "02")
    await click(".enlarge")
    await page.waitForSelector(".expand")
    await page.keyboard.press("Escape")
    assert.equal(await page.locator(".expand").count(), 0)
    const date = page.locator("[name=date]")
    await date.fill("2030-10-25")
    await page.locator("[name=time]").fill("19:30")
    await click('[data-n="1"]')
    await click("#request .primary")
    await page.waitForSelector(".draft textarea")
    const text = await page.locator(".draft textarea").inputValue()
    assert(text.includes("Второй этаж") && text.includes("19:30") && text.includes("5."))
    assert.equal(
      await page.getAttribute(".official", "href"),
      "https://amsterdam63.ru/index/onlajn-bronirovanie.html",
    )
    await ss("draft")
    await click(".edit")
    await click("#close")
    await settle("rooms", 650)
    for (let i of [0, 2]) {
      await click('.option[data-hall="' + i + '"]')
      await settle("detail", 740)
      assert.equal(await page.inputValue("[name=hall]"), String(i))
      await click(".gallery .back")
      await settle("rooms", 680)
    }
    await click(".party")
    await settle("detail", 700)
    await page.locator("#cause").waitFor()
    await click("#close")
    await settle("rooms", 420)
    await click(".directory .back")
    await settle("street")
    await click(".book")
    await settle("detail", 670)
    assert.equal(await page.inputValue("[name=hall]"), "-1")
    await click("#close")
    await settle("street", 790)
    const bound = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth,
      v: innerWidth,
      live: document.documentElement.classList.contains("live"),
    }))
    assert.equal(bound.w, bound.v)
    console.log("passed", w, h, { reduced, blocked }, bound, err)
    if (!blocked) assert.deepEqual(err, [])
  } catch (e) {
    await ss("error")
    console.error("test fail", w, { err }, e)
    process.exitCode = 1
  } finally {
    await page.close()
  }
}
;(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true })
  try {
    const sizes = process.argv.slice(2).map((s) => s.split("x").map(Number))
    for (let dims of sizes.length
      ? sizes
      : [
          [1440, 900],
          [390, 844],
          [320, 640, 1],
          [1280, 720, 1],
          [390, 844, 0, 1],
        ])
      await exercise(b, ...dims)
  } finally {
    await b.close()
  }
})()
