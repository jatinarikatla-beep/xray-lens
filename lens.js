import {
  FilesetResolver,
  FaceLandmarker,
  HandLandmarker,
} from "./vision/vision_bundle.mjs";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  video = $("video"),
  status = $("output");
const demo = new Image(),
  skull = new Image();
demo.src = "demo.png";
skull.src = "skull.png";
let face,
  hands,
  stream,
  mode = 1,
  x = 0.565,
  y = 0.48,
  drag = false,
  points = [],
  head,
  last = -1,
  ready = false;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function scan(source) {
  const now = performance.now();
  const map = (p) => ({
    x: (stream ? 1 - p.x : p.x) * canvas.width,
    y: p.y * canvas.height,
  });
  head = face.detectForVideo(source, now).faceLandmarks[0]?.map(map);
  points = hands.detectForVideo(source, now).landmarks.map((h) => h.map(map));
  const pinch = points.find((h) => dist(h[4], h[8]) < 0.32 * dist(h[0], h[9]));
  if (stream && pinch && !drag) {
    x += (pinch[8].x / canvas.width - x) * 0.45;
    y += (pinch[8].y / canvas.height - y) * 0.45;
  }
}
function bones(h) {
  const scale = dist(h[0], h[9]) / 100;
  ctx.save();
  ctx.strokeStyle = "#f8ebff";
  ctx.fillStyle = "#dfbcff42";
  ctx.shadowColor = "#c189ff";
  ctx.shadowBlur = 5 * scale;
  ctx.lineWidth = 1.2 * scale;
  for (let f = 0; f < 5; f++) {
    let a = {
      x: h[0].x + (h[4 * f + 1].x - h[0].x) * 0.22,
      y: h[0].y + (h[4 * f + 1].y - h[0].y) * 0.22,
    };
    for (let j = 1; j <= 4; j++) {
      const b = h[4 * f + j],
        l = dist(a, b),
        r = Math.min(l * 0.26, scale * (9 - j));
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
      ctx.beginPath();
      ctx.moveTo(r, -r);
      ctx.bezierCurveTo(l * 0.4, -r * 0.38, l * 0.6, -r * 0.38, l - r, -r);
      ctx.quadraticCurveTo(l + r * 0.5, 0, l - r, r);
      ctx.bezierCurveTo(l * 0.6, r * 0.38, l * 0.4, r * 0.38, r, r);
      ctx.quadraticCurveTo(-r * 0.5, 0, r, -r);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 0.5 * scale;
      ctx.strokeStyle = "#ffeaff88";
      ctx.beginPath();
      ctx.ellipse(r, 0, r * 0.55, r * 0.72, 0, 0, 7);
      ctx.ellipse(l - r, 0, r * 0.55, r * 0.72, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
      a = b;
    }
  }
  ctx.translate(h[0].x, h[0].y);
  ctx.rotate(Math.atan2(h[9].y - h[0].y, h[9].x - h[0].x));
  ctx.scale(scale, scale);
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(
      5 + 14 * (i % 2),
      -22 + 14 * Math.floor(i / 2) + 4 * (i % 2),
      7,
      8,
      i,
      0,
      7,
    );
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
function draw() {
  const W = canvas.width,
    H = canvas.height;
  ctx.save();
  if (stream) {
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(stream ? video : demo, 0, 0, W, H);
  ctx.restore();
  ctx.fillStyle = "#100d2044";
  ctx.fillRect(0, 0, W, H);
  const w = Math.min(0.39 * W, 0.68 * H),
    h = 0.69 * H;
  const X = x * W,
    Y = y * H;
  const boxes = [
    [[X - w / 2, Y - h / 2, w, h]],
    [
      [X - w * 0.96, Y - h / 2, w * 0.92, h],
      [X + w * 0.04, Y - h / 2, w * 0.92, h],
    ],
    [-1, 0, 1].map((i) => [
      X - W * 0.38,
      Y + h * (i * 0.34 - 0.14),
      W * 0.76,
      h * 0.28,
    ]),
    [[0, 0, W, H]],
  ][mode];
  ctx.save();
  ctx.beginPath();
  for (const b of boxes) ctx.rect(...b);
  ctx.clip();
  ctx.fillStyle = "#210f3a66";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "screen";
  if (head) {
    const a = head[10],
      b = head[152],
      height = dist(a, b) * 1.32,
      width = dist(head[234], head[454]) * 1.15;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(a.x - b.x, b.y - a.y));
    ctx.drawImage(skull, -width / 2, -height * 0.96, width, height);
    ctx.restore();
  }
  points.forEach(bones);
  ctx.restore();
  if (mode !== 3)
    for (const [u, v, s, t] of boxes) {
      ctx.strokeStyle = "#eee2ff77";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.strokeRect(u, v, s, t);
      ctx.setLineDash([]);
      ctx.strokeStyle = "#f5efff";
      ctx.lineWidth = 2;
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const A = u + i * s,
            B = v + j * t;
          ctx.beginPath();
          ctx.moveTo(A + (1 - 2 * i) * 21, B);
          ctx.lineTo(A, B);
          ctx.lineTo(A, B + (1 - 2 * j) * 21);
          ctx.stroke();
        }
    }
}
function loop() {
  if (stream && video.readyState >= 2 && video.currentTime !== last) {
    last = video.currentTime;
    scan(video);
    draw();
  }
  requestAnimationFrame(loop);
}
function reset() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  canvas.width = 1280;
  canvas.height = 720;
  last = -1;
  scan(demo);
  draw();
  status.value = "●  DEMO";
  $("#camera").textContent = "Start camera";
}
$("#camera").onclick = async () => {
  if (!ready) return;
  if (stream) return reset();
  $("#camera").disabled = true;
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 } },
      audio: false,
    });
    await video.play();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    stream = video.srcObject;
    status.value = "●  LIVE";
    $("#camera").textContent = "Stop camera";
  } catch {
    video.srcObject?.getTracks().forEach((t) => t.stop());
    reset();
    status.value = "CAMERA UNAVAILABLE";
  } finally {
    $("#camera").disabled = false;
  }
};
document.querySelectorAll("footer nav:first-child button").forEach(
  (btn, i) =>
    (btn.onclick = () => {
      $(".active").classList.remove("active");
      btn.classList.add("active");
      mode = i;
      if (ready) draw();
    }),
);
function move(e) {
  const r = canvas.getBoundingClientRect();
  x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  if (ready) draw();
}
canvas.onpointerdown = (e) => {
  drag = true;
  canvas.setPointerCapture(e.pointerId);
  move(e);
};
canvas.onpointermove = (e) => {
  if (drag) move(e);
};
canvas.onlostpointercapture = () => (drag = false);
$("#save").onclick = () => {
  if (ready) {
    const a = document.createElement("a");
    a.download = "xray.png";
    a.href = canvas.toDataURL();
    a.click();
  }
};
try {
  await Promise.all([demo.decode(), skull.decode()]);
  ctx.drawImage(demo, 0, 0, 1280, 720);
  const wasm = await FilesetResolver.forVisionTasks("./vision");
  const options = (name) => ({
    baseOptions: { modelAssetPath: "vision/" + name + ".task" },
    runningMode: "VIDEO",
  });
  face = await FaceLandmarker.createFromOptions(wasm, options("face"));
  hands = await HandLandmarker.createFromOptions(wasm, {
    ...options("hand"),
    numHands: 2,
  });
  reset();
  ready = true;
  loop();
} catch (err) {
  status.value = "LOAD FAILED • RELOAD";
  console.error(err);
}
