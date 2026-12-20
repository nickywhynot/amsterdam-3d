const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const root = document.documentElement,
  prefers = window.matchMedia("(prefers-reduced-motion: reduce)"),
  small = matchMedia("(max-width:759px) and (max-aspect-ratio:108/100)")
const params = new URLSearchParams(location.search),
  proof = params.has("proof")
const data = [
  { name: "Первый этаж", desc: "Столики у окна и стена с фотографиями", photos: [896, 893, 894, 895, 897] },
  {
    name: "Второй этаж",
    desc: "Красные портьеры, диваны и сцена",
    photos: [855, 857, 858, 863, 850, 860, 861, 862, 851, 852, 856, 859, 853, 854, 864, 865],
  },
  { name: "VIP-зал", desc: "Отдельная комната с общим столом", photos: [889, 886, 887, 888, 890, 891, 892] },
  { name: "Амстердам", photos: [845, 841, 855, 896, 889] },
]
const lead = (n) => String(n).padStart(2, "0")
const arrow = '<svg class="icon" viewBox="0 0 24 24"><use href="#arr"/></svg>'
for (const svg of $$(".icon")) svg.setAttribute("viewBox", "0 0 24 24")
for (let i = 0; i < 3; i++) {
  const r = data[i],
    n = lead(i + 1)
  $(".markers").insertAdjacentHTML(
    "beforeend",
    '<button class="mark" data-hall="' + i + '" aria-label="' + r.name + ' на макете">' + n + "</button>",
  )
  $(".options").insertAdjacentHTML(
    "beforeend",
    '<button class="option" data-hall="' +
      i +
      '"><small>' +
      n +
      "</small><span><strong>" +
      r.name +
      "</strong><p>" +
      r.desc +
      '</p></span><b class="round">' +
      arrow +
      "</b></button>",
  )
}
let view = "street",
  room = 1,
  scene,
  pending,
  frame = 0,
  last = 0,
  time = 0.01,
  story = 0,
  p = 0,
  q = 0,
  px = 0,
  py = 0,
  mx = 0,
  my = 0,
  hover = 0,
  film = 0,
  selected = 1,
  explicit = false
let clip = null,
  timeoutId,
  ticket = 0,
  cooling = 0
const form = $("#request"),
  fields = form.elements
let index = 0,
  fieldMode = false,
  cinema = false,
  expanded = false,
  menu = false
const smooth = (x) => x * x * (3 - 2 * x)
const clamp = (x) => Math.max(0, Math.min(x, 1))
function focusAt(el) {
  if (el) el.focus({ preventScroll: true })
}
function info(str) {
  clearTimeout(timeoutId)
  $("#message").textContent = str
  timeoutId = setTimeout(() => ($("#message").textContent = ""), 4300)
}
function mark(i) {
  selected = i
  for (const el of $$("[data-hall]")) el.classList.toggle("chosen", Number(el.dataset.hall) === i)
}
mark(1)
function show(n) {
  view = n
  root.dataset.view = n
  for (const el of $$("main>section")) el.inert = el.id !== n
  if (n === "detail") {
    $("#detail").scrollTop = 0
    $("aside").scrollTop = 0
  }
}
function toggleMenu(on) {
  menu = on
  root.classList.toggle("opened", on)
  $(".menu").setAttribute("aria-expanded", on)
  $(".menu").setAttribute("aria-label", on ? "Закрыть меню" : "Открыть меню")
  $("main").inert = on
  $("footer").inert = on
  $(".actions").inert = on
}
function setCinema(on) {
  cinema = on
  root.classList.toggle("cinema", on)
  $("main").inert = on
  $("header").inert = on
  $("footer").inert = on
  if (on) {
    story = 0.4
    focusAt($(".exit"))
  } else {
    film = 0
    render()
  }
}
function expand(on) {
  expanded = on
  root.classList.toggle("expand", on)
  $(".enlarge").setAttribute("aria-pressed", on)
  $(".enlarge").setAttribute("aria-label", on ? "Свернуть фотографию" : "Развернуть фотографию")
  $("aside").inert = on
  $(".enlarge use").setAttribute("href", on ? "#cross" : "#full")
  $("#detail").scrollTop = 0
}
function slide(n = 0) {
  const item = data[room === -1 ? 3 : room]
  const count = item.photos.length
  index = (count + n) % count
  const img = $("#photo")
  img.src = "media/" + item.photos[index] + ".jpg"
  img.alt = item.name + " — фото " + (index + 1)
  img.style.objectPosition = item.photos[index] === 855 ? "87% center" : "center"
  $("#current").textContent = lead(index + 1)
  $("#count").textContent = lead(count)
  $(".pictures").style.setProperty("--fill", (100 * (index + 1)) / count + "%")
  $(".caption h2").innerHTML = item.name.replace(" этаж", " <em>этаж</em>")
  const next = new Image()
  next.src = "media/" + item.photos[(index + 1) % count] + ".jpg"
}
function edit() {
  $(".draft").hidden = true
  form.hidden = false
  $("#formTitle").textContent = fieldMode ? "Ваш праздник" : "Бронь столика"
}
function configure(i, banquet = false) {
  fieldMode = banquet
  room = i
  if (i >= 0) mark(i)
  fields.hall.value = i
  $(".occasion").hidden = !banquet
  fields.cause.disabled = !banquet
  fields.date.min = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Samara" }).format(new Date())
  edit()
  slide()
}
const active = () => Boolean(scene && (!prefers.matches || explicit))
function progress(current, target, duration, done) {
  if (!active() || duration === 0 || Math.abs(current - target) < 0.001) {
    clip = null
    done?.()
    return null
  }
  return { start: performance.now(), from: current, to: target, ms: duration, done }
}
let backAt = "rooms"
function change(target, i = null) {
  toggleMenu(false)
  if (cinema) setCinema(false)
  if (expanded) {
    expand(false)
    if (target === "back") return
  }
  if (target === "back") target = view === "detail" ? backAt : "street"
  if (i !== null || target === "reserve" || target === "banquet") {
    backAt = view === "street" ? "street" : "rooms"
    const direct = i === null
    configure(direct ? -1 : i, target === "banquet")
    if (backAt === "rooms" && !direct && active()) {
      show("zoom")
      clip = progress(q, 1, 1000, () => {
        show("detail")
        focusAt($(".caption h2"))
      })
    } else {
      clip = null
      q = 0
      show("detail")
      focusAt($(".caption h2"))
    }
  } else {
    const was = view
    if (was === "street" && target === "rooms" && !scene && !prefers.matches && small.matches)
      startStage(false)
    if (target === "street") {
      show("street")
      q = 0
      clip = progress(p, 0, Math.round(1870 * p), null)
      if (!clip) p = 0
      if (was !== "street") focusAt($(".invite .primary"))
    } else if (target === "rooms") {
      show("rooms")
      if (!p || p < 0.995) {
        q = 0
        clip = progress(p, 1, Math.round(2100 * (1 - p)), null)
        if (!clip) p = 1
      } else {
        p = 1
        clip = progress(q, 0, 670, null)
        if (clip) clip.zoom = true
        else q = 0
      }
      focusAt($(".directory h2"))
    }
  }
  if (clip && view === "zoom") clip.zoom = true
  root.classList.toggle("unfolding", !!(clip && !clip.zoom))
  root.classList.toggle("arriving", !!(clip && clip.to === 1 && !clip.zoom))
  root.classList.toggle("leaving", !!(clip && clip.to === 0 && !clip.zoom))
  cooling = performance.now() + 820
  if (!proof) wake()
}
const audioRain = new Audio("media/rain.mp3"),
  music = new Audio("media/evening.mp3")
for (const a of [audioRain, music]) a.preload = "none"
audioRain.loop = music.loop = true
let audible = false,
  level = 0
function soundMix() {
  const levelGoal =
    view === "detail" ? 1 : Math.min(1, p * 0.75 + q * 0.4)
  level += 0.032 * (levelGoal - level)
  music.volume = 0.18 + 0.54 * level
  audioRain.volume = 0.84 - 0.65 * level
}
function soundLabel() {
  $("#sound").setAttribute("aria-pressed", audible)
  $("#sound").setAttribute("aria-label", audible ? "Выключить звук" : "Включить звук")
  $("#sound span").textContent = audible ? "Звук включён" : "Звук выключен"
}
async function toggleSound() {
  audible = !audible
  if (audible) {
    try {
      soundMix()
      await Promise.all([audioRain.play(), music.play()])
    } catch {
      audible = false
      audioRain.pause()
      music.pause()
      info("Звук недоступен в этом браузере")
    }
  } else for (const a of [audioRain, music]) a.pause()
  soundLabel()
  wake()
}
function render() {
  if (scene) scene.draw({ time, story, p, q, room: room < 0 ? 1 : room, px, py, hover, film })
}
function wake() {
  if (!frame && !proof && !document.hidden) frame = requestAnimationFrame(tick)
}
let prevRender = 0
function tick(now) {
  frame = 0
  const dt = last ? Math.min(0.07, (now - last) / 1000) : 0
  last = now
  if (clip) {
    const f = clamp((now - clip.start) / clip.ms),
      a = clip.from + (clip.to - clip.from) * smooth(f)
    if (clip.zoom) q = a
    else p = a
    if (f >= 1) {
      const c = clip
      clip = null
      root.classList.remove("unfolding", "arriving", "leaving")
      c.done?.()
    }
  }
  film += (Number(cinema) - film) * (1 - Math.exp(-dt * 5.2))
  const interacting = view !== "detail" || clip
  if (scene && interacting) {
    time += dt
    if (view === "street" && !clip) {
      story = (story + dt) % 14
    }
    px += (mx - px) * 0.058
    py += (my - py) * 0.058
    hover += ((view === "rooms" && selected === 1 ? 1 : 0) - hover) * 0.06
    if (now - prevRender >= (small.matches ? 29 : 12) || clip) {
      render()
      prevRender = now
    }
  }
  if (audible) soundMix()
  if ((scene && interacting) || clip || (audible && view === "detail" && Math.abs(level - 1) > 0.005)) wake()
}
async function startStage(restart = true) {
  if (scene) {
    if (restart) {
      story = 0
      wake()
    }
    return
  }
  if (pending) return pending
  let token = ++ticket
  $("#activate").textContent = "Загружаем…"
  $("#activate").disabled = true
  pending = (async () => {
    try {
      const { makeStage } = await import("./stage.js")
      if (
        !$("canvas").getContext("webgl2", {
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        })
      )
        throw new Error("No WebGL2")
      const s = await makeStage($("canvas"))
      if (ticket !== token) return
      scene = s
      if (restart) story = 0
      render()
      root.classList.add("live")
      $("#activate").hidden = true
      if (proof) {
        window.paint = (t, a = 0, b = 0, ui, chosen = 1, position = 0, stageCam = 0) => {
          time = t
          story = t % 14
          p = a
          q = b
          if (ui && view !== ui) {
            show(ui)
            if (ui === "detail") configure(chosen)
          }
          room = chosen
          px = position
          film = stageCam
          render()
        }
        window.paint(2)
      } else wake()
    } catch (err) {
      if (err.message !== "No WebGL2") console.error(err)
      scene = null
      root.classList.remove("live")
      info("3D недоступно. Фотографии и выбор залов работают.")
      $("#activate").hidden = true
    } finally {
      pending = null
      $("#activate").disabled = false
      $("#activate").textContent = "Оживить улицу"
    }
  })()
  return pending
}
function init() {
  if (params.has("cinema") && !prefers.matches) {
    startStage().then(() => {
      if (scene && view === "street") setCinema(true)
    })
  } else if (proof || (!prefers.matches && !small.matches)) startStage()
  else $("#activate").hidden = false
}
window.addEventListener("resize", () => {
  scene?.resize()
  render()
  if (!matchMedia("(max-width:965px)").matches) toggleMenu(false)
})
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
    if (audible) {
      audioRain.pause()
      music.pause()
    }
  } else {
    if (audible) {
      audioRain.play().catch(() => {})
      music.play().catch(() => {})
    }
    wake()
  }
})
$("canvas").addEventListener("webglcontextlost", (e) => {
  e.preventDefault()
  root.classList.remove("live")
})
$("canvas").addEventListener("webglcontextrestored", () => {
  if (scene) {
    render()
    root.classList.add("live")
  }
})
$("#sound").onclick = toggleSound
$("#activate").onclick = () => {
  explicit = true
  startStage()
}
$("#cinema").onclick = () => setCinema(true)
$(".exit").onclick = () => setCinema(false)
$(".menu").onclick = () => toggleMenu(!menu)
$("#close").onclick = () => change("back")
$(".enlarge").onclick = () => expand(!expanded)
for (const e of $$("[data-go]"))
  e.onclick = (event) => {
    event.preventDefault()
    change(e.dataset.go)
  }
for (const e of $$("[data-hall]")) {
  const i = +e.dataset.hall
  e.onpointerenter = e.onfocus = () => mark(i)
  e.onclick = () => change("detail", i)
}
for (const el of $$("[data-slide]")) el.onclick = () => slide(index + Number(el.dataset.slide))
for (const el of $$("[data-n]"))
  el.onclick = () => {
    fields.guests.value = Math.min(
      999,
      Math.max(1, (Number(fields.guests.value) || 0) + Number(el.dataset.n)),
    )
  }
fields.hall.onchange = () => {
  room = Number(fields.hall.value)
  slide()
}
form.onsubmit = (e) => {
  e.preventDefault()
  const values = new FormData(form),
    n = values.get("guests")
  const parts = [
    fieldMode
      ? "Хочу обсудить банкет. Повод — " + values.get("cause").toLowerCase() + "."
      : "Хочу забронировать столик.",
    "Дата и время — " + values.get("date").split("-").reverse().join(".") + " в " + values.get("time") + ".",
    "Гостей — " + n + ".",
    room >= 0 ? "Зал — " + data[room].name + "." : "",
    values.get("wish").trim(),
    "Подскажите, пожалуйста, есть ли места?",
  ]
  $(".draft textarea").value = parts.filter(Boolean).join(" ")
  form.hidden = true
  $(".draft").hidden = false
  $("#formTitle").textContent = "Ваш запрос"
  $(".copy").textContent = "Скопировать текст"
  focusAt($(".copy"))
  $(".draft").scrollIntoView({ block: "nearest" })
}
$(".edit").onclick = edit
$(".copy").onclick = async () => {
  const txt = $(".draft textarea")
  try {
    await navigator.clipboard.writeText(txt.value)
    $(".copy").textContent = "Текст скопирован"
  } catch {
    txt.focus()
    txt.select()
    info("Текст выделен для копирования")
  }
}
window.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") {
    mx = (e.clientX / innerWidth - 0.5) * 2
    my = (e.clientY / innerHeight - 0.5) * 2
  }
})
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (menu) toggleMenu(false)
    else if (cinema) setCinema(false)
    else if (expanded) expand(false)
    else if (view !== "street") change("back")
    return
  }
  if (menu || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    const d = e.key === "ArrowRight" ? 1 : -1
    if (view === "detail") slide(index + d)
    if (view === "rooms") {
      mark((selected + d + 3) % 3)
      focusAt($$(".option")[selected])
    }
  }
  if (view === "street" && !cinema && ["ArrowDown", "PageDown"].includes(e.key)) change("rooms")
  else if (view === "rooms" && ["ArrowUp", "PageUp"].includes(e.key)) change("street")
})
let accum = 0,
  wt = 0
window.addEventListener(
  "wheel",
  (e) => {
    if (menu || cinema || view === "detail" || clip || performance.now() < cooling || e.ctrlKey) return
    if (performance.now() - wt > 220 || accum * e.deltaY < 0) accum = 0
    wt = performance.now()
    accum += e.deltaY * (e.deltaMode === 1 ? 20 : 1)
    if (accum > 55 && view === "street") change("rooms")
    if (accum < -55 && view === "rooms") change("street")
  },
  { passive: true },
)
let sx, sy, photoTouch
window.addEventListener(
  "touchstart",
  (e) => {
    sx = e.touches[0].clientX
    sy = e.touches[0].clientY
    photoTouch = !!e.target.closest(".gallery")
  },
  { passive: true },
)
window.addEventListener(
  "touchend",
  (e) => {
    if (!e.changedTouches.length || cinema || menu) return
    let dx = e.changedTouches[0].clientX - sx,
      dy = e.changedTouches[0].clientY - sy
    if (view === "detail" && photoTouch && Math.abs(dx) > Math.max(Math.abs(dy), 42))
      slide(index + (dx < 0 ? 1 : -1))
    if (view === "street" && dy < -64) change("rooms")
    else if (view === "rooms" && dy > 64) change("street")
  },
  { passive: true },
)
init()
