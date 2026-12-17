// City centres in geographic coordinates [longitude, latitude].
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
  const modes = [...root.querySelectorAll(".experience-switch button")];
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
    const pin = button(map, city, () => choose(stops.findLastIndex(s => s.city === city), true));
    pin.className = "journey-pin " + name.toLowerCase().replace(" ", "-");
    pin.hidden = true;
    return { city, pin, coordinates: [lon, lat] };
  });
  const timeline = find(".journey-years");
  const yearSpan = stops.at(-1).year - stops[0].year || 1;
  timeline.style.setProperty("--years", yearSpan);
  const ticks = stops.map(({ year, city }, i) => {
    const tick = button(timeline, year, () => choose(i));
    tick.style.left = (year - stops[0].year) / yearSpan * 100 + "%";
    const label = document.createElement("span");
    label.textContent = city;
    tick.append(label);
    return tick;
  });

  function select(index, byCity = false) {
    const current = stops[index];
    ticks.forEach((tick,i) => tick.setAttribute("aria-pressed", byCity ? stops[i].city === current.city : i === index));
    for (const { city, pin } of places) {
      pin.setAttribute("aria-pressed", city === current.city);
    }
    render(byCity ? entries.filter(e => e.location === current.city)
      .sort((a,b) => b.period.localeCompare(a.period)) : current.rows);
  }

  function switchView(active) {
    for (const button of modes) {
      button.setAttribute("aria-pressed", button === active);
      document.getElementById(button.getAttribute("aria-controls")).hidden = button !== active;
    }
  }
  modes.forEach((button, i) => {
    if (zh) button.querySelector("span").textContent = ["地图", "列表"][i];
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
  map.setAttribute("aria-label", zh ? "左右拖动或按左右方向键旋转地图，滚轮或加减键缩放" : "Drag horizontally or use the left and right arrow keys to rotate the map. Scroll or use plus and minus to zoom.");
  select(0);

  // Load the coastlines separately so the rest of the portfolio can render first.
  const controls = import("./experience-map.js").then(({ connectMap }) => connectMap(map, places));
  fit.addEventListener("click", () => controls.then(view => view.reset()));

  function choose(index, byCity = false) {
    select(index, byCity);
    const place = places.find(p => p.city === stops[index].city);
    controls.then(view => view.focus(place));
  }
}
