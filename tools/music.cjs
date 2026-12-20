// Synthesised stereo stems. 16 bars at 80 bpm, original late-evening piano.
const fs = require("node:fs"),
  { spawnSync } = require("node:child_process")
const rate = 44100,
  pi = 2 * Math.PI
let seed = 1234567
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5
const stereo = (n) => new Float32Array(Math.round(n * rate) * 2)
function output(stem, buffer, peak) {
  let max = 0
  for (let i = 0; i < buffer.length; i++) max = Math.max(max, Math.abs(buffer[i]))
  for (let i = 0; i < buffer.length; i++) buffer[i] *= peak / max
  const r = spawnSync(
    process.env.FFMPEG || "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(rate),
      "-ac",
      "2",
      "-i",
      "-",
      "-acodec",
      "libmp3lame",
      "-b:a",
      "160k",
      "public/media/" + stem + ".mp3",
    ],
    { input: Buffer.from(buffer.buffer), windowsHide: true },
  )
  if (r.status !== 0) throw Error(r.error || r.stderr)
}
const rain = stereo(10)
for (let j = 0; j < 2; j++) {
  let a = 0,
    b = 0,
    c = 0,
    d = 0
  for (let i = j; i < rain.length; i += 2) {
    let n = rand()
    a = 0.975 * a + 0.025 * n
    b = 0.65 * b + 0.35 * n
    c = 0.998 * c + 0.002 * n
    d = 0.86 * d + 0.14 * n
    rain[i] =
      (0.29 * b + 0.042 * n + 2.06 * a + 2.4 * c + 0.75 * d) *
      (0.87 + Math.sin(((pi * i) / rain.length) * 2) * 0.07)
  }
}
for (let n = 0; n < 1250; n++) {
  const start = Math.floor((rand() + 0.5) * rate * 10),
    pan = rand() + 0.5,
    f = 650 + 4100 * (rand() + 0.5) ** 2,
    level = (rand() + 0.5) ** 3 * 0.55
  for (let j = 0; j < 2900; j++) {
    const t = j / rate,
      d = (Math.sin(pi * t * (f + 370 * t)) * 0.42 + rand()) * level * Math.exp(-t * 95)
    const off = ((start + j) * 2) % rain.length
    rain[off] += pan * d
    rain[off + 1] += (1 - pan) * d
  }
}
output("rain", rain, 0.38)
function note(track, start, f, gain, decay, pos, harmonics) {
  const count = Math.floor(rate * Math.min(6, decay * 8))
  for (let i = 0; i < count; i++) {
    const t = i / rate,
      k = ((Math.floor(rate * start) + i) * 2) % track.length
    let tone = 0
    for (let n = 0; n < harmonics.length; n++)
      tone +=
        Math.sin(pi * t * f * harmonics[n][0]) * harmonics[n][1] * Math.exp((-t / decay) * (1 + n * 0.55))
    const y = tone * gain * (1 - Math.exp(-t * 290))
    track[k] += y * (1 - pos)
    track[k + 1] += y * pos
  }
}
const song = stereo(48)
const keyboard = [
  [1, 1],
  [1.003, 0.24],
  [2, 0.36],
  [3.001, 0.17],
  [4.012, 0.1],
  [6.033, 0.048],
]
const chords = [
  [38, 53, 57, 60, 64],
  [43, 53, 59, 64, 69],
  [36, 52, 55, 59, 62],
  [33, 49, 55, 60, 65],
  [38, 53, 57, 60, 64],
  [43, 53, 59, 64, 68],
  [36, 52, 55, 59, 62],
  [41, 52, 57, 60, 67],
  [35, 50, 53, 57, 62],
  [40, 50, 56, 60, 65],
  [33, 48, 55, 59, 64],
  [45, 49, 55, 58, 64],
  [38, 48, 53, 57, 64],
  [43, 53, 59, 62, 69],
  [36, 52, 55, 59, 64],
  [33, 49, 55, 58, 65],
]
const melody = [
  [76, 74, 72],
  [71, 74],
  [67, 71, 74],
  [73],
  [69, 72, 76],
  [80, 79],
  [76, 74, 71],
  [69],
  [74, 77],
  [76, 72, 71],
  [69, 72, 71],
  [67],
  [64, 69, 72],
  [71, 74],
  [76, 79, 74],
  [73, 70],
]
const freq = (n) => 440 * 2 ** ((n - 69) / 12)
chords.forEach(([bass, ...keys], bar) => {
  const start = bar * 3
  note(song, start, freq(bass), 0.42, 0.51, 0.5, [
    [1, 1],
    [2, 0.6],
    [3, 0.22],
  ])
  note(song, start + 1.53, freq(bass + 7), 0.21, 0.38, 0.48, keyboard)
  keys.forEach((n, j) =>
    note(song, start + 0.21 + j * 0.032, freq(n), 0.17, 0.82, 0.39 + rand() * 0.23, keyboard),
  )
  melody[bar].forEach((n, j) =>
    note(song, start + [0.37, 1.29, 1.87][j], freq(n), 0.21, 0.71, 0.64, keyboard),
  )
})
for (let i = 0; i < song.length; i++)
  song[i] +=
    song[(i + song.length - 10977) % song.length] * 0.19 +
    song[(i + song.length - 25698) % song.length] * 0.095
output("evening", song, 0.5)
