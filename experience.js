// City centres [longitude, latitude], in the projection of experience-map.svg.
const cities = [
  ["Nanjing", "南京", 118.8, 32.06],
  ["Shanghai", "上海", 121.46, 31.22],
  ["London", "伦敦", -0.13, 51.51],
  ["Hong Kong", "香港", 114.17, 22.28],
];

// The initial 1000 × 440 view spans 200 degrees of longitude.
const worldWidth = 1800 / 1000;
const wrap = x => x - worldWidth * Math.round(x / worldWidth);

export function startExperience(content, locale, render) {
  const root = document.querySelector("#experience");
  const find = selector => root.querySelector(selector);
  const map = find(".journey-map");
  const track = find(".journey-track");
  const flight = find(".journey-flight");
  const plane = find(".journey-plane");
  const modes = [...root.querySelectorAll(".experience-switch button")];
  const land = find("#map-coast g");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const zh = locale.startsWith("zh");
  const entries = [...content.education.items, ...content.industry.items];
  // A split degree can share a stop with a job in the same city.
  const stops = [];
  for (const entry of entries) {
    for (const period of entry.period.split(/[,、]\s*/)) {
      const year = period.slice(0, 4);
      const city = entry.location;
      let stop = stops.find(s => s.year === year && s.city === city);
      if (!stop) {
        stop = { year, city, rows: [] };
        stops.push(stop);
      }
      stop.rows.push({ ...entry, period });
    }
  }
  stops.sort((a, b) => a.year.localeCompare(b.year));
  const overview = { x: .5, y: .5, zoom: 1 };
  let view = overview, index = 0, byCity = false;
  let frame, drag, width, height;

  const button = (parent, title, onClick) => {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = title;
    element.addEventListener("click", onClick);
    parent.append(element);
    return element;
  };
  const places = cities.map(([name, local, lon, lat]) => {
    const city = zh ? local : name;
    const pin = button(map, city, () => select(stops.findLastIndex(s => s.city === city), true));
    pin.className = "journey-pin " + name.toLowerCase().replace(" ", "-");
    const x = (180 + 5 * lon) / 1000;
    const y = (450 - 6.25 * lat) / 440;
    return { city, pin, x, y };
  });
  const timeline = find(".journey-years");
  const yearSpan = stops.at(-1).year - stops[0].year || 1;
  timeline.style.setProperty("--years", yearSpan);
  const ticks = stops.map(({ year, city }, i) => {
    const tick = button(timeline, year, () => select(i));
    tick.style.left = (year - stops[0].year) / yearSpan * 100 + "%";
    const label = document.createElement("span");
    label.textContent = city;
    tick.append(label);
    return tick;
  });

  function path(a, b) {
    if (a === b) return "";
    const [x,y] = a.screen, [u,v] = b.screen;
    const start = "M" + x + " " + y + " Q";
    const end = " " + u + " " + v;
    if (b.y - a.y > .09 && Math.abs(a.x - b.x) < .1) {
      return start + (x + height*.14) + " " + v + end;
    }
    const lift = Math.min(height*.42, Math.abs(u-x)*.52 + 36);
    return start + (x+u)/2 + " " + (Math.min(y,v)-lift) + end;
  }

  const route = stops.map(stop => places.find(p => p.city === stop.city));
  function draw(next, progress = 1) {
    if (!width || !height) return;
    const { zoom } = next;
    const x = .5 + wrap(next.x - .5);
    const y = Math.max(-112.5/440, Math.min(1012.5/440, next.y));
    view = { x, y, zoom };
    const w = width*zoom, h = height*zoom;
    const left = width/2-x*w, top = height/2-y*h;
    land.setAttribute("transform", `translate(${left} ${top}) scale(${w/1000} ${h/440})`);
    map.classList.toggle("zoomed", zoom > 1);
    for (const p of places) {
      const px = left + p.x*w, py = top + p.y*h;
      p.screen = [px,py];
      p.pin.hidden = px < 0 || px > width || py < 0 || py > height;
      p.pin.style.left = px + "px";
      p.pin.style.top = py + "px";
    }
    const segments = route.slice(1).map((p,i) => path(route[i], p));
    const activeRoute = byCity ? "" : segments[index-1] || "";
    const routes = [...new Set(segments)].join(" ");
    track.setAttribute("d", zoom > 1.5 ? activeRoute : routes);
    flight.setAttribute("d", activeRoute);
    plane.setAttribute("visibility","hidden");
    flight.style.strokeDasharray = "";
    if (progress <= 0 || progress >= 1) return;
    const length = flight.getTotalLength();
    if (!length) return;
    const distance = progress*length;
    const p = flight.getPointAtLength(distance);
    const nextPoint = flight.getPointAtLength(distance+1);
    const angle = Math.atan2(nextPoint.y-p.y, nextPoint.x-p.x)*180/Math.PI;
    flight.style.strokeDasharray = distance + " " + (length+1);
    plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle}) scale(${Math.sin(progress*Math.PI)**.4})`);
    plane.setAttribute("visibility","visible");
  }

  function move(target, fly = false) {
    cancelAnimationFrame(frame);
    if (reduced.matches) return draw(target);
    const from = view, start = performance.now();
    const ease = t => t*t*(3-2*t);
    const step = now => {
      const elapsed = Math.max(0, now-start);
      const t = ease(Math.min(1,elapsed/660));
      const progress = fly ? ease(Math.max(.00001, Math.min(1,(elapsed-430)/1300))) : 1;
      const zoom = 1/((1-t)/from.zoom + t/target.zoom);
      draw({ x: from.x+wrap(target.x-from.x)*t, y: from.y+(target.y-from.y)*t, zoom }, progress);
      if (t < 1 || progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  function show() {
    const current = stops[index];
    ticks.forEach((tick,i) => tick.setAttribute("aria-pressed", byCity ? stops[i].city === current.city : i === index));
    for (const { city, pin } of places) pin.setAttribute("aria-pressed", city === current.city);
    render(byCity ? entries.filter(e => e.location === current.city)
      .sort((a,b) => b.period.localeCompare(a.period)) : current.rows);
    const dest = route[index], origin = route[index-1];
    if (byCity) return move({ x: dest.x, y: dest.y, zoom: 3 });
    const fly = origin && origin !== dest;
    const short = fly && Math.abs(origin.x-dest.x) < .1;
    move(short ? {
      x: (dest.x+origin.x)/2, y: (dest.y+origin.y)/2,
      zoom: Math.min(22, .46/Math.abs(dest.y-origin.y), .42/Math.abs(dest.x-origin.x)),
    } : overview, fly);
  }

  function select(i, city = false) {
    index = i;
    byCity = city;
    show();
  }

  function switchView(active) {
    for (const button of modes) {
      button.setAttribute("aria-pressed", button === active);
      document.getElementById(button.getAttribute("aria-controls")).hidden = button !== active;
    }
    if (active === modes[1]) cancelAnimationFrame(frame);
  }
  modes.forEach((button, i) => {
    if (zh) button.textContent = ["地图", "列表"][i];
    button.addEventListener("click", () => switchView(button));
  });
  function followHash() {
    if (["#education", "#industry"].includes(location.hash)) switchView(modes[1]);
    if (location.hash === "#experience") switchView(modes[0]);
  }
  followHash();
  window.addEventListener("hashchange", followHash);

  const fit = find('[data-zoom="fit"]');
  fit.title = zh ? "恢复全图" : "Fit map";
  fit.setAttribute("aria-label", fit.title);
  fit.addEventListener("click", () => move(overview));

  // Keep the map coordinate under the pointer fixed as the scale changes.
  function zoomAt(factor, x = .5, y = .5) {
    const zoom = Math.min(24, Math.max(1, view.zoom * factor));
    if (zoom === view.zoom) return false;
    cancelAnimationFrame(frame);
    const shift = 1 / view.zoom - 1 / zoom;
    draw({ zoom, x: view.x + (x-.5)*shift, y: view.y + (y-.5)*shift });
    return true;
  }
  map.addEventListener("wheel", e => {
    if (drag || e.ctrlKey || e.metaKey || !e.deltaY) return;
    const box = map.getBoundingClientRect();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? height : 1;
    const factor = Math.exp(-Math.max(-300, Math.min(300, e.deltaY*unit)) * .0025);
    if (zoomAt(factor, (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height)) e.preventDefault();
  }, { passive: false });

  map.setAttribute("aria-label", zh ? "拖动或方向键平移，滚轮或加减键缩放" : "Drag or use arrow keys to pan. Scroll or use plus and minus to zoom.");
  function pan(base, dx, dy) {
    cancelAnimationFrame(frame);
    draw({ x: base.x-dx/width/base.zoom, y: base.y-dy/height/base.zoom, zoom: base.zoom });
  }
  map.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelAnimationFrame(frame);
    draw(view);
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, base:view };
    if (!e.target.closest("button")) map.setPointerCapture(e.pointerId);
  });
  map.addEventListener("pointermove", e => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx,dy) < 6) return;
      map.setPointerCapture(e.pointerId);
      drag.moved = true;
    }
    pan(drag.base,dx,dy);
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) {
    map.addEventListener(type, e => {
      if (drag?.id === e.pointerId && (type !== "lostpointercapture" || e.target === map)) drag = null;
    });
  }
  map.addEventListener("keydown", e => {
    const directions = {ArrowRight:[-48,0],ArrowLeft:[48,0],ArrowDown:[0,-48],ArrowUp:[0,48]};
    if (directions[e.key]) pan(view,...directions[e.key]);
    else if (e.key === "Home") move(overview);
    else if (e.key === "+" || e.key === "=") zoomAt(2);
    else if (e.key === "-") zoomAt(.5);
    else return;
    e.preventDefault();
  });
  new ResizeObserver(() => {
    width = map.clientWidth;
    height = map.clientHeight;
    draw(view);
  }).observe(map);
  reduced.addEventListener("change", () => move(view));
  show();
}
