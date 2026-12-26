/*! Flow UI 1.0 · no dependencies, no inline styles in the markup, works with a strict security policy.
 *  Load it in the <head> without "defer", so that it can join two pages. See references/web.md
 */
(() => {
  "use strict";
  if (globalThis.Flow) return;

  /** Change them once for another language:  Object.assign(Flow.words, { undo: "Annuler" }) */
  const words = {
    undo: "Undo",
    undone: "Taken back.",
    dismiss: "Dismiss",
    failed: "That did not work. Nothing was changed.",
    leaveTitle: "Close without saving?",
    leaveText: "What you filled in will be lost.",
    leave: "Close without saving",
    keep: "Keep writing",
  };
  const PROGRESS_AFTER = 150;
  const CHECK_FOR = 900;
  const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
  const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  const SVG = "http://www.w3.org/2000/svg";
  /** draw(["g", { opacity: 0.5 }, ["circle", { r: 4 }]]) */
  function draw([tag, values = {}, ...inside]) {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(values)) el.setAttribute(k, v);
    el.append(...inside.map(draw));
    return el;
  }
  function make(tag, values = {}, ...inside) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(values)) el.setAttribute(k, v);
    el.append(...inside);
    return el;
  }

  /* ---------- Pictures for empty places ---------- */

  const A = "var(--flow-accent)";
  const ON = "var(--flow-accent-fg)";
  const OK = "var(--flow-success)";
  const INK = "currentColor";
  const line = (x, y, w, o = 0.26) => ["rect", { x, y, width: w, height: 3.5, rx: 1.75, fill: INK, opacity: o }];
  const box = (x, y, width, height, rx, fill = INK, opacity = 0.18) => ["rect", { x, y, width, height, rx, fill, opacity }];
  const dot = (cx, cy, r, fill = INK, opacity = 1) => ["circle", { cx, cy, r, fill, opacity }];
  const path = (d, more) => ["path", { d, ...more }];
  const stroke = (color, width, opacity = 1) => ({ fill: "none", stroke: color, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", opacity });
  const tick = (x, y) => path(`m${x - 3.5} ${y}l2.6 2.6 4.8-5.2`, stroke(ON, 1.8));
  const person = (x, y, k, fill, opacity) => ["g", { fill, opacity }, ["circle", { cx: x, cy: y, r: 6 * k }], ["path", { d: `M${x - 11 * k} ${y + 21 * k}c${0.5 * k} ${-7.5 * k} ${5 * k} ${-11 * k} ${11 * k} ${-11 * k}s${10.5 * k} ${3.5 * k} ${11 * k} ${11 * k}z` }]];

  /** What lies on the front sheet, 88 × 64. One small thing has the colour of the product. */
  const pictures = {
    list: () => [16, 32, 48].flatMap((y, i) => [i ? ["circle", { cx: 17, cy: y, r: 5.5, ...stroke(INK, 1.4, 0.5) }] : dot(17, y, 5.5, A), line(29, y - 1.75, [44, 32, 38][i], i ? 0.26 : 0.5)]).concat([tick(17, 16)]),
    calendar: () => [line(12, 11, 30, 0.5), ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((c) => (r === 1 && c === 3 ? box(12 + c * 13.4, 22 + r * 12, 10, 8.5, 3, A, 1) : box(12 + c * 13.4, 22 + r * 12, 10, 8.5, 3))))],
    chat: () => [box(11, 12, 44, 17, 8.5), line(19, 18.75, 26, 0.5), box(35, 35, 42, 17, 8.5, A, 1), box(43, 41.75, 24, 3.5, 1.75, ON, 0.85)],
    document: () => [line(14, 13, 34, 0.5), line(14, 22, 58), line(14, 31, 52), line(14, 40, 60), box(14, 50, 22, 5, 2.5, A, 1)],
    video: () => [box(12, 13, 42, 38, 10), person(33, 27, 0.95, INK, 0.45), path("M59 28.5 73 20.5c1.5-.8 3 .2 3 1.800v19.400c0 1.6-1.5 2.6-3 1.800l-14-8z", { fill: A })],
    book: () => [path("M44 20c-7-5-17-6-28-5v32c11-1 21 0 28 5 7-5 17-6 28-5V15c-11-1-21 0-28 5Z", { fill: INK, opacity: 0.15 }), path("M44 20c-7-5-17-6-28-5v32c11-1 21 0 28 5 7-5 17-6 28-5V15c-11-1-21 0-28 5Zv32", stroke(INK, 1.3, 0.45)), path("M58 12.500h9v17l-4.5-4-4.5 4z", { fill: A })],
    people: () => [person(24, 26, 1, INK, 0.3), person(64, 26, 1, INK, 0.3), person(44, 22, 1.28, A, 1)],
    award: () => [line(14, 14, 40, 0.5), line(14, 23, 54), line(14, 32, 30), path("m59 45-3 14 8-4 8 4-3-14z", { fill: INK, opacity: 0.4 }), dot(64, 40, 10, A), tick(63.5, 40)],
    chart: () => [[14, 18], [29, 28], [44, 22], [59, 38]].map(([x, h], i) => box(x, 52 - h, 10, h, 3.5, i === 3 ? A : INK, i === 3 ? 1 : 0.28)),
    basket: () => [path("M13 14h8l8 28h34l7-20H24", stroke(INK, 3, 0.4)), dot(34, 51, 4, INK, 0.45), dot(58, 51, 4, INK, 0.45), box(37, 27, 22, 5, 2.5, A, 1)],
    image: () => [box(12, 11, 64, 42, 8, INK, 0.13), dot(27, 24, 5, A), path("M14 49 33 33l10 8 14-15 17 17v2a8 8 0 0 1-8 8H20a8 8 0 0 1-6-4z", { fill: INK, opacity: 0.34 })],
    inbox: () => [path("M13 36 22 14h44l9 22v12a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5z", { fill: INK, opacity: 0.14 }), path("M13 36h17c1 6 6 9 14 9s13-3 14-9h17M13 36 22 14h44l9 22v12a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5z", stroke(INK, 1.5, 0.45)), box(33, 24, 22, 4.5, 2.25, A, 1)],
    done: () => [dot(44, 32, 19, OK, 0.16), path("m35 32.5 6.5 6.5 12-13.5", stroke(OK, 3.5))],
    search: () => [line(12, 14, 26, 0.5), line(12, 30, 20), line(12, 46, 24), ["circle", { cx: 58, cy: 29, r: 12, ...stroke(A, 3) }], path("m67 38 8.5 8.5", stroke(A, 4))],
  };

  /** Fills <svg data-flow-picture="calendar"></svg>. */
  function picture(name, svg = document.createElementNS(SVG, "svg")) {
    const inside = pictures[name] ?? pictures.document;
    svg.setAttribute("viewBox", "0 0 136 104");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("data-flow-picture", name);
    svg.replaceChildren(
      draw(["ellipse", { cx: 68, cy: 97, rx: 42, ry: 4, fill: INK, opacity: 0.09 }]),
      draw(["g", { class: "flow-back" }, ["rect", { x: 30, y: 10, width: 84, height: 62, rx: 15, transform: "rotate(8 72 41)", fill: "var(--flow-soft)", stroke: "var(--flow-line)" }]]),
      draw(["g", { class: "flow-front" }, ["g", { transform: "translate(20 24)" }, ["rect", { width: 88, height: 64, rx: 16, fill: "var(--flow-raised)", stroke: "var(--flow-line)" }], ...inside()]]),
    );
    svg.setAttribute("data-flow-drawn", name);
    return svg;
  }

  /* ---------- Messages, with Undo ---------- */

  const STAYS = 6000;
  const STAYS_WITH_UNDO = 9000;
  let host;
  const keys = new WeakMap();
  /** Messages stood in a dialog that has closed or left the page. They go on in the page, without coming in again. */
  function rescue(place = document.body) {
    if (!host?.childElementCount) return;
    host.dataset.moved = "";
    place.append(host);
  }
  /**
   * say("Archived", { undo: () => restore() })   say("No connection", { kind: "error" })
   * say("Order 12 sent", { next: { label: "Next order", press: open } })
   * A message with the same `key` takes the place of the one before.
   */
  function say(text, { undo, next, key, kind = "info", stays = undo || next ? STAYS_WITH_UNDO : STAYS } = {}) {
    host ??= make("div", { class: "flow-messages", role: "status", "aria-live": "polite" });
    // A modal dialog makes everything outside it unreachable, so the message goes inside.
    const place = [...document.querySelectorAll("dialog[open]")].filter((d) => d.matches(":modal")).at(-1) ?? document.body;
    if (host.parentElement !== place) place.append(host);
    for (const old of [...host.children].filter((m) => m.dataset.text === text || (key !== undefined && keys.get(m) === key))) old.remove();
    while (host.children.length > 2) host.firstElementChild.remove();

    const message = make("div", { class: "flow-message", "data-kind": kind }, make("span", {}, text));
    message.dataset.text = text;
    if (key !== undefined) keys.set(message, key);
    delete host.dataset.moved;
    let timer;
    let cameFrom = null;
    const leave = () => {
      clearTimeout(timer);
      // The keyboard goes back to where it was.
      if (message.contains(document.activeElement) && cameFrom?.isConnected) cameFrom.focus({ preventScroll: true });
      message.dataset.leaving = "";
      setTimeout(() => message.remove(), 160);
    };
    const start = () => (timer = setTimeout(leave, stays));
    const button = (label, press) => {
      const b = make("button", { type: "button" }, label);
      b.addEventListener("click", press);
      return b;
    };
    if (undo) message.append(button(words.undo, () => (leave(), undo())));
    if (next) message.append(button(next.label, () => (leave(), next.press())));
    message.append(button(words.dismiss, leave));
    message.addEventListener("focusin", (e) => {
      if (e.relatedTarget && !message.contains(e.relatedTarget)) cameFrom = e.relatedTarget;
    });
    // It stays while somebody points at it or stands in it with the keyboard.
    for (const e of ["pointerenter", "focusin"]) message.addEventListener(e, () => clearTimeout(timer));
    for (const e of ["pointerleave", "focusout"]) message.addEventListener(e, () => (clearTimeout(timer), start()));
    host.append(message);
    start();
    return leave;
  }

  /* ---------- Buttons that answer ---------- */

  const WHEEL = ["svg", { viewBox: "0 0 24 24" }, ["path", { d: "M12 3a9 9 0 1 0 9 9" }]];
  const CHECK = ["svg", { viewBox: "0 0 24 24" }, ["path", { d: "m5 12.5 4.5 4.500L19 7.5" }]];
  function mark(button, state) {
    button.querySelector(":scope > .flow-mark")?.remove();
    if (!state) return button.removeAttribute("data-flow-state");
    button.dataset.flowState = state;
    button.append(make("span", { class: "flow-mark", "aria-hidden": "true" }, draw(state === "busy" ? WHEEL : CHECK)));
  }
  function busy(button) {
    button.setAttribute("aria-busy", "true");
    button.setAttribute("aria-disabled", "true");
    button.dataset.flowBusy = "";
    const timer = setTimeout(() => mark(button, "busy"), PROGRESS_AFTER);
    return (isDone) => {
      clearTimeout(timer);
      for (const a of ["aria-busy", "aria-disabled", "data-flow-busy"]) button.removeAttribute(a);
      mark(button, isDone ? "done" : null);
      if (isDone) setTimeout(() => button.dataset.flowState === "done" && mark(button, null), CHECK_FOR);
    };
  }

  /**
   * One press, one piece of work. Shows progress after a moment, then a check mark. Further presses wait.
   *   await Flow.act(button, () => fetch(…).then(mustBeOk), { said: "Saved" })
   * Returns { ok, value } or { ok: false, error }. The server must refuse with an error, not with a silent answer.
   */
  async function act(button, work, { said, failed, undo, next } = {}) {
    if (button && "flowBusy" in button.dataset) return { ok: false, error: new Error("busy") };
    const end = button ? busy(button) : () => {};
    try {
      const value = await work();
      end(true);
      if (said) say(said, { next, undo: undo && (() => takeBack(undo)) });
      return { ok: true, value };
    } catch (error) {
      end(false);
      say((typeof failed === "function" ? failed(error) : failed) ?? words.failed, { kind: "error" });
      return { ok: false, error };
    }
  }
  async function takeBack(undo, after, key) {
    try {
      await undo();
      after?.();
      say(words.undone, { key });
    } catch {
      say(words.failed, { kind: "error", key });
    }
  }

  const lines = new Map();
  /**
   * A small step that shows at once. Only for steps the same person can reverse and that tell nobody else.
   *   Flow.instant({ key: task.id, show: () => tick(true), hide: () => tick(false), send: () => save(true), undo: () => save(false), said: "Ticked" })
   * Steps with the same key reach the server one after the other.
   */
  async function instant({ key = {}, show, hide, send, undo, said, failed }) {
    show();
    const turn = (lines.get(key) ?? Promise.resolve()).then(send);
    const quiet = turn.catch(() => {});
    lines.set(key, quiet);
    quiet.then(() => lines.get(key) === quiet && lines.delete(key));
    try {
      const value = await turn;
      if (said) say(said, { key, undo: undo && (() => takeBack(undo, hide, key)) });
      return { ok: true, value };
    } catch (error) {
      hide();
      say((typeof failed === "function" ? failed(error) : failed) ?? words.failed, { kind: "error" });
      return { ok: false, error };
    }
  }

  /* ---------- Lists that fold ---------- */

  let typedAt = 0;
  const folded = new WeakSet();
  /** Entries that come, go or move fold and slide, also with the attribute `hidden`. In the markup: <ul data-flow-fold> */
  function fold(list) {
    if (!list || folded.has(list)) return;
    folded.add(list);
    list.setAttribute("data-flow-fold", "");
    let places = new Map();
    let height = 0;
    const own = () => [...list.children].filter((c) => !("flowGhost" in c.dataset) && !c.hidden);
    const measure = () => {
      const from = list.getBoundingClientRect();
      height = from.height;
      places = new Map(own().map((c) => {
        const r = c.getBoundingClientRect();
        return [c, { x: r.left - from.left, y: r.top - from.top, w: r.width, h: r.height }];
      }));
    };
    const isMoving = () => list.getAnimations({ subtree: false }).length > 0 || own().some((c) => c.getAnimations().some((a) => a.id === "flow"));
    const move = (el, frames, more) => {
      const a = el.animate(frames, { duration: parseFloat(getComputedStyle(list).getPropertyValue("--flow-fold")) || 240, easing: EASE, ...more });
      a.id = "flow";
      return a;
    };
    measure();
    new ResizeObserver(() => isMoving() || measure()).observe(list);
    new MutationObserver((changes) => {
      const isOwn = (n) => n.nodeType === 1 && !("flowGhost" in n.dataset);
      if (!changes.some((c) => (c.type === "attributes" ? c.target.parentElement === list : c.target === list && [...c.addedNodes, ...c.removedNodes].some(isOwn)))) return;
      const [old, oldHeight] = [places, height];
      measure();
      // Results of a search change with every letter. Movement would only disturb there.
      if (isStill() || performance.now() - typedAt < 400 || document.hidden || !oldHeight) return;
      for (const [el, now] of places) {
        const before = old.get(el);
        if (!before) move(el, [{ opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1 }], { fill: "backwards" });
        else if (Math.abs(before.x - now.x) + Math.abs(before.y - now.y) > 1) move(el, [{ translate: `${before.x - now.x}px ${before.y - now.y}px` }, { translate: "0 0" }]);
      }
      const gone = [...old].filter(([el]) => !places.has(el) && (!el.isConnected || el.hidden));
      // A list that is exchanged as a whole does not fold entry by entry.
      if (gone.length <= 6)
        for (const [el, p] of gone) {
          const ghost = el.cloneNode(true);
          for (const n of [ghost, ...ghost.querySelectorAll("[id],[name],[autofocus]")]) for (const a of ["id", "name", "autofocus"]) n.removeAttribute(a);
          Object.assign(ghost.dataset, { flowGhost: "" });
          ghost.hidden = false;
          ghost.inert = true;
          ghost.setAttribute("aria-hidden", "true");
          Object.assign(ghost.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.w}px`, height: `${p.h}px` });
          list.append(ghost);
          move(ghost, [{ opacity: 1 }, { opacity: 0, scale: 0.97 }], { duration: 180, fill: "forwards" }).finished.catch(() => {}).then(() => ghost.remove());
        }
      if (Math.abs(oldHeight - height) > 1) move(list, [{ height: `${oldHeight}px` }, { height: `${height}px` }]);
    }).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---------- From one page to the next ---------- */

  const TITLE = "flow-title";
  const samePath = (a, b) => a && b && new URL(a, location.href).pathname === new URL(b, location.href).pathname;
  const linkTo = (url) => [...document.querySelectorAll("a[data-flow-title][href]")].find((a) => samePath(a.href, url));
  const name = (el, transition) => {
    if (!el || isStill()) return;
    el.style.setProperty("view-transition-name", TITLE);
    transition.finished.catch(() => {}).then(() => el.style.removeProperty("view-transition-name"));
  };
  /** A change that the browser leaves out, for example in a tab nobody sees, is not a fault. */
  const quiet = (t) => ["ready", "finished", "updateCallbackDone"].forEach((p) => t[p]?.catch(() => {}));
  let pressed = null;

  // Ordinary websites: the browser tells us before it leaves and when it arrives.
  addEventListener("pageswap", (e) => {
    if (e.viewTransition) quiet(e.viewTransition);
    if (!e.viewTransition || !e.activation?.entry) return;
    const to = e.activation.entry.url;
    const link = pressed?.isConnected && samePath(pressed.href, to) ? pressed : null;
    name(link ?? (samePath(document.referrer || null, to) || e.activation.navigationType === "traverse" ? document.querySelector("h1") : null), e.viewTransition);
  });
  addEventListener("pagereveal", (e) => {
    const from = globalThis.navigation?.activation?.from?.url;
    if (e.viewTransition) quiet(e.viewTransition);
    if (!e.viewTransition || !from) return;
    name(linkTo(from) ?? document.querySelector("h1"), e.viewTransition);
  });

  /**
   * Apps that change the page themselves:  Flow.change(() => router.push(url), { arrived, link })
   * `update` changes the page. `arrived` is a promise that ends when the new page stands; the old one stays until then, at most 350 ms.
   * Within a page:  Flow.change(() => panel.hidden = false)
   */
  function change(update, { arrived, link } = {}) {
    if (!document.startViewTransition) return void update();
    const from = location.href;
    const isTitle = link?.hasAttribute("data-flow-title");
    const isBack = link?.hasAttribute("data-flow-back");
    const old = isTitle ? link : isBack ? document.querySelector("h1") : null;
    if (old && !isStill()) old.style.setProperty("view-transition-name", TITLE);
    const transition = document.startViewTransition(async () => {
      await update();
      if (arrived) await Promise.race([arrived, wait(350)]);
      old?.style.removeProperty("view-transition-name");
      if (old && location.href !== from) name(isTitle ? document.querySelector("h1") : linkTo(from), transition);
    });
    quiet(transition);
    return transition;
  }

  /** Counts from the number that stands there to the new one. */
  function count(el, to, format = (n) => String(Math.round(n))) {
    const from = Number(el.dataset.flowValue ?? 0);
    el.dataset.flowValue = to;
    if (isStill() || document.hidden || from === to) return void (el.textContent = format(to));
    const start = performance.now();
    const step = (now) => {
      if (Number(el.dataset.flowValue) !== to) return;
      const t = Math.min(1, Math.max(0, now - start) / 400);
      el.textContent = format(t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Dialogs that keep what was typed ---------- */

  // What a person changed, not what a script filled in. `defaultValue` cannot tell: React moves it along with every letter.
  const begun = new WeakMap();
  const typed = new WeakSet();
  const fields = (box) => [...box.querySelectorAll("input,textarea,select")];
  const stand = (f) => (f.type === "checkbox" || f.type === "radio" ? String(f.checked) : f.value);
  const isTouched = (box) => fields(box).some((f) => typed.has(f) && (f.type === "radio" || stand(f) !== begun.get(f)));
  addEventListener("focusin", (e) => e.target.matches?.("input,textarea,select") && !typed.has(e.target) && begun.set(e.target, stand(e.target)), true);
  addEventListener(
    "input",
    ({ target: f }) => {
      if (!f.matches?.("input,textarea,select")) return;
      // Safari does not focus a box that is ticked with the mouse.
      if (f.type === "checkbox" && !typed.has(f)) begun.set(f, String(!f.checked));
      typed.add(f);
    },
    true,
  );
  // A modal dialog that opens over a message takes it along, or nobody could press Undo.
  addEventListener("toggle", ({ target: d }) => d instanceof HTMLDialogElement && d.matches(":modal") && !d.contains(host ?? null) && rescue(d), true);
  addEventListener("reset", (e) => fields(e.target).forEach((f) => typed.delete(f)), true);
  // "close" does not bubble, but it can be caught on the way down.
  addEventListener(
    "close",
    ({ target: d }) => {
      if (!(d instanceof HTMLDialogElement)) return;
      fields(d).forEach((f) => typed.delete(f));
      d.querySelector(".flow-ask")?.remove();
      if (host && d.contains(host)) rescue();
    },
    true,
  );
  /** Asks once. Use it for Escape, the cross and a press outside. "Cancel" closes at once. */
  function askToLeave(box, leave) {
    if (!isTouched(box) || box.querySelector(".flow-ask")) return leave();
    const [stay, go] = [make("button", { type: "button" }, words.keep), make("button", { type: "button" }, words.leave)];
    const ask = make("div", { class: "flow-ask", role: "alertdialog", "aria-label": words.leaveTitle }, make("p", {}, words.leaveTitle), make("p", {}, words.leaveText), make("div", {}, go, stay));
    const before = document.activeElement;
    stay.addEventListener("click", () => (ask.remove(), before?.focus?.()));
    go.addEventListener("click", () => (ask.remove(), leave()));
    box.append(ask);
    ask.scrollIntoView({ block: "nearest", behavior: isStill() ? "auto" : "smooth" });
    stay.focus({ preventScroll: true });
  }

  /* ---------- What works from the markup alone ---------- */

  addEventListener("input", () => (typedAt = performance.now()), true);
  addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? e.target : null;
      pressed = el?.closest("a[href]") ?? null;
      // A button that works does not start its work twice.
      if (el?.closest("[data-flow-busy]")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  // <dialog data-flow-guard>
  document.addEventListener(
    "cancel",
    (e) => {
      const d = e.target;
      if (!(d instanceof HTMLDialogElement) || !("flowGuard" in d.dataset) || !isTouched(d) || d.querySelector(".flow-ask")) return;
      e.preventDefault();
      askToLeave(d, () => d.close());
    },
    true,
  );
  // <form data-flow-form>: an ordinary form that loads the next page. Sent once, with progress on its button.
  const ends = new Set();
  addEventListener("submit", (e) => {
    const form = e.target;
    if (!("flowForm" in form.dataset)) return;
    if ("flowSent" in form.dataset) return e.preventDefault();
    if (e.defaultPrevented) return;
    const button = e.submitter ?? form.querySelector("button:not([type=button])");
    form.dataset.flowSent = "";
    const end = button ? busy(button) : () => {};
    const reset = () => {
      delete form.dataset.flowSent;
      end(false);
      ends.delete(reset);
    };
    ends.add(reset);
    // The answer may be a download, which never leaves the page.
    setTimeout(reset, 10_000);
  });
  addEventListener("pageshow", (e) => e.persisted && ends.forEach((reset) => reset()));

  function start(root = document) {
    for (const s of root.querySelectorAll("svg[data-flow-picture]")) if (s.dataset.flowDrawn !== s.dataset.flowPicture) picture(s.dataset.flowPicture, s);
    for (const l of root.querySelectorAll("[data-flow-fold]")) fold(l);
  }
  const begin = () => {
    start();
    new MutationObserver((changes) => {
      if (host && !host.isConnected) rescue();
      if (changes.some((c) => c.type === "attributes" || c.addedNodes.length)) start();
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-flow-picture", "data-flow-fold"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", begin);
  else begin();

  globalThis.Flow = { words, say, act, instant, fold, change, count, picture, askToLeave, pictures: Object.keys(pictures) };
})();
