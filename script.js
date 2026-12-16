import { startHeadingReveal } from "./heading-reveal.js";
import { createHeroFrostRenderer } from "./hero-frost.js";

const CONTENT_URL = "data/content.json";
const FALLBACK_LOCALE = "en";
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const getPathValue = (source, path) => {
  return path.split(".").reduce((value, key) => {
    if (value && Object.prototype.hasOwnProperty.call(value, key)) {
      return value[key];
    }

    return "";
  }, source);
};

const getRequestedLocale = (content) => {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("lang") || window.localStorage.getItem("portfolioLocale");
  const defaultLocale = content.defaultLocale || FALLBACK_LOCALE;

  if (requested && content.locales[requested]) {
    return requested;
  }

  return defaultLocale;
};

const applyTextBindings = (localeContent) => {
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = getPathValue(localeContent, element.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-attr]").forEach((element) => {
    element.dataset.i18nAttr.split(",").forEach((binding) => {
      const [attribute, path] = binding.split(":");
      const value = getPathValue(localeContent, path);

      if (attribute && value) {
        element.setAttribute(attribute, value);
      }
    });
  });
};

const revealHeroTitle = async () => {
  const title = document.querySelector("#hero-title");
  if (!title) return;

  try {
    await document.fonts.load('700 1em "Montserrat Hero"', "Ye Mai");
  } catch {
    title.setAttribute("data-font-failed", "");
  }

  title.removeAttribute("data-font-pending");
};

const renderNav = (links) => {
  const nav = document.querySelector("#nav-links");
  if (!nav) return;

  nav.replaceChildren();

  links.forEach((item) => {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;
    nav.append(link);
  });
};

const openArtistDisclosureForTarget = (targetId, shouldScroll = false) => {
  if (!targetId) return;

  const target = document.getElementById(targetId);
  const disclosure = document.querySelector("#artist-disclosure");
  if (!target || !disclosure || !disclosure.contains(target)) return;

  disclosure.open = true;

  if (shouldScroll) {
    window.setTimeout(() => {
      if (disclosure.open && window.location.hash.slice(1) === targetId) {
        target.scrollIntoView({ behavior: prefersReducedMotion.matches ? "instant" : "smooth", block: "start" });
      }
    }, prefersReducedMotion.matches ? 0 : 760);
  }
};

const startArtistDisclosureBehavior = () => {
  const disclosure = document.querySelector("#artist-disclosure");
  const summary = disclosure?.querySelector(".artist-disclosure-summary");
  const track = summary?.querySelector(".cut-track");
  const handle = track?.querySelector(".cut-handle");
  const fold = disclosure?.querySelector(".artist-fold");
  if (!handle || !fold) return;

  const heading = document.querySelector(".artist-heading");
  const portrait = document.querySelector(".artist-portrait");
  let introAnimations = [];
  const cutThreshold = 0.4;
  let progress = 0;
  let drag = null;
  let frame = 0;
  let coasting = false;
  let hovered = false;
  let inView = false;

  // The reference loop gives two quick snips, then settles in an open pose.
  const idleBeats = [[0, 30], [5, 34], [10, 0], [15, 30], [20, 0], [25, 34], [30, 30], [38, 30]];
  const cuttingBeats = [[0, 30], [9.5, 0], [19, 30], [28.5, 0], [38, 30]];
  const loopDuration = 38000 / 30;
  const snipFrames = (cutting, sign) => (cutting ? cuttingBeats : idleBeats).map(([beat, angle]) => ({
    offset: beat / 38,
    transform: `rotate(${sign * angle}deg)`,
    easing: cutting ? "linear" : "ease-in-out",
  }));
  let cutting = false;
  const blades = [...handle.querySelectorAll(".scissor-upper, .scissor-lower")].map((element) => {
    const sign = element.classList.contains("scissor-upper") ? -1 : 1;
    const animation = element.animate(snipFrames(false, sign), { duration: loopDuration, iterations: Infinity });
    return { element, sign, animation };
  });
  const syncSnipping = () => {
    const visible = inView && !document.hidden && !disclosure.open;
    const nextCutting = Boolean(drag || frame);
    if (cutting !== nextCutting) {
      const matrix = new DOMMatrix(getComputedStyle(blades[0].element).transform);
      const angle = Math.abs(Math.atan2(matrix.b, matrix.a)) * 180 / Math.PI;
      // Enter the new loop at the current opening so the blades never snap on pickup or release.
      const beat = nextCutting ? 9.5 * (1 - Math.min(angle, 30) / 30) : 10 - 5 * angle / 34;
      cutting = nextCutting;
      for (const { sign, animation } of blades) {
        animation.effect.setKeyframes(snipFrames(cutting, sign));
        animation.currentTime = loopDuration * beat / 38;
      }
    }
    for (const { animation } of blades) {
      animation.updatePlaybackRate(hovered || cutting ? 1.25 : 1);
      if (visible && !prefersReducedMotion.matches) {
        animation.play();
      } else {
        animation.pause();
        if (prefersReducedMotion.matches) animation.currentTime = 0;
      }
    }
  };
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncSnipping();
  }).observe(summary);
  document.addEventListener("visibilitychange", syncSnipping);
  prefersReducedMotion.addEventListener("change", syncSnipping);
  handle.addEventListener("pointerenter", (event) => {
    hovered = event.pointerType !== "touch";
    syncSnipping();
  });
  handle.addEventListener("pointerleave", () => {
    hovered = false;
    syncSnipping();
  });

  const drawCut = (value) => {
    progress = value;
    summary.style.setProperty("--cut-progress", `${value * 100}%`);
  };

  const between = (min, max) => min + Math.random() * (max - min);
  const scrapColors = ["var(--noomo-ink)", "var(--scrap-orange)", "var(--scrap-blue)"];
  let scrapIndex = 0;
  const releaseScrap = (value) => {
    const scrap = document.createElement("span");
    scrap.className = "cut-scrap";
    scrap.style.backgroundColor = scrapColors[scrapIndex++ % scrapColors.length];
    scrap.style.left = `${value * 100}%`;
    scrap.style.width = `${between(3, 6)}px`;
    scrap.style.height = `${between(2, 4)}px`;
    track.append(scrap);

    const duration = between(0.58, 0.92);
    const kickX = between(-145, 30);
    const kickY = Math.random() < 0.65 ? between(-205, -110) : between(20, 85);
    const fallSpeed = between(85, 125);
    const phase = between(0, 2 * Math.PI);
    const flutterRate = between(7, 13);
    const spin = between(-220, 220);
    const fadeStart = between(0.60, 0.78);
    const poses = Array.from({ length: 17 }, (_, index) => {
      const t = index / 16;
      const seconds = t * duration;
      // Air resistance damps the initial kick as the scrap settles into a drifting fall.
      const dampedTime = (1 - Math.exp(-4 * seconds)) / 4;
      const flutter = phase + seconds * flutterRate;
      const x = kickX * dampedTime + 10 * t * Math.sin(flutter);
      const y = fallSpeed * seconds + (kickY - fallSpeed) * dampedTime;
      const face = Math.cos(flutter);
      const fade = Math.max(0, (t - fadeStart) / (1 - fadeStart));
      return {
        transform: `translate(${x}px, ${y}px) rotate(${spin * seconds + 18 * Math.sin(flutter)}deg) scaleX(${0.22 + 0.78 * Math.abs(face)})`,
        opacity: 1 - fade * fade * (3 - 2 * fade),
      };
    });
    scrap.animate(poses, { duration: duration * 1000 }).onfinish = () => scrap.remove();
  };

  // Spend distance on small clusters and gaps, even when a pointer event skips over several.
  let distanceToScrap = between(6, 15);
  let clusterRemaining = 1;
  const advanceCut = (value, width) => {
    const from = progress;
    drawCut(value);
    if (value <= from || !width || prefersReducedMotion.matches) return;
    const distance = (value - from) * width;
    while (distanceToScrap <= distance) {
      releaseScrap(from + distanceToScrap / width);
      clusterRemaining--;
      if (clusterRemaining > 0) {
        distanceToScrap += between(3, 10);
      } else {
        distanceToScrap += between(22, 56);
        clusterRemaining = Math.floor(between(1, 4));
      }
    }
    distanceToScrap -= distance;
  };

  const endDrag = () => {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
  };

  const focusOpenChapter = () => {
    if (disclosure.open && document.activeElement === summary) {
      document.getElementById("artist-body").focus({ preventScroll: true });
    }
  };

  const cancelIntro = () => {
    introAnimations.forEach((animation) => animation.cancel());
    introAnimations = [];
  };
  prefersReducedMotion.addEventListener("change", cancelIntro);

  const finishCut = () => {
    const before = !prefersReducedMotion.matches && heading?.getBoundingClientRect();
    const fontSize = before && getComputedStyle(heading).fontSize;
    // Keep the fading scissors and scraps at the cut line as the portrait takes its space.
    summary.style.top = `${summary.offsetTop}px`;
    disclosure.open = true;
    if (!before || !portrait) return;

    const after = heading.getBoundingClientRect();
    const timing = { duration: 620, easing: "cubic-bezier(0.33, 0.4, 0.2, 1)" };
    introAnimations = [
      heading.animate([
        { offset: 0, marginLeft: `${before.left - after.left}px`, marginTop: "0px", fontSize },
      ], timing),
      portrait.animate({ transform: ["scale(0)", "scale(1)"] }, timing),
    ];
  };

  const syncExpandedState = () => {
    endDrag();
    cancelAnimationFrame(frame);
    frame = 0;
    coasting = false;
    drawCut(disclosure.open ? 1 : 0);
    distanceToScrap = between(6, 15);
    clusterRemaining = 1;
    if (!disclosure.open) {
      cancelIntro();
      summary.style.removeProperty("top");
      track.querySelectorAll(".cut-scrap").forEach((scrap) => scrap.remove());
    }
    summary.tabIndex = disclosure.open ? -1 : 0;
    summary.setAttribute("aria-expanded", String(disclosure.open));
    if (disclosure.open) requestAnimationFrame(focusOpenChapter);
    syncSnipping();
  };

  const playRelease = (finish, velocity = 0) => {
    if (frame || disclosure.open) return;
    endDrag();
    const from = progress;
    const width = track.getBoundingClientRect().width;
    const throwPixels = prefersReducedMotion.matches ? 0 : Math.min(24, width * 0.04, Math.max(0, velocity - 0.45) * 30);
    if (!finish && throwPixels < 1) {
      syncSnipping();
      return;
    }
    coasting = !finish;
    const glide = width ? Math.min(1 - from, throwPixels / width) : 0;
    const startTime = performance.now();
    const glideDuration = 125;
    const duration = finish ? 760 * (1 - from) : glideDuration;
    const step = (now) => {
      if (disclosure.open) {
        syncExpandedState();
        return;
      }
      const elapsed = Math.max(0, now - startTime);
      const t = duration && !prefersReducedMotion.matches ? Math.min(1, elapsed / duration) : 1;
      const glideTime = Math.min(1, elapsed / glideDuration);
      const drift = glide * (1 - (1 - glideTime) ** 2);
      const next = finish ? from + (1 - from) * t + drift * (1 - t) : from + drift;
      advanceCut(next, width);
      if (t === 1) {
        frame = 0;
        coasting = false;
        if (finish) finishCut();
        syncSnipping();
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    syncSnipping();
  };

  const closeChapter = () => {
    if (disclosure.contains(document.getElementById(window.location.hash.slice(1)))) {
      window.history.replaceState(window.history.state, "", "#artist");
    }
    disclosure.open = false;
    syncExpandedState();
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ behavior: "instant", block: "center" });
  };

  handle.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    if (disclosure.open || (frame && !coasting)) return;
    if (coasting) {
      cancelAnimationFrame(frame);
      frame = 0;
      coasting = false;
    }
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startProgress: progress,
      width: track.getBoundingClientRect().width,
      samples: [{ x: event.clientX, time: event.timeStamp }],
    };
    handle.setPointerCapture(event.pointerId);
    syncSnipping();
  });

  const moveCut = (event) => {
    if (event.pointerId !== drag?.id || !drag.width) return;
    const dx = event.clientX - drag.startX;
    drag.samples.push({ x: event.clientX, time: event.timeStamp });
    while (drag.samples.length > 1 && event.timeStamp - drag.samples[0].time > 90) drag.samples.shift();
    advanceCut(Math.max(0, Math.min(1, drag.startProgress + dx / drag.width)), drag.width);
  };
  handle.addEventListener("pointermove", moveCut);
  handle.addEventListener("pointerup", (event) => {
    if (event.pointerId !== drag?.id) return;
    moveCut(event);
    const first = drag.samples[0];
    const velocity = (event.clientX - first.x) / Math.max(1, event.timeStamp - first.time);
    endDrag();
    playRelease(progress >= cutThreshold, velocity);
  });
  const cancelDrag = (event) => {
    if (event.pointerId !== drag?.id) return;
    endDrag();
    syncSnipping();
  };
  handle.addEventListener("pointercancel", cancelDrag);
  handle.addEventListener("lostpointercapture", cancelDrag);

  summary.addEventListener("click", (event) => {
    event.preventDefault();
    // Keyboard and assistive activation generate a click with no pointer sequence.
    if (event.detail !== 0) return;
    if (disclosure.open) closeChapter();
    else playRelease(true);
  });
  fold.addEventListener("click", closeChapter);
  handle.addEventListener("transitionend", focusOpenChapter);
  disclosure.addEventListener("toggle", syncExpandedState);
  syncExpandedState();
  openArtistDisclosureForTarget(window.location.hash.slice(1), true);

  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const targetId = link.getAttribute("href").slice(1);
    const target = document.getElementById(targetId);
    if (!target || !disclosure.contains(target) || disclosure.open) return;

    event.preventDefault();
    window.history.pushState(null, "", `#${targetId}`);
    openArtistDisclosureForTarget(targetId, true);
  });

  window.addEventListener("hashchange", () => {
    openArtistDisclosureForTarget(window.location.hash.slice(1), true);
  });
};

const renderParagraphs = (paragraphs) => {
  const body = document.querySelector("#artist-body");
  if (!body) return;

  body.replaceChildren();

  paragraphs.forEach((text) => {
    const paragraph = document.createElement("p");
    paragraph.innerHTML = text;
    body.append(paragraph);
  });
};

const iconPaths = {
  vr: [
    '<path d="M7 10.5h10a3 3 0 0 1 3 3v2.1a2.4 2.4 0 0 1-2.4 2.4h-2.2a2 2 0 0 1-1.6-.8l-.7-.9a1.5 1.5 0 0 0-2.2 0l-.7.9a2 2 0 0 1-1.6.8H6.4A2.4 2.4 0 0 1 4 15.6v-2.1a3 3 0 0 1 3-3Z"/>',
    '<path d="M9 14h.01M15 14h.01M8 10.5l1-3h6l1 3"/>'
  ],
  web: [
    '<path d="m9 9-4 3 4 3"/>',
    '<path d="m15 9 4 3-4 3"/>',
    '<path d="m13 7-2 10"/>'
  ],
  creative: [
    '<path d="M5 19l1.4-4.6L15.8 5a2.1 2.1 0 0 1 3 3L9.4 17.4 5 19Z"/>',
    '<path d="M14 6l3 3"/>',
    '<path d="M18 14.5l.7 1.4 1.3.6-1.3.7-.7 1.3-.7-1.3-1.3-.7 1.3-.6.7-1.4Z"/>'
  ]
};

const createSkillIcon = (type, fallback) => {
  const icon = document.createElement("div");
  icon.className = `skill-icon skill-icon--${type}`;
  icon.setAttribute("aria-hidden", "true");

  if (!iconPaths[type]) {
    icon.textContent = fallback;
    return icon;
  }

  icon.innerHTML = `
    <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
      ${iconPaths[type].join("")}
    </svg>
  `;

  return icon;
};

const isVideoAsset = (path = "") => /\.(mp4|webm|mov)$/i.test(path);

const createSkillInk = (card, [x, y]) => {
  const ink = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  ink.setAttribute("class", "skill-ink");
  ink.setAttribute("aria-hidden", "true");
  ink.innerHTML = `
    <use href="#skill-stroke" style="transform: scale(${x}, ${y})" />
    <use href="#skill-shade" fill="url(#skill-dots)" style="transform: scale(${-x}, ${-y})" />
    <use href="#skill-spark" style="transform: scale(${x}, ${y})" />
  `;
  const [stroke, shade, spark] = ink.children;
  const span = () => `${62 + Math.random() * 22}%`;
  const arrange = () => {
    for (const edge of [stroke, shade]) {
      edge.setAttribute("width", span());
      edge.setAttribute("height", span());
    }
    spark.setAttribute("x", `${10 + Math.random() * 48}%`);
  };
  arrange();
  card.addEventListener("pointerenter", arrange);
  return ink;
};

const addCardInk = (cards) => {
  const corners = [];
  for (const card of cards) {
    if (!corners.length) corners.push([1, 1], [-1, 1], [1, -1], [-1, -1]);
    const [corner] = corners.splice(Math.floor(Math.random() * corners.length), 1);
    card.append(createSkillInk(card, corner));
  }
};

const renderSkills = (skills) => {
  const container = document.querySelector("#skill-cards");
  if (!container) return;

  container.replaceChildren();

  skills.forEach((skill) => {
    const card = document.createElement("article");
    card.className = "skill-card";

    const icon = createSkillIcon(skill.icon, skill.icon);

    const title = document.createElement("h3");
    title.textContent = skill.title;

    const tools = document.createElement("div");
    tools.className = "skill-tools";

    const groups = skill.toolGroups || [{ label: "", tools: skill.tools || [] }];
    groups.forEach((group) => {
      const groupElement = document.createElement("div");
      groupElement.className = "skill-tool-group";

      if (group.label) {
        const groupLabel = document.createElement("span");
        groupLabel.className = "skill-tool-label";
        groupLabel.textContent = group.label;
        groupElement.append(groupLabel);
      }

      const capsuleList = document.createElement("div");
      capsuleList.className = "skill-capsule-list";

      const toolItems = Array.isArray(group.tools) ? group.tools : String(group.tools).split(",").map((item) => item.trim());
      toolItems.forEach((tool) => {
        const capsule = document.createElement("span");
        capsule.className = "skill-capsule";
        capsule.textContent = tool;
        capsuleList.append(capsule);
      });

      groupElement.append(capsuleList);
      tools.append(groupElement);
    });

    card.append(icon, title, tools);
    container.append(card);
  });
  addCardInk(container.children);
};

const renderResumeEntries = (containerId, entries = []) => {
  const container = document.querySelector(`#${containerId}`);
  if (!container) return;

  container.replaceChildren();

  entries.forEach((entry) => {
    const item = document.createElement("article");
    item.className = "resume-entry";

    const mark = document.createElement("div");
    mark.className = "resume-entry-mark";
    mark.setAttribute("aria-hidden", "true");

    if (entry.logo) {
      const logo = document.createElement("img");
      logo.src = entry.logo;
      logo.alt = "";
      logo.loading = "lazy";
      mark.append(logo);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "resume-entry-mark-placeholder";
      placeholder.textContent = entry.mark || "—";
      mark.append(placeholder);
    }

    const copy = document.createElement("div");
    copy.className = "resume-entry-copy";

    const institution = document.createElement("h3");
    institution.className = "resume-entry-institution";

    if (entry.url) {
      const link = document.createElement("a");
      link.href = entry.url;
      link.textContent = entry.institution;

      if (/^https?:\/\//.test(entry.url)) {
        link.target = "_blank";
        link.rel = "noreferrer";
      }

      institution.append(link);
    } else {
      institution.textContent = entry.institution;
    }

    const meta = document.createElement("p");
    meta.className = "resume-entry-meta";

    const detail = document.createElement("span");
    detail.textContent = entry.detail;
    meta.append(detail);

    if (entry.period) {
      const period = document.createElement("span");
      period.className = "resume-entry-period";
      period.textContent = entry.period;
      meta.append(period);
    }

    if (entry.location) {
      const location = document.createElement("span");
      location.className = "resume-entry-location";
      location.textContent = entry.location;
      meta.append(location);
    }

    copy.append(institution, meta);
    item.append(mark, copy);
    container.append(item);
  });
};

const createProjectCard = (project, separator, actionLabels = {}) => {
  const isExternal = Boolean(project.link && /^https?:\/\//.test(project.link));
  const cardKind = isExternal ? "external" : project.link ? "case-study" : "note";
  const actionKey = cardKind === "case-study" ? "caseStudy" : cardKind;
  const defaultActionLabels = {
    caseStudy: "Read case study",
    external: "Visit project site",
    note: "Project note"
  };
  const actionLabel = project.actionLabel || actionLabels[actionKey] || defaultActionLabels[actionKey];
  const actionMark = project.category === "playground" && project.link
    ? "→"
    : cardKind === "external" ? "↗" : cardKind === "case-study" ? "→" : "";
  const card = document.createElement(project.link ? "a" : "article");
  card.className = [
    "project-card",
    `project-card--${cardKind}`,
    project.tier ? `project-card--${project.tier}` : ""
  ].filter(Boolean).join(" ");

  if (project.link) {
    card.href = project.link;

    if (isExternal) {
      card.target = "_blank";
      card.rel = "noreferrer";
    }
  }

  const mediaSource = project.cover || project.poster;
  const mediaAlt = project.alt || project.posterAlt || project.title;
  const media = mediaSource
    ? isVideoAsset(mediaSource)
      ? `<video src="${mediaSource}" aria-label="${mediaAlt}" autoplay muted loop playsinline></video>`
      : `<img src="${mediaSource}" alt="${mediaAlt}" loading="lazy" />`
    : `<span class="thumb-placeholder">${project.mediaLabel || project.title}</span>`;

  const meta = [project.year, project.role].filter(Boolean).join(separator);

  card.innerHTML = `
    <div class="project-thumb">
      ${media}
    </div>
    <div class="project-body">
      ${meta ? `<span class="project-meta">${meta}</span>` : ""}
      <h4>${project.title}</h4>
      ${project.summary ? `<p>${project.summary}</p>` : ""}
      <span class="project-card-action">
        <span>${actionLabel}</span>
        ${actionMark ? `<span class="project-card-action-mark" aria-hidden="true">${actionMark}</span>` : ""}
      </span>
    </div>
  `;

  return card;
};

const renderProjects = (projects, separator, categories, actionLabels) => {
  const container = document.querySelector("#project-groups");
  if (!container) return;

  const normalizeProject = window.ProjectAuthoring?.normalizeProject || ((item) => item);
  const normalizedProjects = projects.map(normalizeProject);

  container.replaceChildren();

  categories.forEach((category) => {
    const categoryProjects = normalizedProjects.filter((project) => project.category === category.id);
    if (!categoryProjects.length) return;

    const group = document.createElement("section");
    const heading = document.createElement("h3");
    const grid = document.createElement("div");
    const categoryLabel = category.label || category.id;

    group.className = `project-group project-group--${category.id}`;
    heading.className = "project-group-title";
    heading.id = `project-group-${category.id}`;
    heading.textContent = categoryLabel;
    grid.className = "project-grid compact";
    group.setAttribute("aria-labelledby", heading.id);

    categoryProjects.forEach((project) => {
      grid.append(createProjectCard(project, separator, actionLabels));
    });

    if (category.ghost) {
      const ghost = document.createElement("p");
      ghost.className = "section-ghost project-group-ghost";
      ghost.setAttribute("aria-hidden", "true");
      ghost.textContent = category.ghost;
      group.append(ghost);
    }

    group.append(heading, grid);
    container.append(group);
  });
  addCardInk(container.querySelectorAll("a.project-card"));
};

const renderContactLinks = (links) => {
  const container = document.querySelector("#contact-links");
  if (!container) return;

  container.replaceChildren();

  links.forEach((item) => {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;

    if (!item.href.startsWith("mailto:")) {
      link.target = "_blank";
      link.rel = "noreferrer";
    }

    container.append(link);
  });
};

const startHeroWheelNavigation = () => {
  const hero = document.querySelector(".hero");
  const artist = document.querySelector("#artist");
  if (!hero || !artist) return;

  let isNavigating = false;
  let unlockTimer;

  const getArtistScrollY = () => {
    const marginTop = parseFloat(window.getComputedStyle(artist).scrollMarginTop) || 0;
    return window.scrollY + artist.getBoundingClientRect().top - marginTop;
  };

  const unlock = () => {
    if (!isNavigating) return;

    isNavigating = false;
    window.clearTimeout(unlockTimer);
    window.removeEventListener("scrollend", unlock);
  };

  const navigateTo = (target) => {
    isNavigating = true;
    const reduceMotion = prefersReducedMotion.matches;

    if (!reduceMotion) {
      window.addEventListener("scrollend", unlock, { once: true });
      unlockTimer = window.setTimeout(unlock, 1500);
    }

    target.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start"
    });

    if (reduceMotion) unlock();
  };

  window.addEventListener(
    "wheel",
    (event) => {
      if (isNavigating) {
        event.preventDefault();
        return;
      }

      if (event.deltaY > 0 && window.scrollY <= 24) {
        event.preventDefault();
        navigateTo(artist);
        return;
      }

      if (event.deltaY < 0 && Math.abs(window.scrollY - getArtistScrollY()) <= 32) {
        event.preventDefault();
        navigateTo(hero);
      }
    },
    { passive: false }
  );
};

const startHeroMedia = () => {
  const hero = document.querySelector(".hero");
  const media = hero?.querySelector("[data-hero-media]");
  const video = hero?.querySelector("[data-hero-video]");
  const status = hero?.querySelector("[data-hero-media-status]");
  if (!hero || !media || !video || !status) return;

  const canvas = media.querySelector(".hero-frost");
  const poster = media.querySelector(".hero-poster");
  const lightInkFrom = Number(video.dataset.lightInkFrom);
  let drawFrost = createHeroFrostRenderer(canvas);
  let fitMode;
  let frameId = null;
  let isInViewport = true;
  let hasError = false;
  let resumeAt = null;

  const pause = () => {
    if (Number.isFinite(video.currentTime)) {
      resumeAt = video.currentTime;
    }

    video.pause();
  };

  const mayAutoplay = () => {
    return !hasError && isInViewport && !document.hidden && !prefersReducedMotion.matches;
  };

  const paintFrost = (mediaTime = video.currentTime) => {
    const useVideo = media.classList.contains("is-video-ready") && !prefersReducedMotion.matches;
    document.body.classList.toggle("hero-light-ink", isInViewport && useVideo && mediaTime >= lightInkFrom);
    if (!drawFrost || !isInViewport || document.hidden) return;
    const source = useVideo ? video : poster;
    const ready = useVideo ? video.readyState >= video.HAVE_CURRENT_DATA : poster.naturalWidth > 0;
    media.classList.toggle("is-frost-ready", ready && drawFrost(source, fitMode));
  };

  // The backing store follows the untransformed CSS box. Keep the grain about
  // one CSS pixel wide and cap the number of shaded pixels on big screens.
  const resizeFrost = () => {
    if (!drawFrost) return;
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const scale = Math.min(1, 1920 / Math.max(clientWidth, clientHeight));
    const width = Math.round(clientWidth * scale);
    const height = Math.round(clientHeight * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    fitMode = getComputedStyle(video).objectFit;
    paintFrost();
  };

  const scheduleFrame = () => {
    if (frameId !== null || video.paused || !mayAutoplay()) return;
    if (video.requestVideoFrameCallback) frameId = video.requestVideoFrameCallback(onFrame);
  };

  const onFrame = (_now, frame) => {
    frameId = null;
    paintFrost(frame.mediaTime);
    scheduleFrame();
  };

  const cancelFrame = () => {
    if (frameId === null) return;
    video.cancelVideoFrameCallback(frameId);
    frameId = null;
  };

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    drawFrost = null;
    media.classList.remove("is-frost-ready");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    drawFrost = createHeroFrostRenderer(canvas);
    resizeFrost();
    scheduleFrame();
  });
  poster.addEventListener("load", () => paintFrost());
  video.addEventListener("pause", cancelFrame);
  if (!video.requestVideoFrameCallback) video.addEventListener("timeupdate", () => paintFrost());
  if (window.ResizeObserver) new ResizeObserver(resizeFrost).observe(canvas);
  else window.addEventListener("resize", resizeFrost);
  resizeFrost();

  const play = async () => {
    if (!mayAutoplay()) return;

    try {
      if (resumeAt !== null && Math.abs(video.currentTime - resumeAt) > 0.05) {
        video.currentTime = resumeAt;
      }

      await video.play();
      resumeAt = null;
    } catch {}
  };

  video.addEventListener("playing", () => {
    media.classList.add("is-video-ready");
    paintFrost();
    scheduleFrame();
  });

  video.addEventListener("error", () => {
    hasError = true;
    media.classList.remove("is-video-ready");
    media.classList.add("is-error");
    status.hidden = false;
    pause();
    paintFrost();
  });

  const handleMotionPreference = () => {
    if (prefersReducedMotion.matches) {
      pause();
      media.classList.remove("is-video-ready");
      paintFrost();
      return;
    }

    play();
  };

  prefersReducedMotion.addEventListener?.("change", handleMotionPreference);

  const viewportObserver = new IntersectionObserver(
    ([entry]) => {
      isInViewport = entry.isIntersecting;
      paintFrost();
      if (isInViewport) {
        play();
      } else {
        pause();
      }
    },
    { threshold: 0.18 }
  );

  viewportObserver.observe(hero);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pause();
    } else {
      paintFrost();
      play();
    }
  });

  play();
};

const startRevealObserver = () => {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.04 }
  );

  document.querySelectorAll(".reveal").forEach((element) => {
    revealObserver.observe(element);
  });
};

const startHeaderScrollBehavior = () => {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let lastScrollY = window.scrollY;

  window.addEventListener("scroll", () => {
    const currentScrollY = window.scrollY;
    header.classList.toggle("is-hidden", currentScrollY > lastScrollY);
    lastScrollY = currentScrollY;
  });
};

const setYear = () => {
  const year = document.querySelector("#year");
  if (year) {
    year.textContent = new Date().getFullYear();
  }
};

const renderSite = (localeContent, locale) => {
  document.documentElement.lang = locale;
  document.title = localeContent.meta.title;

  applyTextBindings(localeContent);
  document.querySelector(".projects-intro").hidden = !localeContent.projectsSection.eyebrow;
  revealHeroTitle();
  renderNav(localeContent.nav);
  renderParagraphs(localeContent.artist.body);
  renderSkills(localeContent.skills.items);
  renderResumeEntries("education-list", localeContent.education.items);
  renderResumeEntries("industry-list", localeContent.industry.items);
  renderProjects(
    localeContent.projects,
    localeContent.projectsSection.metaSeparator,
    localeContent.projectsSection.categories,
    localeContent.projectsSection.cardActions
  );
  renderContactLinks(localeContent.contact.links);
  startArtistDisclosureBehavior();
  startHeroMedia();
  startHeroWheelNavigation();
  window.PortfolioMedia?.startViewportVideoPlayback();
  startRevealObserver();
  startHeadingReveal("main h1:not(#hero-title), main h2, main h3, .artist-heading, .contact-note");
  startHeaderScrollBehavior();
  setYear();
};

const init = async () => {
  const response = await fetch(CONTENT_URL);
  const content = await response.json();
  const locale = getRequestedLocale(content);

  renderSite(content.locales[locale], locale);
};

init();
