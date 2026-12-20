const { chromium } = require("playwright-core")
const fs = require("node:fs"),
  { spawn } = require("node:child_process"),
  { once } = require("node:events")
const fps = 30,
  w = 1440,
  h = 900,
  secs = 16
const ff = process.env.FFMPEG || "ffmpeg"
;(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true })
  const out = spawn(
    ff,
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-framerate",
      String(fps),
      "-i",
      "-",
      "-stream_loop",
      "-1",
      "-i",
      "public/media/rain.mp3",
      "-i",
      "public/media/evening.mp3",
      "-filter_complex",
      "[1:a]volume='if(lt(t,7),0.66,max(0.13,0.66-0.18*(t-7)))':eval=frame[r];[2:a]volume='0.52+0.33*min(1,max(0,(t-7)/3))':eval=frame[k];[r][k]amix=inputs=2:normalize=0,afade=t=in:st=0:d=0.42,afade=t=out:st=14.75:d=1.18[m]",
      "-map",
      "0:v",
      "-map",
      "[m]",
      "-t",
      String(secs),
      "-vf",
      "fade=t=in:st=0:d=0.36,fade=t=out:st=15.2:d=0.8",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "19",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "preview/Amsterdam.mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
  )
  const finished = once(out, "exit")
  out.stdin.on("error", () => {})
  try {
    const page = await b.newPage({ viewport: { width: w, height: h } })
    page.on("pageerror", (e) => console.error(e.message))
    await page.goto("http://127.0.0.1:4193/?proof")
    await page.waitForFunction(() => window.paint)
    await page.evaluate(() => document.fonts.ready)
    await page.addStyleTag({
      content:
        "*{transition:none!important;animation:none!important} #cinema, #activate{display:none!important}",
    })
    await page.evaluate(() => {
      const $ = (q) => document.querySelector(q)
      $("#sound").setAttribute("aria-pressed", "true")
      $("#sound span").textContent = "Звук включён"
      const ramp = (a, b, t) => {
        const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
        return x * x * (3 - 2 * x)
      }
      window.shot = (t) => {
        const p = ramp(7.10, 9.40, t),
          q = ramp(11.62, 12.84, t)
        const noUI = ramp(1.35, 2.15, t) * (1 - ramp(5.96, 6.72, t))
        const facade = 1 - ramp(6.96, 7.59, t),
          desc = ramp(8.67, 9.52, t) * (1 - ramp(11.45, 12.0, t))
        const detail = ramp(12.49, 13.28, t)
        const which = t < 7.6 ? "street" : t < 12.49 ? "rooms" : "detail"
        window.paint(t, p, q, which, 1, 0, noUI)
        for (const el of ["header", "footer"]) $(el).style.opacity = 1 - noUI
        $(".shade").style.opacity = 1 - noUI * 0.95
        $("#street").style.opacity = facade * (1 - noUI)
        $("#rooms").style.opacity = desc
        $(".directory").style.translate = (1 - desc) * 65 + "px 0"
        $("#detail").style.opacity = detail
        $("aside").style.translate = (1 - detail) * 310 + "px 0"
      }
    })
    const cdp = await page.context().newCDPSession(page)
    for (let i = 0; i < secs * fps; i++) {
      if (out.exitCode !== null) throw Error("encoder stopped")
      await page.evaluate((t) => window.shot(t), i / fps)
      const res = await cdp.send("Page.captureScreenshot", {
        format: "jpeg",
        quality: 94,
        fromSurface: true,
        optimizeForSpeed: true,
      })
      const bytes = Buffer.from(res.data, "base64")
      if (!out.stdin.write(bytes)) await once(out.stdin, "drain")
      if (i % 90 === 0) console.log(i + "/" + secs * fps)
      if ([24, 113, 179, 250, 319, 416].includes(i))
        fs.writeFileSync("checks/take-" + i + ".jpg", bytes)
    }
  } finally {
    out.stdin.end()
    await b.close()
  }
  const [result] = await finished
  if (result) throw Error("encoder failed")
  console.log("bytes", fs.statSync("preview/Amsterdam.mp4").size)
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
