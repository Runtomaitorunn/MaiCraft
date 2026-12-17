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
  const play = find(".journey-play");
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
  const last = stops.length - 1;
  let index = 0, expanded = false, playing = false, visible = false, started = false;
  let frame, timer;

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
    pin.style.left = x * 100 + "%";
    pin.style.top = y * 100 + "%";
    return { city, pin, x, y };
  });
  const ticks = stops.map(({ year, city }, i) => {
    const tick = button(find(".journey-years"), year, () => select(i));
    const label = document.createElement("span");
    label.textContent = city;
    tick.append(label);
    return tick;
  });

  function path(from, to) {
    const xy = city => {
      const p = places.find(point => point.city === city);
      return [map.clientWidth * p.x, map.clientHeight * p.y];
    };
    if (from === to) return "";
    const [x,y] = xy(from), [u,v] = xy(to);
    if (v - y > map.clientHeight * .09 && Math.abs(x-u) < map.clientWidth * .1) {
      return `M${x} ${y} Q${x+30} ${v} ${u} ${v}`;
    }
    const east = Math.abs(x-u) < map.clientWidth * .2;
    const bend = east ? Math.min(x,u) - 52 : (x+u)/2;
    const rise = east ? Math.min(y,v) - 46 : Math.min(y,v) - map.clientHeight * .38;
    return `M${x} ${y} Q${bend} ${rise} ${u} ${v}`;
  }
  function draw() {
    const segments = stops.slice(1).map((s,i) => path(stops[i].city, s.city));
    track.setAttribute("d", segments.join(" "));
    flight.setAttribute("d", expanded ? segments.join(" ") : segments[index-1] || "");
  }
  function cancel() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    plane.setAttribute("visibility", "hidden");
    flight.style.strokeDasharray = "";
  }
  function setPlaying(value) {
    playing = value;
    play.textContent = value ? "Ⅱ" : "▶";
    play.setAttribute("aria-label", value ? (zh ? "暂停" : "Pause") : (zh ? "播放经历" : "Play experience"));
  }
  function show(byCity = false) {
    cancel();
    const current = stops[index];
    ticks.forEach((tick,i) => tick.setAttribute("aria-pressed", expanded || (byCity ? stops[i].city === current.city : i === index)));
    for (const { city, pin } of places) pin.setAttribute("aria-pressed", expanded || city === current.city);
    toggle.setAttribute("aria-expanded", expanded);
    toggle.textContent = expanded ? (zh ? "收起 −" : "collapse −") : (zh ? "展开 +" : "expand +");
    const all = [...entries].sort((a,b) => b.period.localeCompare(a.period));
    render(expanded ? all : byCity ? all.filter(e => e.location === current.city) : current.rows);
    draw();
    const length = flight.getTotalLength();
    if (!expanded && !byCity && length && !reduced.matches) {
      const start = performance.now();
      const fly = now => {
        const t = Math.min(1, (now-start)/1800);
        const distance = length * t*t*(3-2*t);
        const p = flight.getPointAtLength(distance);
        const next = flight.getPointAtLength(distance+1);
        const angle = Math.atan2(next.y-p.y, next.x-p.x)*180/Math.PI;
        flight.style.strokeDasharray = distance + " " + (length+1);
        plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle}) scale(${Math.min(1,length/150)*Math.sin(Math.PI*t)**.4})`);
        plane.setAttribute("visibility", t < 1 ? "visible" : "hidden");
        if (t < 1) frame = requestAnimationFrame(fly);
      };
      fly(start);
    }
    if (playing && visible) timer = setTimeout(() => {
      if (index === last) setPlaying(false);
      else { index++; show(); }
    }, length ? 3600 : 2300);
  }
  function select(i, byCity = false) {
    started = true;
    setPlaying(false);
    expanded = false;
    index = i;
    show(byCity);
  }
  toggle.addEventListener("click", () => {
    started = true;
    setPlaying(false);
    expanded = !expanded;
    show();
  });
  play.addEventListener("click", () => {
    started = true;
    setPlaying(!playing);
    if (!playing) return cancel();
    expanded = false;
    if (index === last) index = 0;
    show();
  });
  setPlaying(false);
  show();
  new ResizeObserver(draw).observe(map);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) return cancel();
    if (!started && !reduced.matches) {
      started = true;
      setPlaying(true);
    }
    if (playing) show();
  }, { threshold: .25 }).observe(map);
  reduced.addEventListener("change", () => { cancel(); setPlaying(false); });
}
