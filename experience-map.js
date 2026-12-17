import { geoAzimuthalEqualArea, geoPath } from "./assets/vendor/d3-geo.js";
import land from "./assets/brand/experience-land.js";

const homeLongitude = 63;
const latitude = 51;
const radians = Math.PI / 180;
const wrapAngle = angle => angle - 360 * Math.round(angle / 360);

function dotPattern(ctx) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 10;
  const pen = tile.getContext("2d");
  pen.fillStyle = "#aabbdf";
  pen.fillRect(0, 0, 10, 10);
  pen.fillStyle = "#728ac6";
  pen.arc(5, 5, 2, 0, 2*Math.PI);
  pen.fill();
  const pattern = ctx.createPattern(tile, "repeat");
  pattern.setTransform(new DOMMatrix().scale(.5));
  return pattern;
}

export function connectMap(map, places) {
  const canvas = map.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const dots = dotPattern(ctx);
  const projection = geoAzimuthalEqualArea().precision(.45).clipAngle(112);
  const path = geoPath(projection, ctx);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let yaw = 0, zoom = 1, offsetX = 0, offsetY = 0;
  let drag, resetFrame;
  let width, height, pixelRatio, radius, aspect, pinSize;

  function draw() {
    if (!width || !height) return;
    projection.rotate([yaw - homeLongitude, -latitude])
      .scale(radius * zoom)
      .translate([width * (.5 + offsetX), height * (.5 + offsetY) / aspect]);
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio * aspect, 0, 0);
    ctx.clearRect(0, 0, width, height/aspect);
    ctx.beginPath();
    path(land);
    // Keep the printed dot grid fixed in screen space as the coastline moves.
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.fillStyle = dots;
    ctx.fill();
    const points = places.map(({ pin, coordinates }) => {
      const [x, py] = projection(coordinates);
      const y = py * aspect;
      pin.hidden = x < 0 || x > width || y < 0 || y > height;
      return { pin, x, y };
    });
    // At overview scale Nanjing and Shanghai can fall within a single dot.
    // Separate just the symbols until zooming resolves the two positions.
    for (const [i, a] of points.entries()) {
      for (const b of points.slice(i+1)) {
        const dx = b.x-a.x, dy = b.y-a.y;
        const distance = Math.hypot(dx, dy);
        if (!distance || distance >= pinSize + 1) continue;
        const shift = (pinSize + 1 - distance) / (2*distance);
        a.x -= dx*shift;
        a.y -= dy*shift;
        b.x += dx*shift;
        b.y += dy*shift;
      }
    }
    for (const { pin, x, y } of points) {
      pin.style.left = x + "px";
      pin.style.top = y + "px";
    }
  }

  // Spin around the geographic axis. The fixed latitude keeps north upright.
  function spin(dx) {
    cancelAnimationFrame(resetFrame);
    yaw = wrapAngle(yaw + dx / (radius * zoom * Math.cos(latitude * radians) * radians));
    draw();
  }

  function reset(animate = true) {
    cancelAnimationFrame(resetFrame);
    const angle = yaw, scale = zoom, x = offsetX, y = offsetY;
    if (!angle && scale === 1) return;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 520));
      const remaining = 1 - t*t*(3 - 2*t);
      yaw = angle * remaining;
      zoom = scale ** remaining;
      const shift = scale > 1 ? (zoom - 1) / (scale - 1) : 0;
      offsetX = x * shift;
      offsetY = y * shift;
      draw();
      if (t < 1) resetFrame = requestAnimationFrame(step);
    }
    if (!animate || reduced.matches) step(start + 520);
    else resetFrame = requestAnimationFrame(step);
  }

  // Move the projection origin on zoom so the pointer stays on its geographic point.
  // Keep this offset separate from rotation, including when zooming away from centre.
  function zoomAt(factor, x = width/2, y = height/2) {
    const next = Math.min(24, Math.max(1, zoom * factor));
    if (next === zoom) return false;
    cancelAnimationFrame(resetFrame);
    const limit = (next - 1) / 2;
    const shift = (offset, anchor) =>
      Math.max(-limit, Math.min(limit, anchor + (offset - anchor) * next/zoom));
    offsetX = shift(offsetX, x/width - .5);
    offsetY = shift(offsetY, y/height - .5);
    zoom = next;
    draw();
    return true;
  }

  map.addEventListener("wheel", e => {
    if (drag || e.ctrlKey || e.metaKey || !e.deltaY) return;
    const box = map.getBoundingClientRect();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    const factor = Math.exp(-Math.max(-300, Math.min(300, e.deltaY*unit)) * .0025);
    if (zoomAt(factor, e.clientX-box.left, e.clientY-box.top)) e.preventDefault();
  }, { passive: false });

  map.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelAnimationFrame(resetFrame);
    drag = { id: e.pointerId, x: e.clientX };
    if (!e.target.closest("button")) map.setPointerCapture(e.pointerId);
  });
  map.addEventListener("pointermove", e => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return;
      map.setPointerCapture(e.pointerId);
      drag.moved = true;
    }
    if (dx) spin(dx);
    drag.x = e.clientX;
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    map.addEventListener(type, e => {
      if (drag?.id === e.pointerId && (type !== "lostpointercapture" || e.target === map)) drag = null;
    });
  }
  map.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") spin(48);
    else if (e.key === "ArrowRight") spin(-48);
    else if (e.key === "Home") reset();
    else if (e.key === "+" || e.key === "=") zoomAt(2);
    else if (e.key === "-") zoomAt(.5);
    else return;
    e.preventDefault();
  });

  new ResizeObserver(() => {
    width = map.clientWidth;
    height = map.clientHeight;
    if (!width || !height) return;
    pinSize = parseFloat(getComputedStyle(places[0].pin, "::before").width);
    pixelRatio = Math.min(window.devicePixelRatio, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    radius = width * .393;
    aspect = height * .85 / radius;
    projection.clipExtent([[0,0], [width,height/aspect]]);
    draw();
  }).observe(map);
  return reset;
}
