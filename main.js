(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const morph = (fn) => (document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : (fn(), null));
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => n * n * (3 - 2 * n);
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- Scroll scenes ---------- */
  const root = document.documentElement;
  const gate = $(".gate"), gatePin = $(".gate__pin"), slides = $$(".slide"), mid = $(".gate__mid");
  const leftSide = $(".gate__left"), rightSide = $(".gate__right"), topSide = $(".gate__top");
  const words = $(".gate__text"), after = $(".gate__after");
  const track = $(".pairs__track"), colA = $(".pairs__col--a"), colB = $(".pairs__col--b"), count = colA.children.length;
  const pairImgs = [...colA.children].map((li, i) => [$("img", li), $("img", colB.children[i])]);
  let m;

  /* ---------- The wheel: photos orbit the mark, then fly outwards as it opens ---------- */
  const cards = $$(".wheel li"), turns = $$(".dial button"), STEP = 360 / cards.length;
  const WAIT = 0.1, OPEN = 0.5, DRIFT = 3; // share of the scroll before the mark starts to open, share it takes, photos that pass meanwhile
  const MIDDLE = { weddings: 2, banquets: 8, portraits: 13 };
  let base = 2, aim = base, seen = base, spread = 0, spinning = false, born = null;
  const wake = () => { if (!spinning) { spinning = true; requestAnimationFrame(spin); } };
  const spin = (time) => {
    born ??= time;
    const intro = calm.matches ? 1 : 1 - (1 - clamp((time - born - 150) / 1700)) ** 4;
    seen += (aim - seen) * (calm.matches ? 1 : 0.14);
    const settled = Math.abs(aim - seen) < 0.002;
    if (settled) seen = aim;
    const radius = m.radius * mix(0.72, 1, intro) * (1 + spread * 1.5);
    cards.forEach((li, i) => {
      let a = (i - seen) * STEP - (1 - intro) * 110;
      a = ((((a + 180) % 360) + 360) % 360) - 180;
      li.style.transform = `rotate(${a}deg) translateY(${-radius}px)`;
      li.style.opacity = intro;
      li.style.visibility = Math.abs(a) > 100 || spread > 0.97 ? "hidden" : "visible";
    });
    const n = cards.length, kind = cards[((Math.round(seen) % n) + n) % n].dataset.kind;
    turns.forEach((b) => b.setAttribute("aria-pressed", b.dataset.turn === kind));
    if (settled && intro === 1) spinning = false;
    else requestAnimationFrame(spin);
  };
  turns.forEach((b) => b.addEventListener("click", () => {
    const n = cards.length, way = ((MIDDLE[b.dataset.turn] - aim) % n + n) % n;
    base += way > n / 2 ? way - n : way; // the short way round
    const match = slides.findIndex((el) => el.dataset.kind === b.dataset.turn);
    if (slides[on].dataset.kind !== b.dataset.turn && $("img", slides[match]).naturalWidth) showSlide(match);
    draw();
  }));
  /* Dragging or swiping sideways turns it too. */
  let drag = null, dragged = false;
  gatePin.addEventListener("pointerdown", (e) => { drag = e.target.closest(".wheel") ? { x: e.clientX, base } : null; dragged = false; });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!dragged && Math.abs(dx) < 8) return;
    dragged = true;
    base = drag.base - dx / ((m.radius * STEP * Math.PI) / 180);
    draw();
  });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { if (drag && dragged) { base = Math.round(base); draw(); } drag = null; });
  $(".wheel").addEventListener("click", (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
  $(".wheel").addEventListener("dragstart", (e) => e.preventDefault());

  /* ---------- Header photos ---------- */
  let on = 0, paused = false, gateSeen = true;
  const showSlide = (i) => {
    if (i !== on) slides.forEach((el, n) => el.classList.toggle("was", n === on));
    on = i;
    slides.forEach((el, n) => { el.classList.toggle("is-on", n === i); n === i ? el.removeAttribute("aria-hidden") : el.setAttribute("aria-hidden", "true"); });
    after.classList.toggle("is-ink", slides[i].classList.contains("is-light"));
    clearTimeout(showSlide.timer);
    if (!paused && !calm.matches) showSlide.timer = setTimeout(next, 4500);
  };
  const next = () => {
    const to = (on + 1) % slides.length, img = $("img", slides[to]);
    if (document.hidden || !gateSeen || !img.complete || !img.naturalWidth) showSlide.timer = setTimeout(next, 1000);
    else showSlide(to);
  };
  const loadRest = () => navigator.connection?.saveData || $$("img[data-src]", gate).forEach((img) => { img.srcset = img.dataset.srcset || ""; img.src = img.dataset.src; });
  document.readyState === "complete" ? loadRest() : addEventListener("load", loadRest);
  const pauseBtn = $(".pause");
  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.setAttribute("aria-pressed", paused);
    pauseBtn.setAttribute("aria-label", paused ? "Play the changing photos" : "Pause the changing photos");
    showSlide(on);
  });
  new IntersectionObserver(([e]) => { gateSeen = e.isIntersecting; }).observe(gatePin);

  /* Reads the photo behind the copy, then picks white or ink text: whichever needs the lighter veil to reach 4.5:1. */
  const INK = [35, 31, 32], NIGHT = [16, 14, 15], PAPER = [250, 250, 248], WHITE = [255, 255, 255];
  const lum = (c) => c.reduce((sum, v, i) => { v /= 255; return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const veilFor = (text, veil, behind) => {
    for (let a = 0.1; a < 0.95; a += 0.05) if (contrast(text, behind.map((v, i) => mix(v, veil[i], a))) >= 4.5) return a;
    return 0.95;
  };
  const read = (el, place) => {
    const img = $("img", el);
    if (!img.naturalWidth) return;
    const copy = $(".wrap", after).getBoundingClientRect(), pin = gatePin.getBoundingClientRect();
    const top = copy.top - pin.top - 12, k = img.naturalWidth / place.w, c = document.createElement("canvas");
    let white = 0.7, ink = 1;
    c.width = 24; c.height = 8;
    try {
      const x = c.getContext("2d", { willReadFrequently: true }), px = [];
      for (const words of [$("p", after), $("nav", after)]) { // only what sits directly behind the words
        const r = words.getBoundingClientRect();
        x.drawImage(img, (r.left - pin.left - place.to[0]) * k, (r.top - pin.top - place.to[1]) * k, r.width * k, r.height * k, 0, 0, 24, 8);
        const d = x.getImageData(0, 0, 24, 8).data;
        for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
      }
      px.sort((a, b) => lum(a) - lum(b));
      white = veilFor(WHITE, NIGHT, px[Math.floor(px.length * 0.96)]);
      ink = veilFor(INK, PAPER, px[Math.floor(px.length * 0.04)]);
    } catch { /* opened straight from disk: keep white on a dark veil */ }
    const light = ink < white;
    el.classList.toggle("is-light", light);
    el.style.setProperty("--a", light ? ink : white);
    el.style.setProperty("--copy", `${m.H - top}px`);
    if (el === slides[on]) after.classList.toggle("is-ink", light);
  };

  const measure = () => {
    root.classList.toggle("live", !calm.matches);
    root.classList.toggle("still", calm.matches);
    const W = gatePin.clientWidth, H = gatePin.clientHeight;
    /* Keep the mark clear of the menu above it, whatever the window's shape. */
    gate.style.removeProperty("--y");
    gate.style.removeProperty("--u");
    words.style.transform = "";
    const clear = words.offsetTop + words.offsetHeight + Math.max(14, H * 0.022);
    const tall = innerWidth / innerHeight <= 1;
    if (tall) gate.style.setProperty("--y", `${clear + H * 0.035}px`);
    else if (topSide.firstElementChild.offsetTop < clear) {
      gate.style.setProperty("--y", `${clear}px`);
      gate.style.setProperty("--u", `${Math.min(mid.offsetWidth / 41.5, (H - clear) / 205)}px`);
    }
    const topH = topSide.offsetHeight, unit = mid.offsetWidth / 41.5, cx = mid.offsetLeft + mid.offsetWidth / 2;
    const eyeY = topH + (H - topH) * 0.4;
    const fit = (want, size, room) => Math.min(0, Math.max(room - size, want));
    const places = slides.map((el) => {
      const img = $("img", el), ratio = img.getAttribute("width") / img.getAttribute("height");
      const w = Math.max(W, H * ratio), h = w / ratio, x = +el.dataset.x, y = +el.dataset.y;
      const s0 = Math.max(el.dataset.zoom * unit, ((eyeY - topH + 4) / y) * ratio) / w; // always tall enough to fill the openings
      img.style.width = `${w}px`;
      img.style.height = `${h}px`;
      return { w, from: [cx - w * x * s0, eyeY - h * y * s0, s0], to: [fit(W / 2 - w * x, w, W), fit(H * 0.36 - h * y, h, H), 1] };
    });
    m = {
      W, H, topH, upright: innerWidth / innerHeight <= 1,
      places,
      left: leftSide.offsetWidth, right: rightSide.offsetWidth,
      gateTop: gate.offsetTop, gateRun: gate.offsetHeight - H,
      cell: 0,
      radius: cards[0].offsetWidth / (innerWidth / innerHeight <= 1 ? 0.32 : 0.275),
      pairTop: track.getBoundingClientRect().top + scrollY, pairRun: track.offsetHeight - H,
    };
    m.cell = m.upright ? colA.firstElementChild.offsetWidth : colA.firstElementChild.offsetHeight;
    slides.forEach((el, i) => read(el, places[i]));
    draw();
    if (!calm.matches) colA.style.transform = ""; // forces the pairs to be placed again for the new size
    place();
  };

  const draw = () => {
    const live = root.classList.contains("live");
    const run = live ? clamp((scrollY - m.gateTop) / m.gateRun) : 0;
    const open = clamp((run - WAIT) / OPEN);
    const t = ease(open), end = ease(clamp((open - 0.8) / 0.2));
    aim = base + run * DRIFT;
    spread = t;
    wake();
    slides.forEach((el, i) => {
      const { from, to } = m.places[i];
      $("img", el).style.transform = `translate3d(${mix(from[0], to[0], t)}px,${mix(from[1], to[1], t)}px,0) scale(${mix(from[2], to[2], t)})`;
    });
    gatePin.style.setProperty("--end", end);
    leftSide.style.transform = `translate3d(${-m.left * t}px,0,0)`;
    words.style.transform = `translate3d(0,${-m.topH * t}px,0)`;
    rightSide.style.transform = `translate3d(${m.right * t}px,0,0)`;
    topSide.style.transform = `translate3d(0,${-m.topH * t}px,0)`;
    mid.style.transform = `translate3d(0,${-m.H * ease(clamp(open / 0.8))}px,0)`;
    words.style.visibility = t > 0.98 ? "hidden" : "";
    after.style.opacity = end;
    after.style.visibility = end > 0.05 ? "visible" : "hidden";

  };
  /* ---------- Depth: layers that move at their own speed, eased so they glide to a stop ---------- */
  const poster = $(".poster"), figure = $("img", poster), nameLines = $$(".name", poster), quote = $(".ease"), lines = $$(".ease__l"), ask = $(".ask"), foot = $(".foot"), footLogo = $(".foot__logo");
  const frames = $$(".photos li"), SPEED = [0.05, -0.035, 0.02, -0.05, 0.04];
  const storyWords = [];
  let eased = scrollY, gliding = false, spots = null;
  const topOf = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };
  function place() {
    if (calm.matches) { spots = null; frames.forEach((li) => { li.style.transform = ""; }); for (const el of [colA, colB, ...pairImgs.flat()]) el.style.transform = ""; pairImgs.flat().forEach((img) => { img.closest("li").inert = false; }); for (const el of [figure, footLogo, ...nameLines]) el.style.transform = ""; for (const el of lines) { el.removeAttribute("style"); el.o = null; } return; }
    spots = {
      frames: frames.filter((li) => !li.hidden).map((li, i) => ({ li, mid: topOf(li) + li.offsetHeight / 2, speed: innerWidth < 620 ? 0 : SPEED[i % SPEED.length] })),
      poster: topOf(poster), posterRun: poster.offsetHeight, quote: topOf(quote), quoteRun: quote.offsetHeight - m.H, ask: topOf(ask), foot: topOf(foot), footH: foot.offsetHeight,
    };
    glide();
  }
  /* Pairs: driven by the eased scroll, so wheel clicks and flicks turn into one continuous glide. */
  const soft = (n) => n * n * n * (n * (n * 6 - 15) + 10); // starts and stops with no jolt
  const pairsAt = (y) => {
    const at = clamp((y - m.pairTop) / m.pairRun) * (count - 1) * 0.9999, step = Math.floor(at);
    const x = step + soft(clamp((at - step - 0.08) / 0.84)), axis = m.upright ? "X" : "Y";
    const move = (px) => (m.upright ? `translate3d(${px}px,0,0)` : `translate3d(0,${px}px,0)`);
    colA.style.transform = move(-x * m.cell);
    colB.style.transform = move(-(count - 1 - x) * m.cell);
    const current = Math.round(x);
    if (current !== pairsAt.current) { // only the pair on screen can be tabbed to
      pairsAt.current = current;
      pairImgs.forEach((two, i) => two.forEach((img) => { img.closest("li").inert = i !== current; }));
    }
    pairImgs.forEach((two, i) => {
      const d = i - x;
      if (Math.abs(d) > 1.05) return;
      two.forEach((img, side) => { img.style.transform = `translate${axis}(${(side ? 1 : -1) * d * 7}%) scale(1.15)`; });
    });
  };
  const glide = () => { if (!gliding) { gliding = true; requestAnimationFrame(drift); } };
  let lastTime = 0;
  const drift = (time) => {
    gliding = false;
    if (!spots) return;
    const dt = Math.min(50, time - lastTime || 16.7);
    lastTime = time;
    eased += (scrollY - eased) * (1 - Math.exp(-dt / 130)); // same feel on 60 and 120 Hz screens
    if (Math.abs(scrollY - eased) < 0.4 || Math.abs(scrollY - eased) > innerHeight * 3) eased = scrollY;
    const H = m.H, W = m.W, near = eased + H / 2;
    if (eased > m.pairTop - H * 1.5 && eased < m.pairTop + m.pairRun + H * 1.5 || !colA.style.transform) pairsAt(eased);
    for (const f of spots.frames) if (Math.abs(f.mid - near) < H * 1.1) f.li.style.transform = `translate3d(0,${(f.mid - near) * f.speed}px,0)`;
    const p = clamp((eased - spots.poster + H) / spots.posterRun), q = p - 0.57; // q is 0 when the poster has just filled the screen
    if (p > 0 && p < 1 || !figure.style.transform) {
      const far = W * (W < H ? 0.07 : 0.16);
      nameLines.forEach((line, n) => { const way = n ? 1 : -1; line.style.transform = `translate3d(${way * q * far}px,${way * q * H * 0.05}px,0)`; });
      figure.style.transform = `translate3d(0,${Math.max(0, -q) * H * 0.22}px,0) scale(${1 + Math.max(0, q) * 0.3})`;
    }
    const r = (eased - spots.quote + H * 0.35) / (spots.quoteRun + H * 0.1);
    lines.forEach((line, n) => {
      const o = ease(clamp((r - n * 0.12) / 0.5));
      if (line.o === o) return;
      line.o = o;
      line.style.fontStretch = `${mix(75, 125, o)}%`;
      line.style.letterSpacing = `${mix(-0.065, -0.04, o)}em`;
      line.style.setProperty("--open", o);
    });
    ask.style.setProperty("--grow", mix(0.8, 1, ease(clamp((eased + H - spots.ask) / (H * 0.42)))));
    footLogo.style.transform = `translate3d(0,${(clamp((eased + H - spots.foot) / spots.footH) - 1) * spots.footH * 0.5}px,0)`;
    if (eased !== scrollY) glide();
  };

  /* Headings rise word by word; George's story lights up as it is read; gallery photos open like a shutter. */
  const split = (el, nest) => {
    const text = el.textContent.trim().split(/\s+/);
    el.replaceChildren(...text.flatMap((word, i) => {
      const w = document.createElement("span");
      w.className = "w";
      if (nest) { const inner = document.createElement("span"); inner.textContent = word; w.append(inner); w.style.setProperty("--i", i); } else w.textContent = word;
      return i ? [" ", w] : [w];
    }));
    return $$(".w", el);
  };
  if (!calm.matches) {
    const seenOnce = new IntersectionObserver((entries) => {
      let i = 0;
      for (const e of entries) if (e.isIntersecting) { e.target.style.setProperty("--i", i++ % 4); e.target.classList.add("in"); seenOnce.unobserve(e.target); }
    }, { rootMargin: "0px 0px -12%" });
    for (const h of $$(".pairs__intro h2, .sheet h2, .ask h2")) { split(h, true); h.classList.add("rise"); seenOnce.observe(h); }
    for (const li of frames) { li.classList.add("shut"); seenOnce.observe(li); }
    for (const para of $$(".story p")) storyWords.push(...split(para, false));
    const reader = new IntersectionObserver((entries) => { for (const e of entries) e.target.classList.toggle("lit", e.isIntersecting || e.boundingClientRect.top < 0); }, { rootMargin: "0px 0px -38%" });
    storyWords.forEach((w) => reader.observe(w));
  }

  /* Get the pairs' photos decoded before they are needed, so none of them stalls the scroll. */
  new IntersectionObserver((entries, watch) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    pairImgs.flat().forEach((img) => { img.loading = "eager"; img.decode().catch(() => {}); });
  }, { rootMargin: "150% 0px" }).observe(track);

  measure();
  showSlide(0);
  slides.forEach((el, i) => $("img", el).addEventListener("load", () => read(el, m.places[i])));
  /* Phones resize the window whenever the address bar slides away. Ignore that, or the page would jump mid-scroll. */
  let was = [innerWidth, innerHeight];
  addEventListener("resize", () => {
    const only = innerWidth === was[0] && Math.abs(innerHeight - was[1]) < 170 && matchMedia("(pointer: coarse)").matches;
    if (only) return;
    was = [innerWidth, innerHeight];
    measure();
  });
  addEventListener("load", measure);
  calm.addEventListener("change", measure);
  document.fonts.ready.then(measure);

  /* ---------- Header ---------- */
  const head = $(".head");
  let last = scrollY, turn = scrollY;
  const chrome = () => {
    const y = scrollY, top = y < innerHeight * 0.12;
    if ((y > last) !== (last > turn)) turn = last;
    if (top) head.className = "head";
    else if (y > last) head.className = "head is-solid is-away";
    else if (turn - y > 60) head.className = "head is-solid";
    last = y;
  };
  const menu = $(".menu"), burger = $(".head .burger");
  const menuState = (open) => burger.setAttribute("aria-expanded", open);
  burger.addEventListener("click", () => { menu.showModal(); menuState(true); });
  $(".menu__x").addEventListener("click", () => menu.close());
  $$("nav a", menu).forEach((a) => a.addEventListener("click", () => menu.close()));
  menu.addEventListener("close", () => menuState(false));
  matchMedia("(min-width: 761px)").addEventListener("change", (e) => { if (e.matches && menu.open) menu.close(); });

  let queued = false;
  addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); chrome(); glide(); });
  }, { passive: true });

  /* ---------- Contact sheet: justified rows, so no photo is cropped ---------- */
  const list = $(".photos"), items = $$("li", list), filters = $$(".filter button");
  const shown = () => items.filter((li) => !li.hidden);
  const layout = () => {
    const width = list.clientWidth, gap = parseFloat(getComputedStyle(list).columnGap), all = shown();
    const sum = (row) => row.reduce((t, li) => t + +li.dataset.r, 0);
    const want = width < 620 ? 1.9 : width < 1000 ? 2.9 : 3.5;
    const rows = Math.max(1, Math.round(sum(all) / want)), each = sum(all) / rows;
    const out = Array.from({ length: rows }, () => []);
    let run = 0;
    for (const li of all) {
      out[Math.min(rows - 1, Math.floor((run + li.dataset.r / 2) / each))].push(li);
      run += +li.dataset.r;
    }
    for (const row of out) {
      const total = sum(row), room = width - gap * (row.length - 1) - 0.5;
      for (const li of row) li.style.flex = `0 0 ${Math.floor((room * li.dataset.r * 100) / total) / 100}px`;
    }
  };
  new ResizeObserver(() => { layout(); place(); }).observe(list);
  const filter = (kind) => {
    filters.forEach((b) => b.setAttribute("aria-pressed", b.dataset.kind === kind));
    items.forEach((li) => { li.hidden = kind !== "all" && li.dataset.kind !== kind; });
    layout();
    place();
    $("#shown").textContent = `Showing ${shown().length} photos`;
  };
  filters.forEach((b) => b.addEventListener("click", () => morph(() => filter(b.dataset.kind))));

  /* /#weddings, /#banquets and /#portraits open the sheet already filtered. */
  const route = () => {
    const kind = location.hash.slice(1);
    if (!filters.some((b) => b.dataset.kind === kind)) return;
    filter(kind);
    $("#photos").scrollIntoView({ behavior: "instant" });
  };
  addEventListener("hashchange", route);
  $$(".gate__after a").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    history.pushState(null, "", a.hash);
    route();
  }));

  /* ---------- Viewer ---------- */
  const box = $(".box"), big = $("img", box);
  let at = 0, set = [], opener = null;
  const show = (i) => {
    at = (i + set.length) % set.length;
    const img = $("img", set[at]);
    big.srcset = img.srcset;
    big.sizes = "100vw";
    big.src = img.src;
    big.alt = img.alt;
    $(".box__n", box).textContent = `${at + 1} of ${set.length}`;
  };
  $$("[data-open]").forEach((b) => b.addEventListener("click", () => {
    opener = b;
    const own = b.classList.contains("frame"), from = $("img", b);
    set = own ? shown() : items;
    if (own) from.style.viewTransitionName = "photo";
    morph(() => {
      from.style.viewTransitionName = "";
      show(set.findIndex((li) => li.dataset.id === b.dataset.open));
      box.showModal();
      if (own) big.style.viewTransitionName = "photo";
    });
  }));
  const close = () => {
    const own = opener.classList.contains("frame");
    const target = own ? $(".frame", set[at]) : opener, img = $("img", target);
    if (own) img.scrollIntoView({ block: "nearest", behavior: "instant" });
    const run = morph(() => {
      big.style.viewTransitionName = "";
      box.close();
      target.focus({ preventScroll: true });
      if (own) img.style.viewTransitionName = "photo";
    });
    const done = () => { img.style.viewTransitionName = ""; };
    run ? run.finished.then(done, done) : done();
  };
  $(".box__x").addEventListener("click", close);
  $(".box__prev").addEventListener("click", () => show(at - 1));
  $(".box__next").addEventListener("click", () => show(at + 1));
  box.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
  let x0 = null;
  box.addEventListener("pointerdown", (e) => { x0 = e.isPrimary ? e.clientX : null; });
  box.addEventListener("pointerup", (e) => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(at + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });
  big.draggable = false;

  /* Enquiry: builds the WhatsApp message, so the site needs no server or mail setup. */
  const form = $(".form"), send = $("#send");
  const when = $("#date"), now = new Date();
  when.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const message = () => {
    const d = new FormData(form);
    const day = d.get("date") && new Date(`${d.get("date")}T12:00`).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    return [
      `Hi George, I’m ${(d.get("name") || "").trim()}.`,
      `I’d like to book: ${d.get("kind") || ""}.`,
      day ? `Date: ${day}.` : "I don’t have a date yet.",
      (d.get("note") || "").trim(),
    ].filter(Boolean).join("\n");
  };
  const build = () => { send.href = `https://wa.me/27839766522?text=${encodeURIComponent(message())}`; };
  const check = () => {
    const name = $("#name"), kind = $("input[name=kind]:checked", form);
    $("#kind-err").textContent = kind ? "" : "Choose what you’d like photographed";
    $("#name-err").textContent = name.value.trim() ? "" : "Write your name";
    name.setAttribute("aria-invalid", !name.value.trim());
    const past = when.value && when.value < when.min;
    $("#date-err").textContent = past ? "Choose a date from today onwards" : "";
    when.setAttribute("aria-invalid", !!past);
    const bad = !kind ? $("input[name=kind]", form) : past ? when : !name.value.trim() ? name : null;
    bad?.focus();
    return !bad;
  };
  form.addEventListener("input", (e) => {
    build();
    const err = e.target.name && $(`#${e.target.name}-err`);
    if (err) err.textContent = "";
    e.target.removeAttribute("aria-invalid");
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); send.click(); });
  send.addEventListener("click", (e) => { build(); if (!check()) e.preventDefault(); });
  build();

  $("#year").textContent = now.getFullYear();

  if (location.hash) route();
})();
