import { geoProjection, geoPath } from "./assets/vendor/d3-geo.js";
import land from "./assets/brand/experience-land.js";

const homeLongitude = 63;
const homeLatitude = 37;
const verticalScale = .91;
const focusZoom = 1.42;
const radians = Math.PI / 180;
const wrapAngle = angle => angle - 360 * Math.round(angle / 360);
const home = { yaw: 0, zoom: 1, x: 0, y: 0 };

// Blend an orthographic globe with a cylindrical map. Longitudes compress
// toward the edges, but rotating never moves a place off its latitude.
const axis = (angle, radius = 1) => .58 * angle + .42 * radius * Math.sin(angle);
function globe(lon, lat) {
  return [axis(lon, Math.cos(lat)), axis(lat)];
}

// Invert that same curve for pointer picking. Its slope is always positive.
function angleAt(value, radius = 1) {
  let angle = value;
  for (let i = 0; i < 5; i++) {
    angle -= (axis(angle, radius) - value) / (.58 + .42 * radius * Math.cos(angle));
  }
  return angle;
}

globe.invert = (x, y) => {
  const lat = angleAt(y);
  return [angleAt(x, Math.cos(lat)), lat];
};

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
  const projection = geoProjection(globe).center([0, homeLatitude]).precision(.45);
  const path = geoPath(projection, ctx);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let view = home, drag, frame;
  let manualZoom = 1;
  let width, height, pixelRatio, radius, aspect, pinSize;

  function draw() {
    if (!width || !height) return;
    projection.rotate([view.yaw - homeLongitude, 0])
      .scale(radius * view.zoom)
      .translate([width * (.5 + view.x), height * (.5 + view.y) / aspect]);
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
      // Let a city leave with the fading coastline, before its label is clipped.
      const edge = Math.hypot(2*x/width - 1, 2*y/height - 1);
      pin.hidden = edge >= .94;
      pin.style.opacity = Math.min(1, Math.max(0, (.94 - edge) / .18));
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

  // Use the same interruptible camera move for a city, a year, and Fit map.
  function flyTo(target, duration) {
    cancelAnimationFrame(frame);
    const from = view;
    const travel = wrapAngle(target.yaw - from.yaw);
    // When already focused, pull back a little for a long trip, or make
    // a small push in place for nearby stops. Neither changes the end scale.
    const depth = from.zoom === target.zoom && target.zoom > 1
      ? (Math.abs(travel) > 45 ? -.12 : .035) : 0;
    const start = performance.now();
    function step(now) {
      const t = Math.max(0, (now - start) / duration);
      if (t >= 1 || reduced.matches) {
        view = target;
        draw();
        return;
      }
      const p = 1 - (1 - t) ** 3 * (1 + 3*t);
      const zoom = from.zoom * (target.zoom / from.zoom) ** p * (1 + depth * 4*p*(1-p));
      const shift = target.zoom === from.zoom ? p : (zoom - from.zoom) / (target.zoom - from.zoom);
      view = {
        yaw: wrapAngle(from.yaw + travel*p), zoom,
        x: from.x + (target.x - from.x)*shift,
        y: from.y + (target.y - from.y)*shift,
      };
      draw();
      frame = requestAnimationFrame(step);
    }
    step(start);
  }

  function focus({ coordinates: [lon, lat], pin }) {
    if (pin.hidden) manualZoom = 1;
    const zoom = Math.max(focusZoom, manualZoom);
    const y = (axis(lat*radians) - axis(homeLatitude*radians)) * verticalScale * zoom;
    const limit = (zoom - 1) / 2;
    const yaw = wrapAngle(homeLongitude - lon);
    const travel = Math.abs(wrapAngle(yaw - view.yaw));
    flyTo({ yaw, zoom, x: 0, y: Math.max(-limit, Math.min(limit, y)) }, 380 + travel * 1.6);
  }

  function reset() {
    manualZoom = 1;
    flyTo(home, 520);
  }

  function zoomAt(factor, x = width/2, y = height/2) {
    const zoom = Math.min(24, Math.max(1, view.zoom * factor));
    if (zoom === view.zoom) return false;
    cancelAnimationFrame(frame);
    manualZoom = zoom;
    const limit = (zoom - 1) / 2;
    const shift = (offset, anchor) =>
      Math.max(-limit, Math.min(limit, anchor + (offset - anchor) * zoom / view.zoom));
    view = { yaw: view.yaw, zoom, x: shift(view.x, x/width - .5), y: shift(view.y, y/height - .5) };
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

  // Preserve the grabbed longitude under the pointer, even at the edge or
  // at high zoom. Use the latitude of the initial grab for the entire drag.
  function longitude(x, y) {
    return projection.invert([x, y/aspect])[0];
  }

  function spin(delta) {
    view = { ...view, yaw: wrapAngle(view.yaw + delta) };
    draw();
  }

  map.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelAnimationFrame(frame);
    const box = map.getBoundingClientRect();
    const x = e.clientX - box.left, y = e.clientY - box.top;
    drag = { id: e.pointerId, left: box.left, x, y, lon: longitude(x, y), time: e.timeStamp, speed: 0 };
    if (!e.target.closest("button")) map.setPointerCapture(e.pointerId);
  });
  map.addEventListener("pointermove", e => {
    if (e.pointerId !== drag?.id) return;
    const x = e.clientX - drag.left, dx = x - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 5) return;
      map.setPointerCapture(e.pointerId);
      drag.moved = true;
    }
    const dt = Math.max(1, e.timeStamp - drag.time);
    drag.speed += (dx/dt - drag.speed) * (1 - Math.exp(-dt / 32));
    drag.time = e.timeStamp;
    drag.x = x;
    if (dx) spin(wrapAngle(longitude(x, drag.y) - drag.lon));
  });

  function coast({ x, y, speed }) {
    if (reduced.matches || Math.abs(speed) < .22) return;
    // Cap momentum on short screens. A deliberate slow placement stays put.
    const duration = Math.min(320, 240 * Math.abs(speed));
    const distance = Math.sign(speed) * Math.min(width * .08, Math.abs(speed) * duration / 3);
    const travel = wrapAngle(longitude(x + distance, y) - longitude(x, y));
    const yaw = view.yaw, start = performance.now();
    function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      view = { ...view, yaw: wrapAngle(yaw + travel * (1 - (1-t)**3)) };
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    map.addEventListener(type, e => {
      if (drag?.id !== e.pointerId || (type === "lostpointercapture" && e.target !== map)) return;
      if (type === "pointerup" && drag.moved && e.timeStamp - drag.time < 65) coast(drag);
      drag = null;
    });
  }
  map.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      cancelAnimationFrame(frame);
      const dx = e.key === "ArrowLeft" ? 48 : -48;
      spin(wrapAngle(longitude(width/2 + dx, height/2) - longitude(width/2, height/2)));
    } else if (e.key === "Home") reset();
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
    radius = width * .337;
    aspect = height * verticalScale / radius;
    projection.clipExtent([[0,0], [width,height/aspect]]);
    draw();
  }).observe(map);
  return { reset, focus };
}
