---
name: "Ye Mai Portfolio"
description: "A fresh, bold portfolio for creative technology, immersive media, and technical work."
colors:
  noomo-paper: "#c9d2e7"
  noomo-paper-light: "#dee7f1"
  noomo-paper-menu: "#dbe0ef"
  noomo-ink: "#181520"
  noomo-ink-soft: "#231b35"
  scrap-orange: "#FF7A2B"
  scrap-blue: "#829DAF"
  skill-ink: "#4054B2"
  noomo-muted: "#6d6d76"
  noomo-line: "#18152033"
  noomo-card: "#ffffff29"
  noomo-card-hover: "#ffffff75"
  noomo-overlay: "#1815203d"
typography:
  display:
    fontFamily: "Montserrat Hero, Arial, sans-serif"
    fontSize: "clamp(4rem, 13vw, 10rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0"
  headline:
    fontFamily: "NeueMachina, Montserrat, Arial, sans-serif"
    fontSize: "clamp(1.7rem, 4vw, 3rem)"
    fontWeight: 300
    lineHeight: 1.08
    letterSpacing: "0"
  title:
    fontFamily: "NeueMachina, Montserrat, Arial, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 300
    lineHeight: 1.2
    letterSpacing: "0"
  body:
    fontFamily: "NeueRoman, Work Sans, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "NeueRoman, Work Sans, Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 600
    letterSpacing: "0"
  artist-label:
    fontFamily: "Ye Mai Label, NeueRoman, Work Sans, Arial, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 600
    letterSpacing: "0"
rounded:
  none: "0"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "22px"
  lg: "34px"
  section: "110px"
components:
  contact-link:
    backgroundColor: "{colors.noomo-ink-soft}"
    textColor: "{colors.noomo-paper-light}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "52px"
  contact-link-hover:
    backgroundColor: "{colors.noomo-paper-light}"
    textColor: "{colors.noomo-ink-soft}"
  skill-capsule:
    backgroundColor: "#ffffff2e"
    textColor: "{colors.noomo-ink}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  project-card:
    backgroundColor: "{colors.noomo-card}"
    textColor: "{colors.noomo-ink}"
    rounded: "6px"
---

# Design System: Ye Mai Portfolio

## 1. Overview

**Creative North Star: "Cold Paper Studio"**

The system should feel like a young creative technologist's editorial studio: calm, strange, technical, and media-forward. It uses Noomo-inspired cold paper surfaces, deep ink text, oversized identity type, video-first composition, and motion details to make creative output feel immediate.

The design rejects corporate portfolio polish, generic SaaS structure, and interchangeable template sections. It should make Ye Mai feel commercially valuable and technically credible while keeping a positive, fresh, human presence.

**Key Characteristics:**
- Cold mist-blue surfaces with deep ink hierarchy.
- Thin dark rules, pale translucent panels, and restrained ink-filled actions.
- Large expressive type balanced by restrained body copy.
- Minimal chrome, visible media, and direct contact paths.
- Motion that feels alive while respecting reduced-motion preferences.

## 2. Colors

The whole site uses a Noomo-inspired cold paper palette: mist blue surfaces (#c9d2e7, #dee7f1, #dbe0ef), deep ink text (#181520, #231b35), muted supporting copy (#6d6d76), and thin dark rules. Project media, hero video, and image content provide the emotional color.

### Primary
- **Cold Paper** (#c9d2e7): Body background and main surface.
- **Light Paper** (#dee7f1) colors the soft section gradients and the background behind the hero media.
- **Menu Paper** (#dbe0ef): Header, media wells, and pale UI surfaces.
- **Deep Ink** (#181520): Primary text and strongest action hover.
- **Soft Ink** (#231b35): Labels, metadata, and filled contact actions.
- **Muted Ink** (#6d6d76): Supporting copy.

### Named Rules

**The Ink Discipline Rule.** Use deep ink for hierarchy, action, and active states. Reserve orange and blue-gray for the paper scraps. Use indigo for the hand-drawn accents around the About portrait. Let project media supply other accent colors.

**The Cold Paper Rule.** All sections live in the mist-blue paper palette. Do not reintroduce a dark section unless a specific project page needs a media-led exception.

## 3. Typography

**Display Font:** NeueMachina with Montserrat and Arial fallback  
**Hero Identity Font:** Locally hosted Montserrat (`Montserrat Hero`), weight 700, preloaded on the homepage.

**Body Font:** NeueRoman with Work Sans and Arial fallback  
**Supporting Font:** NeueRoman for metadata and capsules

**Character:** The pairing mirrors the Noomo reference while keeping the static site dependency-light. Neue-style display type gives sections an editorial agency feeling; the body fallback remains readable and practical.

### Hierarchy
- **Display** (700, `clamp(4rem, 13vw, 10rem)`, 1): Hero identity only. Keep lowercase as a brand gesture; retain the existing mobile size and line-height overrides.
- **Headline** (300, `clamp(1.7rem, 4vw, 3rem)`, 1.08): Section statements and artist positioning.
- **Title** (300 to 600, `1.15rem` to `1.45rem`): Skill and project titles.
- **Body** (400, `16px`, 1.6): Artist copy, summaries, and project descriptions. Keep paragraph lines comfortably scannable.
- **Label** (600, `0.78rem`, uppercase allowed): Kicker, section eyebrow, and metadata. Use sparingly, not above every possible block.
- **About label** uses Ye Mai Label, a local subset of 寒蝉端黑体 (Chill Duan Sans Medium), only for 叶麦. The Latin text and parentheses retain the standard label face and the capitalization in the copy.

### Named Rules

**Lowercase With Intent.** Lowercase works for the hero and ambient identity moments. Do not force all interface labels into lowercase when clarity suffers.

## 4. Elevation

The current system is mostly flat and tonal. Depth comes from media layering, opacity, hover translation, overlays, and stacked image proportions rather than box shadows.

Use elevation as movement, not decoration:
- Keep Skills and Projects cards in place as their backgrounds turn to translucent white glass.
- Media overlays may fade in to imply interactivity.
- Layered portrait/process blocks may overlap to show creative process.
- Avoid generic floating cards and heavy drop shadows.

## 5. Components

### Header

The desktop header is fixed and transparent over the hero media. Hover changes link color only; keyboard focus and active scroll state move the sliding indicator.

### Hero

The hero opens with a video and a poster fallback. A clear central ellipse extends 35% of the picture’s shorter side to the left and right and 28% up and down. Pixels scatter progressively toward the edges. The title, navigation, and scroll cue sit above the effect. On full-bleed layouts, they switch to light ink during the reel’s dark closing shot.

The identity title uses a dedicated local Montserrat font face and stays visually hidden, with its layout space reserved, until that face loads. If loading fails, reveal it with a fixed system fallback so there is no later font swap. Keep this readiness behavior free of scale or size animations. Chinese characters use the system's Han glyph fallback.

### Section Ghost Text

Horizontal ghost labels share the left edge of the main column. Content starts 84px below the top of the last ghost line, or 68px on screens up to 640px wide. A 128px ghost line overlaps the content by 44px. Projects follows the same spacing as Education and Industry. The desktop greeting stays vertical beside the introduction.

### Skill Cards

Skill icons, titles and grouped tool capsules sit directly on the cold paper. On hover, Skills and linked project cards share a 46% white fill, 12px backdrop blur, a thin white edge and a soft shadow. Only the surface behind the content blurs. Keep text, icons and media sharp.

### Artist Disclosure

The italic “Drag to discover more” hint sits 8px below the dashed line, just to the right of the scissors. Fade it out over the first 2% of the cut and restore it when the scissors return to the start.

When the cut finishes, the full portrait scales up at its natural 3:4 aspect ratio. The heading shifts right over the same 620ms. Keep the right edge fixed and let the browser wrap whole words as the column narrows. The text stays fully opaque throughout. Direct links and reduced motion show the final layout immediately.

On portrait hover, an indigo stroke and a halftone shadow mark opposite corners. Vary the corners, stroke lengths and lightning position on each pointer entry. Keep the lightning along the bottom edge, clear of the name above. Only the ink jitters, in three steps over 420ms. Keep it still when visitors prefer reduced motion.

The artist introduction is a single expandable chapter. Small horizontal ink scissors sit at the start of a dashed line between the artist heading and Projects. At rest the blades snip twice, then hold open. Hover accelerates this loop slightly. While dragging, the blades snip evenly and the handle follows the pointer in either direction. Evaluate the 40% threshold on release. Below it, a quick forward release coasts briefly and can be caught again. A slow release holds its position. Forward travel releases irregular clusters of one to three scraps with gaps of bare line. Scraps kick away from the blades, lose speed, flutter downward, and fade late in their flight. Successive scraps cycle through deep ink, orange, and blue-gray. Each scrap keeps its color as it turns. At or above the threshold, finish the remaining distance with the same steady snip, fade the scissors at the right edge, and reveal the biography, Skills, Education, and Industry. A lowercase fold text button sits below Industry at the right edge. Activating it closes the chapter, resets the scissors, and returns focus to the cut line. Preserve native details/summary keyboard activation, reduced-motion support, and direct navigation to sections inside the chapter.

### Resume Rows

Experience defaults to Map. Mark the active view with dark ink and an orange icon detail. Fold and both view buttons share the navigation underline on hover and keyboard focus. Keep the dotted coastline borderless with faded edges. Horizontal drags rotate the sphere in longitude, keeping the grabbed point under the pointer at a fixed latitude. Only quick releases coast briefly. Scroll to zoom at the pointer. Fit map restores the overview along the shortest rotation. Selecting a city or year gently zooms in on the matching place, with a bold label and an orange dot. A new gesture interrupts the move. Reduced motion skips the glide and goes directly to the chosen view.

Space stops by elapsed years. Selecting a year fills its dot and shows that period. Selecting a city shows all its entries. Omit the repeated location from Map details. List retains the original Education and Industry sections with institution marks and locations. Switching back preserves the map view.

### Tool Capsules

Capsules are pill-shaped, compact, and technical. They should help recruiters and collaborators scan credible tools quickly. Keep wrapping clean on mobile.

### Project Cards

Project cards have 6px corners, deep ink typography and concise uppercase metadata. Homepage work is grouped into XR Projects and Playground. On hover, apply the same white glass as Skills and let the cover zoom slightly within its rounded frame. Keyboard focus shows the same surface with a separate focus outline. Project notes without links stay still.

### Project Detail Facts

Project detail pages may use a lightweight facts column under the masthead title for Client, Deliverables, Involvement, Results, or similar case-study metadata. Keep it typographic and rule-based, not card-like. Labels use title case and muted color; values stay regular weight. Multi-item values render as quiet line lists, not comma piles.

### Embedded Project Videos

YouTube media uses the official iframe player within the existing media slots. Keep it borderless, full width, normally 16:9, and at least 200px tall so controls remain usable on narrow screens. Preserve the native playback and fullscreen controls; start playback on user action. The homepage uses a thumbnail for a YouTube cover, while detail pages show the player. Embedded videos must not be placed inside the image zoom button.

The Pagoda trailer after Overview and walkthrough after Gallery share the same official YouTube player, centered 1000px maximum width, and unpadded, centered caption. Both shrink to fit narrower screens. Keep YouTube's own preview overlay and controls.

### Project Documents

Document lists follow a publication-style vertical layout: a section title matching Gallery's font, size, weight, and uppercase treatment, then indented entries with a document type, title, optional author line, and PDF icon. Document types share the project facts' label typography (13px, weight 500, uppercase); document titles share the facts' value typography (15px, weight 400). Both use the body font and 1.4 line height. Document titles and their reveal spans fill the document column, without the story paragraphs' 70ch limit. Keep the paper surface open, with no cards or borders. Empty PDF destinations show a non-interactive icon and “PDF to be added”; only supplied file paths or URLs become links. On Pagoda, the walkthrough and two document entries replace all former content after Gallery. The HCI study links to the Goldsmiths thesis, and the exhibition proposal links to the SJTU thesis.

### Project Story Text

On the Pagoda page, the story shell and its section list share the Overview's 1280px maximum width so their labels align on the same left edge. Labeled story blocks also share Overview's 22% / 78% column proportions and responsive column gap on desktop. Paragraphs keep their own reading measure inside this shared width.

Labeled story blocks place the small label at left and content at right on desktop, then stack on narrow screens. Blocks containing only paragraphs, with no label or heading, use one centered reading column with a 70ch maximum measure and left-aligned text. Keep the empty label column out of these paragraph blocks.

A labeled block can include a small reference image below its left-hand label. Keep its original proportions, with no frame or crop, and let the related paragraphs run together in the right column. Supporting steps and media span both columns below.

Story image galleries sit directly below the related paragraphs and span the story width. The Gallery heading uses the same body font, 0.78rem size, 600 weight, and uppercase treatment as the story kicker. Use four columns on desktop, two on tablet, and one on mobile by default. Center each complete image inside a 4:3 slot; keep the surrounding surface transparent and omit frames and visible captions. Reuse the image enlargement control and keyboard focus style.

The Pagoda gallery uses four separate groups: three storyboards across the first desktop row, followed by five interior images, five event photographs, and seven exhibition proposal renders and route diagrams in three left-aligned flex rows. Flex images fill the 240px row height and keep their original proportions. The right chevron moves by the width of the rightmost visible image; the left chevron uses the leftmost visible image, including partially visible images. Movement uses time-based lerp deceleration, with an immediate change for reduced motion. There is no visible scrollbar; disable the corresponding button at either end. Place arrows in the outer gutter on wide screens and over the row edges when space is tight. Keep the 16px horizontal gap and preserve the author's original GIF files. Grid groups wrap on smaller screens.

On desktop the first row's image slots are 240px tall, with storyboard images aligned to the top. The flex row also displays images at 240px high.

Expanded media uses an image-sized, transparent dialog with no border or padding. Keep the image at its natural size, shrinking only to fit the viewport. Place the close button above the image so it does not cover the content. GIFs retain their original animation and are not forcibly enlarged.

### Contact Links

Contact links are stationary pills with light paper labels on soft ink. Keep labels short and explicit, such as Email, GitHub, LinkedIn or Itch.io. On hover or keyboard focus, a stepped pixel mask sweeps left to right over 520ms, swapping the text and fill colors together. Reverse the sweep over 360ms on exit. Keep the pale base and rounded edge fixed throughout the sweep. Only keyboard focus adds an outline. Touch and reduced motion use the same color swap immediately.

## 6. Do's and Don'ts

**Do:**
- Lead with actual media and project proof wherever possible.
- Keep technical capability visible through tools, process, and project framing.
- Use motion to support a fresh, positive, alive feeling.
- Maintain strong contrast and responsive text sizing on every viewport.
- Make the site feel personal, confident, and commercially useful.

**Don't:**
- Do not make it feel like a corporate homepage or SaaS template.
- Do not overuse identical card grids, decorative glass, gradient text, or stock-tech aesthetics.
- Do not bury the person behind generic visual polish.
- Do not add unrelated accent colors that fight the cold paper palette.
- Do not let Chinese placeholder content or long bilingual strings break layout when localized content is completed.
