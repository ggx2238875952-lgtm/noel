// All distances here are in CSS pixels. Cache the expensive landscape between resizes.
const $ = (id) => document.getElementById(id),
  PI = Math.PI,
  tau = PI * 2,
  { sin, cos, pow, exp, abs, min, max, sqrt } = Math;
const sky = $("sky"),
  fx = $("fx"),
  s = sky.getContext("2d"),
  c = fx.getContext("2d");
let W,
  H,
  C,
  Y,
  L,
  F,
  D,
  portrait,
  mode = 0;
function rng(a) {
  return () =>
    ((a = (Math.imul(a, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
function bloom(g, x, y, r, color, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, k);
  let q = g.createRadialGradient(0, 0, 0, 0, 0, r);
  q.addColorStop(0, color);
  q.addColorStop(1, color.slice(0, 7) + "00");
  g.fillStyle = q;
  g.fillRect(-r, -r, r * 2, r * 2);
  g.restore();
}
function stroke(g, x, y, u, v, col, w = 1) {
  g.beginPath();
  g.strokeStyle = col;
  g.lineWidth = w;
  g.moveTo(x, y);
  g.lineTo(u, v);
  g.stroke();
}
function poly(g, fill, ...p) {
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let j = 2; j < p.length; j += 2) g.lineTo(p[j], p[j + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function landscape() {
  const a = rng(3723),
    noise = Array.from({ length: 8192 }, a);
  function n(x) {
    let i = Math.floor(x),
      f = x - i;
    return (
      noise[i & 8191] +
      (noise[(i + 1) & 8191] - noise[i & 8191]) * f * f * (3 - 2 * f)
    );
  }
  function fb(t) {
    return (
      n(t) * 0.5 +
      n(t * 3.5) * 0.26 +
      n(t * 9) * 0.13 +
      n(t * 22) * 0.065 +
      n(t * 55) * 0.035 +
      n(t * 120) * 0.017
    );
  }
  const hor = F - 0.031 * H,
    k = min(1.2, 1450 / W),
    buf = document.createElement("canvas");
  buf.width = Math.ceil(W * k);
  buf.height = Math.ceil(hor * k);
  let b = buf.getContext("2d"),
    data = b.createImageData(buf.width, buf.height),
    p = data.data;
  // Curtains of polar light, magnetic folds and scattered star dust
  for (let i = 0; i < buf.width; i++) {
    let x = i / buf.width;
    for (let j = 0; j < buf.height; j++) {
      let y = j / buf.height,
        u = x + 0.13 * y - 0.03 * y * y;
      let base =
        0.29 +
        0.22 * sin(5.5 * u - 1.9) +
        0.07 * sin(15 * u) +
        0.105 * fb(12 * u);
      let f = y - base,
        haze = pow(y, 3.6),
        q = fb(9 * x + 5 * fb(5 * y + 2 * x)) + fb(14 * y + 2 * fb(17 * x));
      let A =
        (0.2 + fb(135 * u)) *
        (exp(-abs(f) * (f > 0 ? 26 : 6)) +
          0.3 * exp(-abs(f - 0.09 - 0.06 * cos(u * 14)) * 18)) *
        (0.24 + 0.95 * pow(abs(x - 0.24), 0.68)) *
        (0.4 + q * 0.7);
      let dust = pow(max(0, q - 0.45), 3) * exp(-abs(x - 0.92 + y * 0.84) * 6);
      let z = (j * buf.width + i) * 4,
        t = a() * 3.5;
      p[z + 3] = 255;
      p[z] = 2 + t + 15 * haze + dust * 61 + A * [3, 25, 120][mode];
      p[z + 1] = 6 + t + 67 * haze + dust * 55 + A * [140, 88, 39][mode];
      p[z + 2] =
        20 + t + 99 * haze + dust * 86 + A * [125, 172, 142][mode] + y * 12;
    }
  }
  b.putImageData(data, 0, 0);
  s.drawImage(buf, 0, 0, W, hor + 1);
  bloom(
    s,
    C,
    hor,
    0.39 * H,
    ["#ffd08c60", "#84e8ff60", "#ff85cc60"][mode],
    0.84,
  );
  for (let i = 0; i < (W * H) / 225; i++) {
    let x = a() * W,
      y = a() * hor,
      r = pow(a(), 6) * 1.05 + 0.27;
    s.fillStyle = "rgba(218,239,255," + (0.19 + a() * 0.81) + ")";
    s.beginPath();
    s.arc(x, y, r, 0, tau);
    s.fill();
    if (r > 1.2) {
      bloom(s, x, y, 6, "#73cfff58");
      if (a() < 0.23) {
        stroke(s, x - 3, y, x + 3, y, "#dcfaff91", 0.6);
        stroke(s, x, y - 4, x, y + 4, "#dcfaffc9", 0.7);
      }
    }
  }
  bloom(s, W * 0.19, H * 0.42, H * 0.39, "#02061d70");

  // Atmosphere in the valleys behind the light field
  for (let i = 0; i < 8; i++) {
    let x = (W * i) / 7;
    bloom(
      s,
      x,
      hor - H * (0.04 + 0.072 * sin(i * 3.6)),
      H * 0.35,
      ["#25cfff39", "#398cff44", "#9868fe4a"][mode],
      0.29,
    );
  }
  bloom(s, W * 0.2, H * 0.42, H * 0.35, "#05092c80");
  // Reflect the same sky and coastline in broken, horizontal facets.
  let lake = s.createLinearGradient(0, hor, 0, H);
  lake.addColorStop(0, "#0f324d");
  lake.addColorStop(1, "#010615");
  s.fillStyle = lake;
  s.fillRect(0, hor, W, H - hor);
  for (let i = 0; i < (H - hor) * D; i++) {
    let d = i / D,
      wave = (a() - 0.5) * (3 + d * 0.15);
    s.globalAlpha = 0.66 * exp((-d / H) * 6);
    s.drawImage(
      sky,
      0,
      max(0, (hor - 1 - d * 1.62 - a() * 4) * D),
      sky.width,
      1,
      wave,
      hor + d,
      W,
      1.1 / D,
    );
  }
  s.globalAlpha = 1;
  bloom(s, C, hor - 0.21 * H, H * 0.39, "#01082e91");
  for (let i = 0; i < 4500; i++) {
    let x = W * a(),
      y = hor + (H - hor) * a();
    s.fillStyle = a() < 0.5 ? "#9ddcff15" : "#02061545";
    s.fillRect(x, y, 1 + a() * W * 0.035, 0.3 + a() * 0.72);
  }
  let vig = s.createRadialGradient(
    W * 0.5,
    H * 0.5,
    H * 0.27,
    W * 0.5,
    H * 0.5,
    Math.hypot(W, H) * 0.55,
  );
  vig.addColorStop(0, "#01031000");
  vig.addColorStop(1, "#01031191");
  s.fillStyle = vig;
  s.fillRect(0, 0, W, H);
}

// Orbiting grains and threads on either shore, moving independently of the sky.
const mist = Array.from(
  { length: 1750 },
  (() => {
    let a = rng(732);
    return () => [a(), a(), a(), a()];
  })(),
);
function currents(t) {
  const tint = [
    ["#60efff", "#1794ff"],
    ["#c2faff", "#468aff"],
    ["#ff92df", "#9e61ff"],
  ][mode];
  c.save();
  c.globalCompositeOperation = "lighter";
  for (let side = 0; side < 2; side++) {
    c.save();
    if (side) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    let span = W * (side ? 0.42 : 0.56);
    function crest(u, z) {
      let v = t * 0.48 + side * 4.9,
        theta = u * 7.6 + v + z * 1.8;
      return (
        F +
        H *
          (0.02 -
            0.26 *
              (1 - u) *
              (0.91 + 0.38 * sin(theta) + 0.18 * cos(theta * 1.67 + z + v)) +
            0.036 * sin(u * 12 - z * 4 - v) +
            z * 0.106)
      );
    }
    for (let i = 0; i < 40; i++) {
      let z = i / 40;
      c.beginPath();
      for (let j = 0; j <= 140; j++) {
        let u = j / 140;
        c.lineTo(u * span, crest(u, z));
      }
      let fill = c.createLinearGradient(0, 0, span, 0);
      fill.addColorStop(0, tint[i % 2]);
      fill.addColorStop(0.58, tint[0] + "aa");
      fill.addColorStop(1, tint[1] + "00");
      c.lineWidth = i % 9 === 0 ? 1.25 : 0.72;
      c.strokeStyle = fill;
      c.globalAlpha = 0.105 + 0.31 * pow(0.5 + 0.5 * cos(z * 14 - t), 5);
      c.stroke();
    }
    for (let [x, y, w, v] of mist) {
      let u = (x + t * (0.025 + v * 0.035)) % 1,
        z = y * y;
      let h = crest(u, z) - H * (w - 0.46) * 0.031;
      let alpha = (1 - u * u) * (0.6 + 0.39 * sin(v * 56 + t * 2));
      c.globalAlpha = alpha;
      c.fillStyle = v > 0.91 ? "#ffd497" : tint[w > 0.54 ? 0 : 1];
      let r = max(0.65, H * 0.0027 * pow(v, 3));
      c.fillRect(u * span, h, r * 1.2, r);
      if (w > 0.978) bloom(c, u * span, h, r * 5, tint[0] + "b0");
    }
    c.restore();
  }
  c.restore();
}
