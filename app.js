const random = rng(447),
  flakes = Array.from({ length: 430 }, () => [
    random(),
    random(),
    random(),
    random(),
  ]);
let scatter = 0,
  love = 0,
  begin = -100;
let age = 0,
  last = 0,
  fire = [],
  drag,
  quiet = false,
  timer,
  ac,
  notes,
  beat = 0;
function resize() {
  W = innerWidth;
  H = innerHeight;
  portrait = W <= H;
  D = min(devicePixelRatio, 2, Math.sqrt(3800000 / (W * H)));
  for (let canvas of [fx, sky, points]) {
    canvas.width = Math.round(W * D);
    canvas.height = Math.round(H * D);
  }
  s.setTransform(D, 0, 0, D, 0, 0);
  c.setTransform(D, 0, 0, D, 0, 0);
  C = portrait ? W * 0.5 : W * 0.562;
  F = H * (portrait ? 0.824 : 0.785);
  L = min(H * (portrait ? 0.534 : 0.642), W * 0.93);
  Y = F - L;
  landscape();
  grow();
}
// Camera orbit. All ornaments, the crown and the base share the same perspective.
const cam = { co: 1, si: 0, zoom: 1, shift: 0 };
let pitch = 0.87,
  pitchSpeed = 0,
  intro = true,
  introStart = 0,
  driftAfter = 0;
const clampPitch = (v) => min(1.24, max(-0.55, v));
function orbit(dt) {
  if (!drag) {
    if (intro) {
      const t = min(1, (age - introStart) / 3.35);
      pitch =
        0.065 + 1.09 * (1 - t * t * (3 - 2 * t)) - 0.17 * sin(PI * t) ** 2;
      angle += dt * (0.38 + 2.46 * (1 - t) ** 1.45);
      if (t === 1) intro = false;
    } else {
      let idle = max(0, age - driftAfter);
      angle += dt * (spin + 0.38 * min(1, idle / 1.35));
      pitch = clampPitch(pitch + dt * pitchSpeed);
      spin *= exp(-3.55 * dt);
      pitchSpeed *= exp(-5.2 * dt);
    }
  }
  cam.co = cos(pitch);
  cam.si = sin(pitch);
  // Fit the projected rim inside the frame, even at maximum elevation.
  const top = (-0.5 * cam.co) / (1 - 0.24 * cam.si);
  const rim = (z) =>
    (0.514 * cam.co + z * cam.si) / (1 - 0.48 * (z * cam.co - 0.514 * cam.si));
  const high = min(top, rim(-0.46)),
    low = max(rim(0.46), rim(-0.46));
  cam.zoom = min(
    1.13,
    1.065 / (low - high),
    W / L / (1.1 + 0.23 * max(0, -cam.si)),
  );
  cam.shift = -(high + low) * 0.5 * cam.zoom + 0.055 * cam.si;
}
function projectY(y, z) {
  return (
    (Y + F) * 0.5 +
    L *
      (cam.shift +
        (cam.zoom * (y * cam.co + z * cam.si)) /
          (1 - 0.48 * (z * cam.co - y * cam.si)))
  );
}
function star(t, p) {
  const y = projectY(-0.502, 0),
    r =
      ((0.057 * L * cam.zoom) / (1 - 0.24 * cam.si)) *
      (1 + 0.035 * sin(t * 2.3));
  c.globalCompositeOperation = "lighter";
  bloom(c, C, y, r * 4, p[6] + "57");
  bloom(c, C, y, r * 1.75, p[6] + "bb");
  for (let i = 0; i < 28; i++) {
    let ang = i * 2.39996 + t * 0.08,
      d = r * (1.4 + 1.7 * abs(sin(i * 493 + t * 0.23)));
    poly(
      c,
      p[6] + "26",
      C - 2,
      y - 2,
      C + cos(ang) * d,
      y + sin(ang) * d,
      C + 2,
      y + 2,
    );
  }
  bloom(c, C, y, r * 6, p[2] + "ba", 0.012);
  c.globalCompositeOperation = "source-over";
  for (let i = 0; i < 10; i++) {
    let a = (i * PI) / 5 - PI / 2 + 0.18 * sin(angle),
      b = a + PI / 5,
      u = i % 2 ? r * 0.43 : r,
      v = i % 2 ? r : r * 0.43;
    poly(
      c,
      [p[5], p[6], p[2], p[3]][i % 4],
      C,
      y,
      C + u * cos(a),
      y + u * sin(a),
      C + v * cos(b),
      y + v * sin(b),
    );
  }
  c.globalCompositeOperation = "lighter";
  bloom(c, C, y, r * 0.88, p[5] + "dd");
}
function water(t, p) {
  let a = rng(532);
  c.globalCompositeOperation = "lighter";
  bloom(c, C, F, 0.46 * L, p[3] + "60", 0.13);
  const ringY = 0.514;
  function ring(r, v) {
    let z = r * sin(v);
    let x =
      C +
      (L * cam.zoom * r * cos(v)) / (1 - 0.48 * (z * cam.co - ringY * cam.si));
    return [x, projectY(ringY, z)];
  }
  for (let j = 0; j < 5; j++) {
    let radius = L * (0.26 + j * 0.05 + 0.01 * sin(t * 1.6 + j));
    c.beginPath();
    for (let j = 0; j <= 96; j++) c.lineTo(...ring(radius / L, (tau * j) / 96));
    c.globalAlpha = 0.9;
    c.lineWidth = 0.7;
    c.strokeStyle = p[6] + ["44", "88", "ef", "73", "25"][j];
    c.stroke();
  }
  for (let i = 0; i < 1800; i++) {
    let v = a(),
      d = (H - F) * v,
      x =
        C +
        (a() + a() + a() - 1.5) * L * (0.22 + 0.11 * v) +
        sin(d * 0.78 - t * 2) * d * 0.053;
    c.fillStyle = p[i % 4 ? 6 : 2];
    c.globalAlpha =
      (1 - v) * (0.12 + 0.3 * a()) * (0.64 + 0.35 * sin(t * 3 + i * 15));
    c.fillRect(x, F + d, a() * L * 0.048, 0.4 + a() * 1.05);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 700; i++) {
    let v = i * 618.22 + t * 0.23,
      r = (0.31 + 0.13 * sin(i * 47)) * L;
    let [x, y] = ring(r / L, v + angle);
    c.globalAlpha = 0.73 + 0.26 * sin(v + angle);
    c.fillStyle = p[i % 2 ? 2 : 6];
    c.fillRect(x, y, 1.8, 1);
    if (i % 11 === 0) bloom(c, x, y, 7, p[6] + "a0");
  }
}
function burst(x, y, delay = 0, index = 0) {
  let sparks = [],
    pal = [palettes[mode][6], "#ff6078", "#72eaff", "#c0a1ff", "#ffe7a1"];
  for (let i = 0; i < 128; i++) {
    let a = i * 2.39996,
      d = sqrt(1 - pow(random() * 2 - 1, 2)) * (0.8 + random() * 0.23);
    sparks.push([sin(a) * d, cos(a) * d, random()]);
  }
  fire.push({
    x,
    y,
    start: age + delay,
    sparks,
    color: pal[index % 5],
    r: min(W, H) * (0.12 + 0.095 * random()),
  });
  if (fire.length > 9) fire.shift();
}
function fireworks(t) {
  fire = fire.filter((f) => t - f.start < 2.35);
  for (let f of fire) {
    let u = t - f.start;
    if (u < 0) continue;
    let { x, y, r, color } = f;
    if (u < 0.42) {
      let h = y + pow(1 - u / 0.42, 2) * (F - y);
      bloom(c, x, h, 11, color);
      for (let i = 0; i < 22; i++) {
        c.fillStyle = color;
        c.globalAlpha = 1 - i / 22;
        c.fillRect(x + sin(i * 5) * 2, h + i * i * 0.13, 2, 2);
      }
      c.globalAlpha = 1;
      continue;
    }
    u -= 0.42;
    let d = r * (1 - exp(-u * 3.2)),
      drop = r * u * u * 0.22;
    bloom(c, x, y, r * 0.95, color + "30");
    bloom(c, x, y, r * 0.43 * exp(-u * 5) + 0.1, "#ffeeddaa");
    for (let [dx, dy, l] of f.sparks) {
      let a = x + dx * d,
        b = y + dy * d + drop;
      c.globalAlpha =
        max(0, min(1, 1.7 - u - l * 0.42)) *
        (0.76 + 0.24 * sin(l * 300 + u * 23));
      stroke(
        c,
        a,
        b,
        a - dx * r * 0.17 * exp(-u * 2),
        b - dy * r * 0.17 * exp(-u * 2) - u * r * 0.042,
        color,
        1.35,
      );
      c.fillStyle = "#fffaef";
      c.fillRect(a, b, 1.55, 1.55);
      if (l > 0.5) bloom(c, a, b, 5, color + "95");
    }
    c.globalAlpha = 1;
  }
}
function frame(ms) {
  let dt = min(0.07, (ms - last) / 1000);
  last = ms;
  age += dt;
  let t = age,
    p = palettes[mode];
  orbit(dt);
  let h = t - begin,
    ramp = (v) => min(1, max(0, v));
  scatter = min(ramp((h - 1) / 1.6), ramp((10.7 - h) / 1.8));
  love = min(ramp((h - 3.7) / 1.6), ramp((8.8 - h) / 1.1)) * scatter;
  shine = max(0, shine - dt * 0.53);
  tree(t);
  c.clearRect(0, 0, W, H);
  currents(t);
  water(t, p);
  c.globalAlpha = 1 - scatter;
  if (scatter < 1) star(t, p);
  c.globalAlpha = 1;
  for (let j = 0; j < 4; j++) {
    let f = (t * 0.17 + 0.074 + j * 0.269) % 1;
    if (f > 0.24) continue;
    let x = W * ([0.94, 0.55, 1.11, 0.35][j] - f * 1.45),
      y = H * (0.025 + f * 1.32),
      d = min(W, H) * 0.22;
    let grad = c.createLinearGradient(x, y, x + d, y - d * 0.55);
    grad.addColorStop(0, "#d3ffff");
    grad.addColorStop(1, "#66dcff00");
    c.globalAlpha = sin((f / 0.24) * PI);
    stroke(c, x, y, x + d, y - d * 0.55, grad, 1.45);
    bloom(c, x, y, 8, "#bafaffaa");
    c.globalAlpha = 1;
  }
  fireworks(t);
  for (let [a, b, z, m] of flakes) {
    let x = a * W + sin(t * 0.53 + b * 42) * H * 0.023,
      y = ((b + t * (0.021 + z * 0.062)) % 1) * H,
      r = 0.35 + pow(z, 5) * 2.4;
    c.globalAlpha = (0.5 + 0.36 * sin(t * 1.67 + a * 143)) * (0.43 + z * 0.56);
    if (m > 0.935) bloom(c, x, y, r * 4, "#d4eeffc0");
    else {
      c.fillStyle = "#e8fbff";
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  requestAnimationFrame(frame);
}
function notify(str) {
  $("tip").textContent = str;
  clearTimeout(timer);
  timer = setTimeout(() => ($("tip").textContent = ""), 2100);
}
function clean(v) {
  quiet = v;
  document.body.classList.toggle("clean", v);
}
function festival() {
  begin = age;
  shine = 1.7;
  fire = [];
  [
    [0.79, 0.3],
    [0.28, 0.27],
    [0.91, 0.4],
    [0.13, 0.19],
    [0.69, 0.19],
    [0.24, 0.47],
    [0.84, 0.32],
    [0.4, 0.19],
    [0.14, 0.33],
  ].forEach(([x, y], i) =>
    burst(x * W, (portrait ? 0.23 + y * 0.65 : y) * H, i * 1.18, i),
  );
}
function change(m) {
  mode = m;
  document
    .querySelectorAll(".themes button")
    .forEach((el, i) => el.setAttribute("aria-pressed", i === m));
  grow();
  landscape();
  shine = 1.5;
}
function remember() {
  try {
    localStorage.setItem(
      "noel-wish-v2",
      JSON.stringify([mode, $("line").textContent]),
    );
  } catch {}
}
document.querySelectorAll(".themes button").forEach(
  (el, i) =>
    (el.onclick = () => {
      change(i);
      remember();
    }),
);
$("show").onclick = festival;
$("hide").onclick = () => clean(true);
$("full").onclick = async () => {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    await (document.exitFullscreen || document.webkitExitFullscreen).call(
      document,
    );
    clean(false);
    return;
  }
  let el = document.documentElement;
  try {
    await (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    clean(true);
  } catch {
    clean(true);
    notify("已隐藏控件，轻点画面恢复");
  }
};
for (let key of ["fullscreenchange", "webkitfullscreenchange"])
  document.addEventListener(key, () =>
    clean(!!(document.fullscreenElement || document.webkitFullscreenElement)),
  );
fx.onpointerdown = (e) => {
  if (drag || e.button !== 0) return;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    prevX: e.clientX,
    prevY: e.clientY,
    at: e.timeStamp,
    moved: false,
    vx: 0,
    vy: 0,
  };
  spin = pitchSpeed = 0;
  fx.setPointerCapture(e.pointerId);
};
function moveTree(e) {
  if (!drag || drag.id !== e.pointerId) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)
    return;
  drag.moved = true;
  intro = false;
  const dx = ((e.clientX - drag.prevX) * 4.35) / L,
    dy = ((e.clientY - drag.prevY) * 3.35) / L;
  angle += dx;
  pitch = clampPitch(pitch + dy);
  if (dx || dy) {
    const dt = max(0.008, (e.timeStamp - drag.at) / 1000),
      mix = 1 - exp(-dt * 22);
    drag.vx += (dx / dt - drag.vx) * mix;
    drag.vy += (dy / dt - drag.vy) * mix;
    drag.at = e.timeStamp;
    drag.prevX = e.clientX;
    drag.prevY = e.clientY;
  }
}
fx.onpointermove = moveTree;
fx.onpointercancel = fx.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
fx.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  moveTree(e);
  if (!drag.moved) {
    if (
      quiet &&
      abs(e.clientX - C) < 0.34 * L &&
      e.clientY > Y &&
      e.clientY < F
    )
      festival();
    else if (quiet) clean(false);
    else {
      burst(e.clientX, e.clientY, 0, Math.floor(random() * 5));
      shine = 1.3;
    }
  } else {
    let damping = exp(-max(0, e.timeStamp - drag.at - 18) / 45);
    spin = max(-4, min(4, drag.vx)) * damping;
    pitchSpeed = max(-1.8, min(1.8, drag.vy)) * damping;
    driftAfter = age + 1.55;
  }
  drag = null;
};
fx.addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || drag) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : 1;
    intro = false;
    spin = pitchSpeed = 0;
    angle -= e.deltaX * unit * 0.006;
    pitch = clampPitch(pitch - e.deltaY * unit * 0.0035);
    driftAfter = age + 1.55;
  },
  { passive: false },
);
const card = $("card");
$("replay").onclick = () => {
  $("cancel").click();
  introStart = age;
  intro = true;
  begin = -100;
  fire = [];
  spin = pitchSpeed = angle = 0;
  driftAfter = 0;
  clean(true);
};
$("edit").onclick = () => {
  if (card.showModal) card.showModal();
  else card.setAttribute("open", "");
  $("words").value = $("line").textContent;
  $("words").select();
};
$("cancel").onclick = () =>
  card.close ? card.close() : card.removeAttribute("open");
$("form").onsubmit = (e) => {
  e.preventDefault();
  $("line").textContent = $("words").value.trim() || "感谢这个圣诞有你在身边";
  $("cancel").click();
  remember();
  festival();
};
// The optional private soundtrack is packed only into personal offline copies.
const track = $("localTrack"),
  sound = $("sound");
let enabled = true,
  requestId = 0;
function musicIcon(playing) {
  sound.classList.toggle("playing", playing);
  sound.title = playing ? "关闭音乐" : "播放音乐";
  sound.setAttribute("aria-label", sound.title);
  sound.setAttribute("aria-pressed", String(playing));
}
// A three-beat celesta arrangement with a second, lower line of broken chords.
const melody = [
  67, 0, 72, 72, 74, 72, 71, 69, 67, 0, 67, 0, 67, 0, 74, 74, 76, 74, 72, 71,
  69, 0, 69, 0, 69, 0, 76, 76, 77, 76, 74, 72, 71, 0, 67, 0, 67, 67, 69, 0, 74,
  0, 71, 0, 72, 0, 0, 0, 67, 0, 72, 0, 72, 0, 72, 0, 71, 0, 0, 0, 71, 0, 72, 0,
  71, 0, 69, 0, 67, 0, 0, 0, 74, 0, 76, 0, 74, 0, 72, 0, 79, 0, 67, 0, 67, 67,
  69, 0, 74, 0, 71, 0, 72, 0, 0, 0,
];
const chords = [
  [48, 55, 64],
  [43, 55, 59],
  [50, 57, 66],
  [45, 57, 60],
  [52, 59, 67],
  [48, 55, 64],
  [41, 57, 60],
  [48, 55, 64],
  [48, 55, 64],
  [43, 55, 59],
  [45, 57, 60],
  [43, 55, 59],
  [48, 55, 64],
  [52, 55, 60],
  [43, 55, 59],
  [48, 55, 64],
];
function bell(n, when, level, length) {
  for (let [partial, gain] of [
    [1, 1],
    [2.002, 0.32],
    [3.99, 0.1],
    [6.8, 0.025],
  ]) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.frequency.value = 440 * 2 ** ((n - 69) / 12) * partial;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(level * gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.00001, when + length / sqrt(partial));
    o.connect(g);
    g.connect(ac.destination);
    o.start(when);
    o.stop(when + length);
  }
}
function playCarol() {
  let at = ac.currentTime + 0.02;
  function tick() {
    if (at < ac.currentTime) at = ac.currentTime + 0.012;
    while (at < ac.currentTime + 0.28) {
      const i = beat++ % melody.length,
        j = (i + 94) % 96;
      if (melody[i]) bell(melody[i], at, 0.087, 1.6);
      if (j % 2 === 0)
        bell(chords[Math.floor(j / 6)][(j % 6) / 2], at, 0.05, 2);
      if (j % 12 === 0)
        bell(chords[Math.floor(j / 6)][2] + 12, at + 0.015, 0.018, 2.3);
      at += 0.20833;
    }
  }
  tick();
  notes = setInterval(tick, 90);
}
async function startMusic() {
  if (!enabled || sound.classList.contains("playing")) return;
  const id = ++requestId;
  try {
    if (track) {
      track.volume = 0.55;
      await track.play();
    } else {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      await ac.resume();
      if (ac.state !== "running") return;
      if (!notes && enabled) playCarol();
    }
    if (enabled && id === requestId) musicIcon(true);
  } catch (e) {
    if (e.name !== "NotAllowedError" && e.name !== "AbortError")
      notify("浏览器未能播放音乐");
  }
}
function unlock(e) {
  if (
    !sound.contains(e.target) &&
    enabled &&
    !sound.classList.contains("playing")
  )
    startMusic();
}
for (const name of ["pointerdown", "touchend", "click", "keydown"])
  document.addEventListener(name, unlock, true);
sound.onclick = () => {
  if (!sound.classList.contains("playing")) {
    enabled = true;
    startMusic();
    return;
  }
  enabled = false;
  requestId++;
  if (track) track.pause();
  else ac.suspend();
  musicIcon(false);
};
startMusic();
onkeydown = (e) => {
  if (card.hasAttribute("open")) return;
  switch (e.key.toLowerCase()) {
    case "r":
      $("replay").click();
      break;
    case "f":
      $("full").click();
      break;
    case "h":
      clean(!quiet);
      break;
    case "m":
      $("sound").click();
      break;
    case "escape":
      clean(false);
      break;
    case " ":
      if (e.target === document.body) {
        e.preventDefault();
        festival();
      }
      break;
  }
};
let resizeTimer;
onresize = () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resize, 120);
};
resize();
try {
  let [m, l] = JSON.parse(localStorage.getItem("noel-wish-v2"));
  if ([0, 1, 2].includes(m) && typeof l === "string") {
    change(m);
    $("line").textContent = l.slice(0, 18);
  }
} catch {}
requestAnimationFrame(frame);
