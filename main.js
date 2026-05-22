/* ============================================================
   Ayra Fusion Labs — interactions
   ============================================================ */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));

  /* ---------- Scroll reveal ---------- */
  function initReveal() {
    const els = $$(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const siblings = $$(".reveal", e.target.parentElement).filter((s) =>
            e.target.parentElement.contains(s)
          );
          const idx = siblings.indexOf(e.target);
          e.target.style.transitionDelay = Math.max(0, idx) * 60 + "ms";
          e.target.classList.add("in");
          io.unobserve(e.target);
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Nav ---------- */
  function initNav() {
    const nav = $("#nav");
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Mega menu
    const mega = $("#mega-platform");
    const trigger = $('[data-mega="platform"]');
    let megaTimer;
    const openMega = () => { clearTimeout(megaTimer); mega.classList.add("open"); trigger.setAttribute("aria-expanded", "true"); };
    const closeMega = () => { megaTimer = setTimeout(() => { mega.classList.remove("open"); trigger.setAttribute("aria-expanded", "false"); }, 120); };
    if (trigger) {
      trigger.addEventListener("mouseenter", openMega);
      trigger.addEventListener("focus", openMega);
      trigger.addEventListener("click", () => mega.classList.contains("open") ? closeMega() : openMega());
      [trigger, mega].forEach((el) => {
        el.addEventListener("mouseenter", openMega);
        el.addEventListener("mouseleave", closeMega);
      });
    }

    // Mobile menu
    const toggle = $(".nav-toggle");
    const mobile = $("#mobile-menu");
    if (toggle && mobile) {
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        mobile.hidden = open;
      });
      $$("a", mobile).forEach((a) =>
        a.addEventListener("click", () => { mobile.hidden = true; toggle.setAttribute("aria-expanded", "false"); })
      );
    }
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    if (isTouch || reduceMotion) return;
    document.body.classList.add("cursor-on");
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    const label = $(".cursor-label");
    let rx = 0, ry = 0, tx = 0, ty = 0;

    window.addEventListener("mousemove", (e) => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%,-50%)`;
    });
    window.addEventListener("mouseout", (e) => { if (!e.relatedTarget) document.body.classList.remove("cursor-vis"); });
    window.addEventListener("mouseover", () => document.body.classList.add("cursor-vis"));

    (function loop() {
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%) scale(${document.body.classList.contains("cursor-active") ? 1 : 0.4})`;
      label.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, calc(-50% + 26px))`;
      requestAnimationFrame(loop);
    })();

    $$('a, button, [data-cursor]').forEach((el) => {
      el.addEventListener("mouseenter", () => {
        document.body.classList.add("cursor-active");
        label.textContent = el.getAttribute("data-cursor") || "";
      });
      el.addEventListener("mouseleave", () => {
        document.body.classList.remove("cursor-active");
        label.textContent = "";
      });
    });
  }

  /* ---------- Hero headline reveal ---------- */
  function initHeroTitle() {
    const title = $(".hero-title");
    if (!title) return;
    if (reduceMotion) { title.classList.add("in"); return; }
    const words = $$(".word", title);
    words.forEach((w, i) => {
      const isItalic = w.classList.contains("word-italic");
      // italic word reveals last (200ms after others)
      const order = isItalic ? words.length : i;
      w.style.transitionDelay = order * 80 + (isItalic ? 200 : 0) + "ms";
    });
    requestAnimationFrame(() => title.classList.add("in"));
  }

  /* ---------- Neural lattice canvas ---------- */
  function initLattice(canvas, opts) {
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    opts = opts || {};
    const COUNT = opts.count || 110;
    const DIST = opts.dist || 150;
    const SPEED = opts.speed || 0.25;
    let w, h, dpr, nodes = [], mouse = { x: -1e4, y: -1e4 }, raf, running = false;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seed() {
      nodes = [];
      const n = Math.round(COUNT * Math.min(1, (w * h) / (1280 * 800)));
      for (let i = 0; i < n; i++) {
        nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * SPEED, vy: (Math.random() - 0.5) * SPEED });
      }
    }
    function step() {
      ctx.clearRect(0, 0, w, h);
      for (const p of nodes) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dxm = p.x - mouse.x, dym = p.y - mouse.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 140) { p.x += (dxm / dm) * 0.6; p.y += (dym / dm) * 0.6; }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < DIST) {
            const t = 1 - d / DIST;
            const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            grad.addColorStop(0, `rgba(124,92,255,${0.25 * t})`);
            grad.addColorStop(1, `rgba(0,229,255,${0.25 * t})`);
            ctx.strokeStyle = grad; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(180,180,192,0.5)";
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.4, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(step);
    }
    function start() { if (running) return; running = true; resize(); seed(); step(); canvas.classList.add("ready"); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    window.addEventListener("resize", () => { if (running) { resize(); seed(); } });
    window.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    // pause when offscreen
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.01 });
    io.observe(canvas);
  }

  /* ---------- Marquee logos ---------- */
  function initMarquee() {
    const names = ["Northwind", "Meridian", "Lex & Quill", "Vector Labs", "Helios", "Cobalt", "Aperture", "Quanta", "Driftwood", "Nimbus"];
    const make = (arr) => arr.map((n) => `<span class="logo-item">${n}</span>`).join("");
    const a = $("#marquee-a"), b = $("#marquee-b");
    if (a) a.innerHTML = make(names) + make(names);
    if (b) b.innerHTML = make([...names].reverse()) + make([...names].reverse());
  }

  /* ---------- Capability mini-anims (run on hover) ---------- */
  function initCapAnims() {
    // LLM typing
    const llm = $('[data-cap="llm"]');
    if (llm) {
      const out = $(".cap-typed", llm);
      const text = "const reply = await llm.complete(prompt);";
      let timer;
      const run = () => {
        let i = 0; out.textContent = "";
        clearInterval(timer);
        timer = setInterval(() => { out.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(timer); }, 40);
      };
      llm.addEventListener("mouseenter", run);
    }
    // MLOps terminal
    const mlops = $('[data-cap="mlops"]');
    if (mlops) {
      const out = $("#term-out");
      const lines = ["rag-api-7d9       3/3   Running", "agent-worker-2f   2/2   Running", "vllm-serve-0      1/1   Running"];
      let timer;
      const run = () => {
        out.textContent = ""; let i = 0;
        clearInterval(timer);
        timer = setInterval(() => { out.textContent += (i ? "\n" : "") + lines[i]; if (++i >= lines.length) clearInterval(timer); }, 280);
      };
      mlops.addEventListener("mouseenter", run);
    }
  }

  /* ---------- Live demo strip (scroll-driven) ---------- */
  function initDemo() {
    const section = $("#demo");
    const body = $("#demo-body");
    const phaseLabel = $("#demo-phase-label");
    const barTitle = $("#demo-bar-title");
    const progressBar = $("#demo-progress");
    if (!section || !body) return;

    const phases = [
      {
        label: "LIVE — LLM COMPLETION", title: "~/ayra/playground",
        lines: [
          { c: "d-sys", t: "> prompt" },
          { c: "d-prompt", t: "Summarize the Q3 incident in two sentences." },
          { c: "d-resp", t: "On Aug 14, elevated p95 latency traced to a cold vector cache after deploy. Mitigated by pre-warming on rollout; no data loss, 6m partial degradation." },
        ],
      },
      {
        label: "LIVE — RAG RETRIEVAL", title: "~/ayra/rag",
        lines: [
          { c: "d-sys", t: "> query" },
          { c: "d-prompt", t: "What's our refund window for enterprise?" },
          { c: "d-chunk", t: "↳ retrieved 3 chunks  ·  policy.md#refunds (0.92)  ·  msa.pdf p.4 (0.88)  ·  faq.md (0.81)" },
          { c: "d-resp", t: "Enterprise refunds are available within 30 days of invoice, prorated thereafter — see MSA §7.2." },
        ],
      },
      {
        label: "LIVE — AGENT RUN", title: "~/ayra/agent",
        lines: [
          { c: "d-sys", t: "> task" },
          { c: "d-prompt", t: "Open a ticket for the failing nightly job." },
          { c: "d-tool", t: "→ tool: search_logs(job='nightly-etl')  ✓" },
          { c: "d-tool", t: "→ tool: create_ticket(sev='P2', team='data')  ✓ #4821" },
          { c: "d-resp", t: "Filed P2 ticket #4821 with the failing step and stack trace attached." },
        ],
      },
    ];

    // flatten into a single character timeline
    const flat = [];
    phases.forEach((ph, pi) => {
      ph.lines.forEach((ln, li) => {
        flat.push({ phase: pi, cls: ln.c, text: ln.t, newline: !(pi === 0 && li === 0) });
      });
    });

    let lastProgress = -1;
    function render(progress) {
      // progress 0..1 across whole section
      const total = phases.reduce((s, p) => s + p.lines.reduce((a, l) => a + l.t.length + 1, 0), 0);
      const reveal = Math.floor(progress * total);
      if (reveal === lastProgress) return;
      lastProgress = reveal;

      let count = 0, html = "", activePhase = 0;
      for (const seg of flat) {
        const segLen = seg.text.length + 1;
        if (count >= reveal) break;
        activePhase = seg.phase;
        const show = Math.min(segLen, reveal - count);
        const txt = seg.text.slice(0, show);
        if (txt.length) html += `<span class="${seg.cls}">${seg.newline && html ? "\n" : ""}${escapeHtml(txt)}</span>`;
        count += segLen;
      }
      body.innerHTML = html + '<span class="demo-caret"></span>';
      phaseLabel.textContent = phases[activePhase].label;
      barTitle.textContent = phases[activePhase].title;
      progressBar.style.width = (progress * 100).toFixed(1) + "%";
    }

    function escapeHtml(s) { return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

    if (reduceMotion) {
      // static: show everything from the first phase
      render(1);
      return;
    }

    function onScroll() {
      const rect = section.getBoundingClientRect();
      const scrollable = section.offsetHeight - window.innerHeight;
      const p = Math.min(1, Math.max(0, -rect.top / scrollable));
      render(p);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Process timeline draw + toggles ---------- */
  function initTimeline() {
    const line = $("#tl-fg");
    const tl = $("#timeline");
    if (line && tl && !reduceMotion) {
      const len = 1000;
      const onScroll = () => {
        const r = tl.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.4)));
        line.style.strokeDashoffset = String(len - len * p);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    } else if (line) {
      line.style.strokeDashoffset = "0";
    }

    $$(".step-toggle").forEach((btn) => {
      const extra = btn.nextElementSibling;
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        extra.style.maxHeight = open ? "0" : extra.scrollHeight + "px";
      });
    });
  }

  /* ---------- Metrics count up ---------- */
  function initMetrics() {
    const nums = $$(".metric-num");
    if (!nums.length) return;
    const animate = (el) => {
      const target = parseFloat(el.dataset.target);
      const dec = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";
      if (reduceMotion) { el.textContent = target.toFixed(dec) + suffix; return; }
      const dur = 1600, t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(dec) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { animate(e.target); io.unobserve(e.target); } }), { threshold: 0.5 });
    nums.forEach((n) => io.observe(n));
  }

  /* ---------- Tech constellation ---------- */
  function initConstellation() {
    const wrap = $("#constellation");
    const svg = $("#constellation-lines");
    if (!wrap) return;
    const nodes = [
      { id: "openai", label: "OpenAI", group: "models", x: 18, y: 28 },
      { id: "anthropic", label: "Anthropic", group: "models", x: 40, y: 16 },
      { id: "llama", label: "Llama", group: "models", x: 12, y: 64 },
      { id: "langchain", label: "LangChain", group: "orch", x: 50, y: 44 },
      { id: "langgraph", label: "LangGraph", group: "orch", x: 64, y: 26 },
      { id: "pinecone", label: "Pinecone", group: "vec", x: 78, y: 50 },
      { id: "pgvector", label: "pgvector", group: "vec", x: 88, y: 72 },
      { id: "ray", label: "Ray", group: "infra", x: 32, y: 80 },
      { id: "k8s", label: "Kubernetes", group: "infra", x: 58, y: 78 },
      { id: "triton", label: "Triton", group: "infra", x: 76, y: 22 },
      { id: "grafana", label: "Grafana", group: "obs", x: 90, y: 38 },
      { id: "langfuse", label: "Langfuse", group: "obs", x: 24, y: 46 },
    ];
    const edges = [
      ["openai", "langchain"], ["anthropic", "langchain"], ["anthropic", "langgraph"],
      ["langchain", "pinecone"], ["langchain", "pgvector"], ["langgraph", "triton"],
      ["llama", "ray"], ["ray", "k8s"], ["triton", "k8s"], ["k8s", "grafana"],
      ["langchain", "langfuse"], ["pinecone", "grafana"], ["langgraph", "langchain"],
      ["openai", "langfuse"], ["llama", "langchain"],
    ];
    const byId = {};
    nodes.forEach((n) => {
      const el = document.createElement("div");
      el.className = "cs-node";
      el.dataset.group = n.group;
      el.dataset.id = n.id;
      el.textContent = n.label;
      el.style.left = n.x + "%";
      el.style.top = n.y + "%";
      wrap.appendChild(el);
      byId[n.id] = { ...n, el };
    });
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    const lineEls = [];
    edges.forEach(([a, b]) => {
      const na = byId[a], nb = byId[b];
      if (!na || !nb) return;
      const ln = document.createElementNS("http://www.w3.org/2000/svg", "line");
      ln.setAttribute("x1", na.x); ln.setAttribute("y1", na.y);
      ln.setAttribute("x2", nb.x); ln.setAttribute("y2", nb.y);
      ln.setAttribute("vector-effect", "non-scaling-stroke");
      ln.setAttribute("class", "cs-line");
      svg.appendChild(ln);
      lineEls.push({ el: ln, a, b });
    });

    if (isTouch) return;
    nodes.forEach((n) => {
      const el = byId[n.id].el;
      const related = new Set([n.id]);
      edges.forEach(([a, b]) => { if (a === n.id) related.add(b); if (b === n.id) related.add(a); });
      el.addEventListener("mouseenter", () => {
        wrap.classList.add("dim");
        Object.values(byId).forEach((x) => x.el.classList.toggle("lit", related.has(x.id)));
        lineEls.forEach((l) => l.el.classList.toggle("lit", l.a === n.id || l.b === n.id));
      });
      el.addEventListener("mouseleave", () => {
        wrap.classList.remove("dim");
        Object.values(byId).forEach((x) => x.el.classList.remove("lit"));
        lineEls.forEach((l) => l.el.classList.remove("lit"));
      });
    });
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$(".faq-q").forEach((q) => {
      const a = q.nextElementSibling;
      q.addEventListener("click", () => {
        const open = q.getAttribute("aria-expanded") === "true";
        q.setAttribute("aria-expanded", String(!open));
        a.style.maxHeight = open ? "0" : a.scrollHeight + "px";
      });
    });
  }

  /* ---------- init ---------- */
  function init() {
    initReveal();
    initNav();
    initCursor();
    initHeroTitle();
    initMarquee();
    initCapAnims();
    initDemo();
    initTimeline();
    initMetrics();
    initConstellation();
    initFaq();
    // lazy-mount lattices after first paint
    requestAnimationFrame(() => {
      initLattice($("#hero-lattice"), { count: 120, dist: 150, speed: 0.25 });
      initLattice($("#cta-lattice"), { count: 70, dist: 140, speed: 0.12 });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
