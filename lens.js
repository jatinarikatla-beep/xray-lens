import { Controls } from "./controls.mjs?v=3";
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
  controls,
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
  if (stream) controls.update(points, now);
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
  const cursors = controls.pointer ? [controls.pointer] : controls.tracks;
  const drafts = cursors.map((c) => c.grab).filter((g) => g?.preview);
  const boxes = controls.boxes.concat(
    drafts.filter((g) => g.valid).map((g) => g.preview),
  );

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
    for (const box of boxes) {
      const [u, v, s, t] = box;

      const focus =
        cursors.find((c) => c.grab?.box === box) ||
        cursors.find((c) => !c.grab && c.hover?.box === box);
      const color = focus?.grab ? "#77ffdc" : focus ? "#cfabff" : "#f5efff";

      ctx.strokeStyle = focus ? color : "#eee2ff77";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.strokeRect(u, v, s, t);
      ctx.setLineDash([]);
      ctx.strokeStyle = color;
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
          const corner = (focus?.grab || focus?.hover)?.corner;
          const hot = corner && corner[0] === i && corner[1] === j;
          ctx.beginPath();
          ctx.arc(A, B, controls.unit * (hot ? 0.016 : 0.007), 0, Math.PI * 2);
          ctx.fillStyle = hot ? "#77ffdc" : color;
          ctx.fill();
        }
    }
  ctx.save();
  for (const g of drafts) {
    ctx.strokeStyle = g.valid ? "#77ffdc" : "#ffda98";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.strokeRect(...g.preview);
  }
  ctx.setLineDash([]);
  const movers = cursors.filter((c) => c.grab?.moving);
  if (movers.length) {
    const [x, y, w, h] = controls.bin;
    const hot = movers.some((c) => controls.deleting(c));
    ctx.fillStyle = hot ? "#bd2949" : "#241521e6";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h * 0.4);
    ctx.fill();
    ctx.strokeStyle = "#ff91a6";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.font = "bold " + h * 0.28 + "px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hot ? "Release to delete" : "×  Delete", x + w / 2, y + h / 2);
  }
  ctx.restore();
  for (const c of controls.tracks) {
    ctx.beginPath();
    ctx.arc(
      c.x,
      c.y,
      controls.unit * (c.closed ? 0.012 : 0.022),
      0,
      Math.PI * 2,
    );
    ctx.strokeStyle = c.grab ? "#77ffdc" : c.hover ? "#dfbaff" : "white";
    ctx.fillStyle = c.grab ? "#77ffdcaa" : "#17122166";
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
  }
}
function layout() {
  controls = new Controls(canvas.width, canvas.height, mode);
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
  layout();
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
    layout();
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
      layout();
      if (ready) draw();
    }),
);
$("#reset").onclick = () => {
  layout();
  if (ready) draw();
};
function position(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) * canvas.width) / r.width,
    y: ((e.clientY - r.top) * canvas.height) / r.height,
  };
}
canvas.onpointerdown = (e) => {
  if (!ready || controls.pointer) return;
  const p = position(e),
    grab = controls.begin(p, controls.unit * 0.05);
  if (!grab) return;
  controls.tracks = [];
  controls.pointer = { ...p, grab, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
  draw();
};
canvas.onpointermove = (e) => {
  if (!ready) return;
  const p = position(e),
    old = controls.pointer;
  const target = old?.grab || controls.hit(p, controls.unit * 0.05);
  canvas.style.cursor = target?.corner
    ? target.corner[0] === target.corner[1]
      ? "nwse-resize"
      : "nesw-resize"
    : target
      ? "move"
      : "default";
  if (old?.id !== e.pointerId) return;
  controls.pointer = {
    ...p,
    grab: old.grab,
    id: old.id,
    prev: { x: old.x, y: old.y },
  };
  controls.apply([controls.pointer]);
  draw();
};
canvas.onpointerup = (e) => {
  if (controls?.pointer?.id === e.pointerId) {
    controls.finish(controls.pointer);
    controls.pointer = null;
    draw();
  }
};
canvas.onlostpointercapture = (e) => {
  if (controls?.pointer?.id === e.pointerId) {
    controls.pointer = null;
    draw();
  }
};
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
