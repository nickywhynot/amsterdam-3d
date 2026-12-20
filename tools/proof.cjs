const { chromium } = require("playwright-core")
;(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true })
  try {
    const w = Number(process.env.W || 1160),
      h = Number(process.env.H || 725)
    const p = await b.newPage({ viewport: { width: w, height: h } })
    p.on("console", (m) => {
      if (m.type() !== "log" || m.text().includes("DETAIL")) console.log(m.text().slice(-1100))
    })
    p.on("pageerror", (m) => console.log(m.message))
    await p.goto("http://127.0.0.1:4193/?proof")
    await p.waitForFunction(() => window.paint, null, { timeout: 12500 })
    await p.waitForTimeout(740)
    console.log(
      await p.evaluate(() => {
        let gl = document.querySelector("canvas").getContext("webgl2")
        return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)
      }),
    )
    for (let i of process.argv.slice(2)) {
      let a = i.split(",").map(Number)
      if (process.env.MOVIE) await p.evaluate(() => document.documentElement.classList.add("cinema"))
      if (process.env.MOVIE) a = [a[0], 0, 0, "street", 1, 0, 1]
      await p.evaluate(async (ar) => {
        window.paint(...ar)
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      }, a)
      await p.screenshot({ path: "checks/v" + i + ".jpg", quality: 94 })
    }
  } finally {
    await b.close()
  }
})()
