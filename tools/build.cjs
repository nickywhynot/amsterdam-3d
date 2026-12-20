const esbuild = require("esbuild")
const opts = {
  entryPoints: ["src/app.js"],
  outdir: "public",
  bundle: true,
  splitting: true,
  format: "esm",
  target: "es2020",
  chunkNames: "part-[name]-[hash]",
  minify: true,
  legalComments: "eof",
  logLevel: "info",
}
esbuild.build(opts).catch(() => (process.exitCode = 1))
