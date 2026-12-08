(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- オープニング（ページを開くたびに流れる開幕ムービー:
       桜の花びらが舞う中で ロゴ→アバター→名前→肩書き が順に現れ、幕が上がってヒーローへつながる） ---------- */
  var loader = document.getElementById("loader");
  if (loader) {
    var openingDone = false;
    function finishOpening(withBurst) {
      if (openingDone) return;
      openingDone = true;
      /* 幕が上がり始めるのに合わせて、止めてあったヒーローの登場アニメーションを流し始める */
      document.documentElement.classList.remove("opening");
      loader.classList.add("done");
      if (withBurst) spawnPetalBurst();
    }
    if (reduced) {
      /* 動きを減らす設定では演出を省き、ヒーローをすぐ表示する */
      document.documentElement.classList.add("skip-open");
      finishOpening(false);
    } else {
      document.documentElement.classList.add("opening");
      var openingTimer = window.setTimeout(function () { finishOpening(true); }, 4600);
      /* タップ／クリックでいつでもスキップ */
      loader.addEventListener("click", function () {
        window.clearTimeout(openingTimer);
        finishOpening(true);
      });
    }
    window.setTimeout(function () { finishOpening(false); }, 7500);
  }

  /* ---------- ドロワーメニュー ---------- */
  var menuBtn = document.getElementById("menuBtn");
  var scrim = document.getElementById("scrim");
  function setDrawer(open) {
    document.body.classList.toggle("drawer-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setDrawer(!document.body.classList.contains("drawer-open"));
    });
  }
  if (scrim) scrim.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setDrawer(false);
  });

  /* ---------- ビュー切替（単一HTML内ルーター）＋波カーテン ---------- */
  var curtain = document.getElementById("curtain");
  var views = {};
  document.querySelectorAll("[data-view]").forEach(function (v) {
    views[v.getAttribute("data-view")] = v;
  });
  var TITLES = {
    index: "柳透 公式ホームページ",
    news: "NEWS | 柳透 公式ホームページ",
    profile: "PROFILE | 柳透 公式ホームページ",
    portfolio: "PORTFOLIO | 柳透 公式ホームページ",
    vrchat: "VRChat | 柳透 公式ホームページ",
    contact: "CONTACT | 柳透 公式ホームページ"
  };
  var GA_TITLES = {
    index: "TOP",
    news: "NEWS",
    profile: "PROFILE",
    portfolio: "PORTFOLIO",
    vrchat: "VRChat",
    contact: "CONTACT"
  };
  function trackPageView(name) {
    if (typeof window.gtag !== "function") return;
    try {
      window.gtag("event", "page_view", {
        page_title: GA_TITLES[name] || name,
        page_location: location.href
      });
    } catch (e) {}
  }
  var current = "index";
  var navBusy = false;
  var navSeq = 0;

  function pageNameOf(href) {
    var m = /(?:^|\/)(index|news|profile|portfolio|vrchat|contact)\.html(?:[?#].*)?$/.exec(href || "");
    return m ? m[1] : null;
  }
  function syncHash(name, anchor) {
    try {
      var h = name === "index" ? window.location.pathname + window.location.search : "#" + name + (anchor ? "/" + anchor : "");
      if (window.location.hash !== ("#" + name) || name === "index") {
        window.history.pushState(null, "", h);
      }
    } catch (e) {}
  }
  function showView(name) {
    Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
    current = name;
    document.title = TITLES[name] || TITLES.index;
    trackPageView(name);
    document.querySelectorAll(".drawer nav a").forEach(function (a) {
      if (pageNameOf(a.getAttribute("href")) === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }
  function replayCurtainOut() {
    /* 読み込み時と同じ curtain-out アニメーションを再生し直す */
    curtain.style.animation = "none";
    void curtain.offsetWidth;
    curtain.style.animation = "";
  }
  /* ---------- 桜バースト（ページ遷移時） ---------- */
  var fxLayer = document.getElementById("fx-layer");
  function spawnPetalBurst() {
    if (reduced || !fxLayer || !document.body.animate) return;
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    for (var i = 0; i < 16; i++) {
      var el = document.createElement("span");
      el.className = "fx-petal" + (i % 3 === 0 ? " big" : "");
      el.style.left = cx + "px";
      el.style.top = cy + "px";
      fxLayer.appendChild(el);
      var ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.5;
      var dist = 90 + Math.random() * 190;
      var dx = Math.cos(ang) * dist;
      var dy = Math.sin(ang) * dist - 60 - Math.random() * 60;
      var rot = (Math.random() * 260 - 130) + "deg";
      var anim = el.animate([
        { transform: "translate(-50%,-50%) rotate(0deg) scale(0.6)", opacity: 0 },
        { transform: "translate(calc(-50% + " + dx * 0.7 + "px), calc(-50% + " + dy + "px)) rotate(" + rot + ") scale(1)", opacity: 1, offset: 0.35 },
        { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + (dy + 150) + "px)) rotate(" + rot + ") scale(0.9)", opacity: 0 }
      ], { duration: 1500 + Math.random() * 700, easing: "cubic-bezier(0.22,1,0.36,1)" });
      anim.onfinish = (function (node) { return function () { node.remove(); }; })(el);
    }
  }

  function scrollToAnchor(anchor) {
    if (!anchor) return;
    var el = document.getElementById(anchor);
    if (el) el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function navigate(name, push, anchor) {
    if (!views[name]) return;
    setDrawer(false);
    if (name === current) {
      if (anchor) { syncHash(name, anchor); scrollToAnchor(anchor); }
      else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      return;
    }
    if (push !== false) syncHash(name, anchor);
    if (reduced || !curtain) { showView(name); scrollToAnchor(anchor); return; }
    if (navBusy) { navSeq++; navBusy = false; showView(name); scrollToAnchor(anchor); return; }
    navBusy = true;
    var seq = ++navSeq;
    curtain.classList.add("back");
    void curtain.offsetWidth; /* reflow を挟んでからスライドイン */
    curtain.classList.add("go");
    window.setTimeout(function () {
      if (seq !== navSeq) return; /* 途中で別の遷移が始まったら破棄 */
      spawnPetalBurst();
      showView(name);
      scrollToAnchor(anchor);
      curtain.classList.remove("back", "go");
      replayCurtainOut();
      window.setTimeout(function () { navBusy = false; }, 1280);
    }, 1030);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || a.target === "_blank") return;
    var href = a.getAttribute("href");
    if (!href) return;
    if (href.charAt(0) === "#") {
      /* ページ内アンカー（例: WORKSの #dotonbori 特集へ） */
      var id = href.slice(1);
      var el = id ? document.getElementById(id) : null;
      var target = el && views[current] && views[current].contains(el) ? el : null;
      if (target) {
        e.preventDefault();
        setDrawer(false);
        target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
      return;
    }
    var name = pageNameOf(href);
    if (name) {
      e.preventDefault();
      var anchor = href.indexOf("#") >= 0 ? href.split("#")[1] : null;
      navigate(name, true, anchor || null);
    }
  });

  /* 戻る／進む・#news 等の直接リンク（#portfolio/jsf のように項目アンカー付きも可） */
  function hashParts() {
    var h = window.location.hash.replace(/^#\/?/, "");
    var parts = h.split("/");
    return { name: views[parts[0]] ? parts[0] : null, anchor: parts[1] || null };
  }
  function nameFromHash() { return hashParts().name; }
  window.addEventListener("popstate", function () {
    var hp = hashParts();
    if (hp.name && hp.name !== current) navigate(hp.name, false, hp.anchor);
    else if (hp.name && hp.anchor) scrollToAnchor(hp.anchor);
    else if (!window.location.hash && current !== "index") navigate("index", false);
  });
  var initialParts = hashParts();
  if (initialParts.name && initialParts.name !== "index") {
    showView(initialParts.name);
    if (initialParts.anchor) window.setTimeout(function () { scrollToAnchor(initialParts.anchor); }, 80);
  }

  /* ---------- スクロールで登場 ---------- */
  var revealEls = document.querySelectorAll(".rv, .rv-pop");
  if (reduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: "0px 0px 8% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- カウントアップ ---------- */
  function formatNum(v, dec) {
    if (dec > 0) return v.toFixed(dec);
    return Math.round(v).toLocaleString("ja-JP");
  }
  var counters = document.querySelectorAll("[data-count]");
  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    if (reduced) { el.textContent = formatNum(target, dec); return; }
    var start = null, dur = 2100;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = formatNum(target * eased, dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCounter);
  }

  /* ---------- ヒーロー: レイヤー視差（マウス＋スクロール） ---------- */
  var hero = document.querySelector("[data-parallax]");
  if (hero && !reduced) {
    var layers = hero.querySelectorAll("[data-depth]");
    var tx = 0, ty = 0, cx = 0, cy = 0, rafId = null;
    function render() {
      cx += (tx - cx) * 0.05;
      cy += (ty - cy) * 0.05;
      var sy = window.scrollY || 0;
      layers.forEach(function (el) {
        var d = parseFloat(el.getAttribute("data-depth")) || 0;
        var sd = parseFloat(el.getAttribute("data-sdepth") || "0");
        var t = "translate3d(" + (cx * d).toFixed(1) + "px," + (cy * d + sy * sd).toFixed(1) + "px,0)";
        if (el.classList.contains("hero-avatar")) {
          /* アバターだけマウス方向へわずかに傾けて立体感を出す */
          t += " perspective(900px) rotateY(" + (cx * 7).toFixed(2) + "deg) rotateX(" + (-cy * 5).toFixed(2) + "deg)";
        }
        el.style.transform = t;
      });
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
        rafId = requestAnimationFrame(render);
      } else { rafId = null; }
    }
    function kick() { if (!rafId) rafId = requestAnimationFrame(render); }
    if (window.matchMedia("(pointer: fine)").matches) {
      hero.addEventListener("mousemove", function (e) {
        var r = hero.getBoundingClientRect();
        tx = (e.clientX - r.left) / r.width - 0.5;
        ty = (e.clientY - r.top) / r.height - 0.5;
        kick();
      });
      hero.addEventListener("mouseleave", function () { tx = 0; ty = 0; kick(); });
    }
    window.addEventListener("scroll", kick, { passive: true });
  }

  /* ---------- 背景壁紙: ゆっくり漂うドリフト＋スクロール連動パララックス ---------- */
  var bgWall = document.getElementById("bg-wall");
  if (bgWall && !reduced) {
    var soTarget = -(window.scrollY || 0) * 0.25, soCur = soTarget, wallRaf = null;
    function wallFrame(t) {
      /* ドリフト: 80秒周期で滑らかに往復（従来の bg-drift と同じ呼吸） */
      var ph = (t % 160000) / 80000;
      if (ph > 1) ph = 2 - ph;
      var e = ph * ph * (3 - 2 * ph);
      /* スクロール量へイージングで追随: 止まれば穏やかに収まる */
      soCur += (soTarget - soCur) * 0.075;
      if (Math.abs(soTarget - soCur) < 0.05) soCur = soTarget;
      var d1 = e * 132, d2 = e * 54;
      bgWall.style.backgroundPosition =
        d1.toFixed(1) + "px " + (d1 + soCur).toFixed(1) + "px," +
        d2.toFixed(1) + "px " + (d2 + soCur * 0.75).toFixed(1) + "px," +
        (27 + d2).toFixed(1) + "px " + (27 + d2 + soCur * 0.75).toFixed(1) + "px";
      wallRaf = requestAnimationFrame(wallFrame);
    }
    wallRaf = requestAnimationFrame(wallFrame);
    window.addEventListener("scroll", function () {
      soTarget = -(window.scrollY || 0) * 0.25;
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (wallRaf) cancelAnimationFrame(wallRaf); wallRaf = null; }
      else if (!wallRaf) wallRaf = requestAnimationFrame(wallFrame);
    });
  }

  /* ---------- 背景パーティクル: 桜の花びら（主役）＋柳の葉（補助） ---------- */
  var bgCanvas = document.getElementById("bg-particles");
  if (bgCanvas && !reduced) {
    var bctx = bgCanvas.getContext("2d");
    var W = 0, H = 0, petals = [], bgRaf = null;
    var isMobileBg = window.matchMedia("(max-width: 640px)").matches;
    function sizeCanvas() {
      W = bgCanvas.width = window.innerWidth;
      H = bgCanvas.height = window.innerHeight;
    }
    function makePetal(seed) {
      return {
        x: Math.random() * W,
        y: seed ? Math.random() * H : -30 - Math.random() * 60,
        s: 5.5 + Math.random() * 7,
        vy: 0.22 + Math.random() * 0.38,
        sway: 18 + Math.random() * 30,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.02,
        leaf: Math.random() < 0.08,
        hue: Math.random()
      };
    }
    function initPetals() {
      var count = isMobileBg ? 11 : Math.min(30, Math.max(16, Math.floor(W / 52)));
      petals = [];
      for (var i = 0; i < count; i++) petals.push(makePetal(true));
    }
    function drawPetal(p, t) {
      var x = p.x + Math.sin(t / 1600 + p.phase) * p.sway * 0.4;
      bctx.save();
      bctx.translate(x, p.y);
      bctx.rotate(p.rot + Math.sin(t / 1400 + p.phase) * 0.5);
      var flip = Math.abs(Math.sin(t / 900 + p.phase));
      bctx.scale(0.35 + flip * 0.65, 1);
      bctx.beginPath();
      if (p.leaf) {
        bctx.moveTo(0, -p.s * 1.5);
        bctx.quadraticCurveTo(p.s * 0.55, 0, 0, p.s * 1.5);
        bctx.quadraticCurveTo(-p.s * 0.55, 0, 0, -p.s * 1.5);
        bctx.fillStyle = "rgba(127, 201, 143, 0.38)";
      } else {
        /* 桜の花びら: ふっくら丸く、先端に小さな切れ込み（ノッチ）のある輪郭 */
        var s = p.s;
        bctx.moveTo(-s * 0.46, -s * 0.88);
        bctx.quadraticCurveTo(-s * 0.20, -s * 0.58, 0, -s * 0.52);
        bctx.quadraticCurveTo(s * 0.20, -s * 0.58, s * 0.46, -s * 0.88);
        bctx.bezierCurveTo(s * 1.02, -s * 0.30, s * 0.82, s * 0.48, 0, s);
        bctx.bezierCurveTo(-s * 0.82, s * 0.48, -s * 1.02, -s * 0.30, -s * 0.46, -s * 0.88);
        bctx.closePath();
        bctx.fillStyle = p.hue < 0.45 ? "rgba(255, 122, 165, 0.6)" : (p.hue < 0.8 ? "rgba(255, 158, 187, 0.62)" : "rgba(255, 183, 203, 0.65)");
      }
      bctx.fill();
      bctx.restore();
    }
    function bgLoop(t) {
      bctx.clearRect(0, 0, W, H);
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i];
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > H + 40) petals[i] = makePetal(false);
        else drawPetal(p, t);
      }
      bgRaf = requestAnimationFrame(bgLoop);
    }
    sizeCanvas();
    initPetals();
    bgRaf = requestAnimationFrame(bgLoop);
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { sizeCanvas(); initPetals(); }, 200);
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (bgRaf) cancelAnimationFrame(bgRaf); bgRaf = null; }
      else if (!bgRaf) bgRaf = requestAnimationFrame(bgLoop);
    });
  }

  /* ---------- カーソルトレイル: キラキラ＋小さな桜の花びら ---------- */
  if (fxLayer && !reduced && window.matchMedia("(pointer: fine)").matches && document.body.animate) {
    var lastTrail = 0, trailCount = 0;
    document.addEventListener("mousemove", function (e) {
      var now = performance.now();
      if (now - lastTrail < 45 || trailCount > 26) return;
      lastTrail = now;
      trailCount++;
      var isPetal = trailCount % 3 !== 0;
      var el = document.createElement("span");
      el.className = isPetal ? "fx-petal" : "fx-spark";
      el.style.left = e.clientX + "px";
      el.style.top = e.clientY + "px";
      fxLayer.appendChild(el);
      var dx = (Math.random() - 0.5) * 56;
      var dy = 18 + Math.random() * 42;
      var rot = (Math.random() * 220 - 110) + "deg";
      var anim = el.animate([
        { transform: "translate(-50%,-50%) rotate(0deg) scale(0.5)", opacity: 0 },
        { transform: "translate(calc(-50% + " + dx * 0.4 + "px), calc(-50% + " + dy * 0.4 + "px)) rotate(" + rot + ") scale(1)", opacity: 0.95, offset: 0.3 },
        { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px)) rotate(" + rot + ") scale(0.55)", opacity: 0 }
      ], { duration: 1150 + Math.random() * 550, easing: "ease-out" });
      anim.onfinish = function () { el.remove(); trailCount--; };
    }, { passive: true });
  }
})();
