/* Star Atlas behaviour:
   1. Draw each card's constellation: the four layer positions are always charted
      (a faint dashed figure); the layers the work touched are lit and joined.
   2. As a card scrolls in, its lit figure traces itself and its stars appear.
   3. Layer filter: choose a layer and every constellation re-lights at once.
   4. Phones: a compact Résumé link appears once the hero buttons scroll away.
   The page reads fully without this script. */
(() => {
  const root = document.documentElement;
  const SVG = "http://www.w3.org/2000/svg";
  const ORDER = ["ui", "api", "ai", "infra"];
  const POS = { ui: [12, 50], api: [66, 16], ai: [130, 36], infra: [188, 10] };
  const labels = { ui: "Frontend", api: "Backend & DB", ai: "Agents", infra: "Infra" };

  const lanesOf = (el) => (el.dataset.lanes || "").split(" ").filter(Boolean);
  const el = (name, attrs) => {
    const n = document.createElementNS(SVG, name);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  const pts = (list) => list.map((l) => POS[l].join(",")).join(" ");

  /* 0. Opening screen: any scroll, tap or key hurries it along instead of making the visitor wait */
  if (root.classList.contains("intro")) {
    const events = ["wheel", "touchmove", "pointerdown", "keydown"];
    const hurry = () => {
      events.forEach((e) => removeEventListener(e, hurry));
      document.getAnimations().forEach((a) => { if (a.timeline === document.timeline) a.updatePlaybackRate(5); });
    };
    events.forEach((e) => addEventListener(e, hurry, { passive: true }));
    setTimeout(() => events.forEach((e) => removeEventListener(e, hurry)), 4000);
    // A reload that restores a position further down the page should not wait for the opening.
    addEventListener("load", () => setTimeout(() => { if (scrollY > innerHeight / 2) root.classList.remove("intro"); }));
  }

  /* 1. Card constellations */
  document.querySelectorAll(".chart").forEach((box) => {
    const lit = lanesOf(box.closest("[data-lanes]"));
    const svg = el("svg", { viewBox: "0 0 200 64", focusable: "false" });
    svg.append(el("polyline", { points: pts(ORDER), class: "cf" }));
    const on = ORDER.filter((l) => lit.includes(l));
    if (on.length > 1) svg.append(el("polyline", { points: pts(on), pathLength: 1, class: "cl" }));
    let j = 0;
    ORDER.forEach((l) => {
      const [x, y] = POS[l];
      if (lit.includes(l)) {
        const g = el("g", { class: `cs cs-on cs-${l} l-${l}` });
        g.style.setProperty("--j", j++);
        g.append(el("circle", { cx: x, cy: y, r: 9, class: "cs-halo" }), el("circle", { cx: x, cy: y, r: 5, class: "cs-core" }));
        svg.append(g);
      } else {
        svg.append(el("circle", { cx: x, cy: y, r: 2.8, class: `cs cs-off cs-${l}` }));
      }
    });
    box.append(svg);
  });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 2. Scroll reveal: plates stay visible; the constellation drawing is the entrance */
  const plates = [...document.querySelectorAll(".card")];
  if (!reduce && "IntersectionObserver" in window) {
    plates.forEach((c) => {
      const sibs = [...c.parentElement.children].filter((n) => n.classList.contains("card"));
      c.style.setProperty("--d", `${Math.min(sibs.indexOf(c), 3) * 70}ms`);
    });
    root.classList.add("reveal-ready");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-seen");
        io.unobserve(e.target);
        setTimeout(() => e.target.style.setProperty("--d", "0ms"), 1600);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.15 });
    plates.forEach((c) => io.observe(c));
  }

  /* 3. Layer filter */
  const releases = [...document.querySelectorAll("[data-release]")];
  const rows = [...document.querySelectorAll("[data-lanes]")];
  const buttons = [...document.querySelectorAll(".fbtn")];
  const status = document.getElementById("filter-status");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  let pinned = null;
  let preview = null;

  buttons.forEach((b) => {
    const n = releases.filter((r) => lanesOf(r).includes(b.dataset.lane)).length;
    const c = b.querySelector(".count");
    if (c) c.textContent = n;
  });

  function render() {
    const lane = preview || pinned;
    if (lane) document.body.dataset.lane = lane;
    else delete document.body.dataset.lane;
    rows.forEach((r) => {
      const hit = !!lane && lanesOf(r).includes(lane);
      r.classList.toggle("is-match", hit);
      r.classList.toggle("is-dim", !!lane && !hit);
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lane === pinned)));
    if (!lane) status.textContent = "";
    else {
      const n = releases.filter((r) => lanesOf(r).includes(lane)).length;
      status.textContent = `${labels[lane]}: ${n} of ${releases.length} pieces of work touch this layer.`;
    }
  }

  buttons.forEach((b) => {
    const lane = b.dataset.lane;
    b.addEventListener("click", () => { pinned = pinned === lane ? null : lane; preview = null; render(); });
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && canHover.matches) { preview = lane; render(); }
    });
    b.addEventListener("pointerleave", () => { if (preview) { preview = null; render(); } });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pinned) { pinned = null; render(); }
  });

  /* 4. Phones: keep the résumé one tap away after the hero */
  const floatLink = document.querySelector(".float-resume");
  const heroActions = document.querySelector(".hero .actions");
  const contact = document.getElementById("contact");
  if (floatLink && heroActions && "IntersectionObserver" in window) {
    let heroVisible = true, contactVisible = false;
    const sync = () => floatLink.classList.toggle("is-on", !heroVisible && !contactVisible);
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; sync(); }).observe(heroActions);
    if (contact) new IntersectionObserver(([e]) => { contactVisible = e.isIntersecting; sync(); }).observe(contact);
  }
})();
