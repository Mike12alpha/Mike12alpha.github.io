/*
 * Glass UI kit, the moving part. No packages. Load it in <head> without "defer", so that the saved theme is there before the first drawing.
 * Everything stays usable without it. It adds: moving light, light where a control is pressed, bent edges (Chromium),
 * the sliding drop in glass-tabs, menus and dialogs that grow from the pressed point, a firmer bar after scrolling, saved settings.
 *
 * <button data-glass-set-theme="dark">    light | dark | system
 * <button data-glass-set-strength="clear">    clear | balanced | frosted
 * <html data-glass-auto>    finds bars, cards, buttons, fields, menus and dialogs by itself; data-glass="off" leaves a part out
 */
(() => {
  if (typeof document === "undefined" || window.Glass) return;
  const root = document.documentElement;
  const wants = (query) => window.matchMedia(query).matches;

  /* ---- Saved settings ---- */

  const SETTINGS = { theme: ["light", "dark", "system"], strength: ["clear", "balanced", "frosted"] };
  const attribute = { theme: "data-theme", strength: "data-glass" };
  const current = (name) => root.getAttribute(attribute[name]) || (name === "strength" ? "balanced" : root.classList.contains("dark") ? "dark" : root.getAttribute("data-bs-theme") || "light");
  function apply(name, value) {
    if (!SETTINGS[name].includes(value)) return;
    root.setAttribute(attribute[name], value);
    showChoice();
  }
  function choose(name, value) {
    apply(name, value);
    try {
      localStorage.setItem(`glass-${name}`, value);
    } catch {
      // Private windows can refuse storage. The choice then lasts until the page is closed.
    }
  }
  function showChoice() {
    for (const name of Object.keys(SETTINGS)) for (const button of document.querySelectorAll(`[data-glass-set-${name}]`)) button.setAttribute("aria-pressed", String(button.getAttribute(`data-glass-set-${name}`) === current(name)));
  }
  for (const name of Object.keys(SETTINGS)) {
    try {
      apply(name, localStorage.getItem(`glass-${name}`));
    } catch {
      // As above.
    }
  }

  /* ---- Light and touch ---- */

  const CONTROL = ".glass-button";
  const LIT = `${CONTROL},.glass,.glass-raised,.glass-panel,.glass-menu,.glass-dialog`;
  const within = (target, selector) => (target instanceof Element ? target.closest(selector) : null);
  /** Where the last press was. Empty after a key, because then nothing on the screen was touched. */
  let lastPress = null;

  function lightControl(e) {
    const control = within(e.target, CONTROL);
    if (!control) return;
    const box = control.getBoundingClientRect();
    control.style.setProperty("--glass-px", `${Math.round(e.clientX - box.left)}px`);
    control.style.setProperty("--glass-py", `${Math.round(e.clientY - box.top)}px`);
  }
  const quiet = { passive: true, capture: true };
  document.addEventListener("pointerdown", (e) => ((lastPress = { x: e.clientX, y: e.clientY }), lightControl(e)), quiet);
  document.addEventListener("keydown", () => (lastPress = null), quiet);
  document.addEventListener("click", (e) => {
    for (const name of Object.keys(SETTINGS)) {
      const button = within(e.target, `[data-glass-set-${name}]`);
      if (button) choose(name, button.getAttribute(`data-glass-set-${name}`));
    }
  });

  let lit = null;
  let frame = 0;
  function follow(e) {
    if (e.pointerType !== "mouse" || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      lightControl(e);
      const glass = within(e.target, LIT);
      if (glass !== lit && lit) for (const name of ["--glass-lx", "--glass-ly"]) lit.style.removeProperty(name);
      lit = glass;
      if (!glass) return;
      const box = glass.getBoundingClientRect();
      // From the middle of the glass to the mouse, between -1 and 1. At rest the light stands at the top start corner.
      const start = getComputedStyle(glass).direction === "rtl" ? -1 : 1;
      glass.style.setProperty("--glass-lx", (1 - (2 * (e.clientX - box.left)) / box.width - start).toFixed(2));
      glass.style.setProperty("--glass-ly", ((-2 * (e.clientY - box.top)) / box.height).toFixed(2));
    });
  }
  if (!wants("(prefers-reduced-motion: reduce), (pointer: coarse)")) document.addEventListener("pointermove", follow, { passive: true });

  // Menus and dialogs grow from the pressed point. The event comes before the first visible frame.
  document.addEventListener("animationstart", (e) => {
    if (e.animationName !== "glass-grow" || e.pseudoElement) return;
    const box = e.target;
    if (!lastPress || getComputedStyle(box).getPropertyValue("--radix-popper-transform-origin")) return box.style.removeProperty("--glass-origin");
    box.style.setProperty("--glass-origin", "center");
    const now = box.getBoundingClientRect();
    const left = now.left + now.width / 2 - box.offsetWidth / 2;
    const top = now.top + now.height / 2 - box.offsetHeight / 2;
    box.style.setProperty("--glass-origin", `${Math.round(lastPress.x - left)}px ${Math.round(lastPress.y - top)}px`);
  });

  const scrolled = () => root.toggleAttribute("data-glass-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", scrolled, { passive: true });

  /* ---- The sliding drop ---- */

  const CHOSEN = '[aria-selected="true"],[aria-current]:not([aria-current="false"]),[aria-pressed="true"],[aria-checked="true"],[data-state="active"],.active';
  const marks = new WeakMap();

  /** The drop reaches ahead towards its new place, gets a little thinner on the way, and pulls the rest after it. */
  function stretch(tabs, from, to) {
    if (!tabs.animate || wants("(prefers-reduced-motion: reduce)")) return;
    const span = (start, size) => {
      const first = Math.min(from[start], to[start]);
      const full = Math.max(from[start] + from[size], to[start] + to[size]) - first;
      const length = Math.min(full, to[size] * 1.8);
      return [first + (full - length) / 2, length];
    };
    const [l, w] = span("l", "w");
    const [t, h] = span("t", "h");
    const at = (p, scale = "1 1") => ({ translate: `${p.l}px ${p.t}px`, width: `${p.w}px`, height: `${p.h}px`, scale });
    const isSideways = w - to.w > h - to.h;
    tabs.animate([at(from), { ...at({ l, t, w, h }, isSideways ? "1 0.9" : "0.97 1"), offset: 0.4 }, at(to)], { duration: 380, easing: "cubic-bezier(0.3, 0.9, 0.35, 1)", pseudoElement: "::before" });
  }
  function placeMark(tabs) {
    const chosen = [...tabs.querySelectorAll(":scope > :not(li), :scope > li > *")].find((child) => child.matches(CHOSEN));
    if (!chosen?.offsetHeight) return tabs.removeAttribute("data-glass-mark");
    const to = { l: chosen.offsetLeft, t: chosen.offsetTop, w: chosen.offsetWidth, h: chosen.offsetHeight };
    const from = marks.get(tabs);
    marks.set(tabs, to);
    for (const [name, value] of Object.entries(to)) tabs.style.setProperty(`--glass-${name}`, `${value}px`);
    tabs.setAttribute("data-glass-mark", "");
    // Only a move to another choice stretches it. A changed width does not.
    if (from && (from.l !== to.l || from.t !== to.t) && from.w) stretch(tabs, from, to);
  }

  /* ---- The bent edge ----
   * An SVG filter moves each point behind the glass by the amount a small picture gives: red for sideways, green for up and down, grey for "stay".
   * Only Chromium draws it. Safari and Firefox accept the same style and then show no glass at all, so CSS.supports is no help here.
   */

  const canBend = (navigator.userAgentData?.brands ?? []).some((b) => b.brand === "Chromium") && wants("(pointer: fine) and (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference)");
  const LENS = ".glass,.glass-raised,.glass-menu,.glass-dialog";
  /** The picture is drawn at a third of the size: the bend is smooth, and this keeps large dialogs quick. */
  const DETAIL = 1 / 3;
  const SVG = "http://www.w3.org/2000/svg";
  const bandFor = (width, height) => Math.min(Math.max(Math.min(width, height) * 0.3, 8), 34);
  const pictures = new Map();
  const lenses = new WeakMap();
  let holder = null;
  let count = 0;

  /** How much a point moves, from -1 to 1. It moves inwards, as in a lens that is thick in the middle. */
  function bendAt(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    const fromMiddleX = x - width / 2;
    const fromMiddleY = y - height / 2;
    const cornerX = Math.abs(fromMiddleX) - (width / 2 - r);
    const cornerY = Math.abs(fromMiddleY) - (height / 2 - r);
    const inCorner = cornerX > 0 && cornerY > 0;
    const length = Math.hypot(cornerX, cornerY);
    const depth = r - (inCorner ? length : Math.max(cornerX, cornerY));
    const band = Math.min(bandFor(width, height), width / 2, height / 2);
    if (depth >= band) return [0, 0];
    const steepness = 1 - Math.max(depth, 0) / band;
    const amount = 1 - Math.sqrt(1 - steepness * steepness);
    const outX = inCorner ? cornerX / length : Number(cornerX > cornerY);
    const outY = inCorner ? cornerY / length : Number(cornerX <= cornerY);
    return [-Math.sign(fromMiddleX) * outX * amount, -Math.sign(fromMiddleY) * outY * amount];
  }
  /** Resolves with the picture, or with nothing where the browser or the page's security policy (img-src data:) does not allow it. */
  function picture(width, height, radius) {
    const key = `${width}x${height}x${radius}`;
    if (!pictures.has(key)) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * DETAIL));
      canvas.height = Math.max(1, Math.round(height * DETAIL));
      const context = canvas.getContext("2d");
      if (!context) return Promise.resolve(null);
      const image = context.createImageData(canvas.width, canvas.height);
      for (let y = 0, i = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++, i += 4) {
          const [bendX, bendY] = bendAt((x + 0.5) / DETAIL, (y + 0.5) / DETAIL, width, height, radius);
          image.data.set([127.5 + bendX * 127.5, 127.5 + bendY * 127.5, 128, 255], i);
        }
      }
      context.putImageData(image, 0, 0);
      if (pictures.size >= 40) pictures.delete(pictures.keys().next().value);
      const test = new Image();
      pictures.set(key, new Promise((done) => ((test.onload = () => done(test.src)), (test.onerror = () => done(null)), (test.src = canvas.toDataURL()))));
    }
    return pictures.get(key);
  }
  const part = (name, values) => {
    const node = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(values)) node.setAttribute(key, value);
    return node;
  };
  async function bend(glass) {
    const { offsetWidth: width, offsetHeight: height } = glass;
    if (!width || !height) return;
    const map = await picture(width, height, parseFloat(getComputedStyle(glass).borderTopLeftRadius) || 0);
    // It may have closed or changed its size in the meantime.
    if (!map || !glass.isConnected || glass.offsetWidth !== width || glass.offsetHeight !== height) return;
    if (!holder?.isConnected) {
      holder = part("svg", { "aria-hidden": "true", width: 0, height: 0 });
      holder.style.position = "absolute";
      document.body.append(holder);
    }
    const id = lenses.get(glass)?.id ?? `glass-lens-${++count}`;
    const box = { x: 0, y: 0, width, height };
    const filter = part("filter", { id, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...box });
    filter.append(part("feImage", { href: map, preserveAspectRatio: "none", result: "map", ...box }), part("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: Math.round(bandFor(width, height) * 3.2), xChannelSelector: "R", yChannelSelector: "G" }));
    lenses.get(glass)?.remove();
    holder.append(filter);
    lenses.set(glass, filter);
    // The style may point at the filter only once it is in the page. Without it, Chromium would draw no glass at all.
    glass.style.setProperty("--glass-lens", `url(#${id})`);
  }
  function unbend(glass) {
    glass.style.removeProperty("--glass-lens");
    lenses.get(glass)?.remove();
    lenses.delete(glass);
  }

  /* ---- Keeping up with the page ---- */

  const known = new WeakSet();
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target.matches(".glass-tabs")) placeMark(target);
      if (!canBend || !target.matches(LENS)) continue;
      if (!target.isConnected) {
        unbend(target);
        sizes.unobserve(target);
        known.delete(target);
        continue;
      }
      // Building the filter takes longer than a frame may. While the glass opens, it waits, so the movement stays smooth.
      const opening = target.getAnimations().filter((a) => a.playState === "running" && a.animationName);
      if (opening.length) Promise.allSettled(opening.map((a) => a.finished)).then(() => bend(target));
      else bend(target);
    }
  });
  const choices = new MutationObserver((changes) => new Set(changes.map((c) => within(c.target, ".glass-tabs"))).forEach((tabs) => tabs && placeMark(tabs)));

  function refresh() {
    if (root.hasAttribute("data-glass-auto")) dress();
    for (const glass of document.querySelectorAll(`${LENS},.glass-panel,.glass-tabs`)) {
      if (known.has(glass)) continue;
      known.add(glass);
      if (glass.matches(".glass,.glass-panel") && /auto|scroll/.test(getComputedStyle(glass).overflow)) glass.classList.add("glass-scrolls");
      if (glass.matches(".glass-tabs")) choices.observe(glass, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "aria-selected", "aria-current", "aria-pressed", "aria-checked", "data-state"] });
      if (!glass.matches(".glass-panel")) sizes.observe(glass);
    }
    showChoice();
  }

  /* ---- Automatic mode: a quick first version, not a finished design ---- */

  const FIELD = "input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=color],[type=image],[type=hidden],[type=submit],[type=button],[type=reset]),select,textarea";
  const BUTTON = "button,input[type=submit],input[type=button],input[type=reset],[role=button],a[class*=btn],a[class*=button]";
  const CARD = /(^|[-_])(card|panel|tile|widget|well)$|^box$/i;
  const parse = (colour) => {
    const [r = 0, g = 0, b = 0, a = 1] = (colour.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number);
    return { a, light: (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, colour: Math.max(r, g, b) - Math.min(r, g, b) };
  };
  const seen = new WeakSet();

  function dress() {
    const each = (selector, use) => {
      for (const el of document.querySelectorAll(selector)) {
        if (seen.has(el) || el.closest('[data-glass="off"]')) continue;
        seen.add(el);
        if (!/(^|\s)glass(-|\s|$)/.test(el.className?.baseVal ?? el.className)) use(el, getComputedStyle(el));
      }
    };
    const add = (el, ...names) => el.classList.add(...names);
    if (!document.body.classList.contains("glass-page")) {
      if (!root.matches("[data-theme],[data-bs-theme],.dark") && parse(getComputedStyle(document.body).color).light > 0.6) root.setAttribute("data-theme", "dark");
      add(document.body, "glass-page");
    }
    const isDark = getComputedStyle(root).colorScheme === "dark";

    each("dialog,[role=dialog] .modal-content,[role=dialog]:not(.modal),[role=alertdialog]", (el) => add(el, "glass-raised"));
    each("[role=menu],.dropdown-menu", (el) => add(el, "glass-raised"));
    each("header,[role=banner],nav,.navbar", (el, style) => {
      const isBar = el.offsetWidth > innerWidth * 0.6 && el.offsetHeight < innerHeight * 0.3 && (style.position !== "static" || el.getBoundingClientRect().top + scrollY < 80);
      if (isBar && !el.parentElement.closest(".glass,.glass-panel,main,article") && style.backgroundImage === "none") add(el, "glass");
    });
    each("article,aside,[class*=card],[class*=panel],[class*=tile],[class*=widget],.well,.box", (el, style) => {
      const isCard = [...el.classList].some((name) => CARD.test(name)) || (/ARTICLE|ASIDE/.test(el.tagName) && (parse(style.backgroundColor).a > 0 || parse(style.borderTopColor).a * parseFloat(style.borderTopWidth) > 0));
      if (!isCard || el.offsetWidth < 120 || el.offsetHeight < 48 || style.display.startsWith("table") || style.backgroundImage !== "none") return;
      add(el, el.parentElement.closest(".glass,.glass-panel,.glass-raised") ? "glass-tile" : "glass-panel");
    });
    // Plain full-width backgrounds would hide the picture that the glass needs.
    each("body > *,main,section,main > div,footer", (el, style) => {
      const fill = parse(style.backgroundColor);
      if (fill.a && fill.colour < 32 && style.backgroundImage === "none" && (isDark ? fill.light < 0.25 : fill.light > 0.85)) el.style.background = "none";
    });
    each(BUTTON, (el, style) => {
      const fill = parse(style.backgroundColor);
      const hasEdge = parseFloat(style.borderTopWidth) > 0 && parse(style.borderTopColor).a > 0;
      // Plain text and icon buttons stay plain.
      if ((!fill.a && !hasEdge) || el.closest(".glass-tabs,.glass-menu")) return;
      const { backgroundColor, color } = style;
      if (fill.a > 0.9 && fill.colour > 60) {
        el.style.setProperty("--glass-fill", backgroundColor);
        el.style.setProperty("--glass-ink", color);
        add(el, "glass-primary");
        if (!root.style.getPropertyValue("--glass-primary")) for (const [name, value] of [["", backgroundColor], ["-fg", color]]) root.style.setProperty(`--glass-primary${name}`, value);
      }
      add(el, "glass-button");
    });
    each(FIELD, (el) => add(el, "glass-field"));
    each("input[type=checkbox],input[type=radio]", (el, style) => style.appearance !== "none" && add(el, "glass-check"));
  }

  let isWaiting = false;
  function start() {
    refresh();
    scrolled();
    // Turning the reading direction moves the tabs without changing any size.
    new MutationObserver(() => document.querySelectorAll(".glass-tabs").forEach(placeMark)).observe(root, { attributes: true, attributeFilter: ["dir"] });
    new MutationObserver(() => {
      if (isWaiting) return;
      isWaiting = true;
      requestAnimationFrame(() => ((isWaiting = false), refresh()));
    }).observe(document.body, { subtree: true, childList: true });
  }
  window.Glass = { refresh, theme: (value) => (value ? choose("theme", value) : current("theme")), strength: (value) => (value ? choose("strength", value) : current("strength")) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
