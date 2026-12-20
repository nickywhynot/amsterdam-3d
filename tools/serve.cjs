const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path")
const root = path.resolve(__dirname, "../public")
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  jpg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  txt: "text/plain",
  mp3: "audio/mpeg",
}
const port = Number(process.env.PORT || 4193)
const site = http.createServer((req, res) => {
  try {
    const rel = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname)
    const file = path.resolve(root, "." + (rel === "/" ? "/index.html" : rel))
    const ext = path.extname(file).slice(1)
    if (!file.startsWith(root + path.sep) || !Object.hasOwn(types, ext) || !fs.statSync(file).isFile())
      throw Error()
    res.writeHead(200, {
      "Content-Type": types[ext],
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    })
    fs.createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404)
    res.end("Not found")
  }
})
const url = "http://127.0.0.1:" + port + "/"
function launch() {
  if (process.argv.includes("--open"))
    require("child_process").spawn("explorer.exe", [url], { windowsHide: true })
}
site.on("error", async (e) => {
  if (
    e.code === "EADDRINUSE" &&
    (
      await fetch(url)
        .then((r) => r.text())
        .catch(() => "")
    ).includes("amsterdam-rain")
  )
    launch()
  else throw e
})
site.listen(port, "127.0.0.1", () => {
  console.log(url)
  launch()
})
