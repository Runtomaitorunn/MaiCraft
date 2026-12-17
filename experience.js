// City centres [longitude, latitude], in the projection of experience-map.svg.
const cities = [
  ["Nanjing", "南京", 118.8, 32.06],
  ["Shanghai", "上海", 121.46, 31.22],
  ["London", "伦敦", -0.13, 51.51],
  ["Hong Kong", "香港", 114.17, 22.28],
];

export function startExperience(content, locale, render) {
  const root = document.querySelector("#experience");
  const find = selector => root.querySelector(selector);
  const map = find(".journey-map");
  const track = find(".journey-track");
  const flight = find(".journey-flight");
  const plane = find(".journey-plane");
  const toggle = find(".journey-expand");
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
  let view = overview, index = 0, expanded = false, byCity = false;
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
  const ticks = stops.map(({ year, city }, i) => {
    const tick = button(find(".journey-years"), year, () => select(i));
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
    const x = Math.max(.36/zoom, Math.min(1-.36/zoom, next.x));
    const y = Math.max(.36/zoom, Math.min(1-.36/zoom, next.y));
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
    track.setAttribute("d", expanded ? "" : zoom > 1.5 ? activeRoute : routes);
    flight.setAttribute("d", expanded ? routes : activeRoute);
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
      draw({ x: from.x+(target.x-from.x)*t, y: from.y+(target.y-from.y)*t, zoom }, progress);
      if (t < 1 || progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  function show() {
    const current = stops[index];
    ticks.forEach((tick,i) => tick.setAttribute("aria-pressed", expanded || (byCity ? stops[i].city === current.city : i === index)));
    for (const { city, pin } of places) pin.setAttribute("aria-pressed", expanded || city === current.city);
    toggle.setAttribute("aria-expanded", expanded);
    toggle.textContent = expanded ? (zh ? "收起 −" : "collapse −") : (zh ? "展开 +" : "expand +");
    const all = [...entries].sort((a,b) => b.period.localeCompare(a.period));
    render(expanded ? all : byCity ? all.filter(e => e.location === current.city) : current.rows);
    const dest = route[index], origin = route[index-1];
    if (expanded) return move(overview);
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
    expanded = false;
    show();
  }
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    show();
  });

  const labels = zh ? ["放大","缩小","查看全图"] : ["Zoom in","Zoom out","Fit map"];
  const tools = [...root.querySelectorAll("[data-zoom]")];
  function zoomBy(factor) {
    const zoom = Math.min(24,Math.max(1,view.zoom*factor));
    move(zoom === 1 ? overview : { ...view, zoom });
  }
  tools.forEach((tool,i) => {
    tool.title = labels[i];
    tool.setAttribute("aria-label", labels[i]);
    tool.addEventListener("click", () => zoomBy([2,.5,0][i]));
  });

  map.setAttribute("aria-label", zh ? "拖动或使用方向键移动地图" : "Drag or use arrow keys to pan the map");
  function pan(base, dx, dy) {
    cancelAnimationFrame(frame);
    draw({ x: base.x-dx/width/base.zoom, y: base.y-dy/height/base.zoom, zoom: base.zoom });
  }
  map.addEventListener("pointerdown", e => {
    if (e.button === 0 && e.isPrimary) drag = { id:e.pointerId, x:e.clientX, y:e.clientY, base:view };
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
