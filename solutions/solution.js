/*
  솔루션 소개 페이지 공용 스크립트. 홈페이지(hms-home.html)의 같은 일을 하는 부분을 옮겼다.

    1) 밝게 · 어둡게 고르기 — 홈페이지와 같은 이름(hms-theme)으로 적어 두어 서로 이어진다.
    2) 첫 화면 바탕의 필지 그림 — 홈페이지와 같은 씨앗이라 같은 그림이 나온다.
    3) 내려받기 단추를 누른 횟수 세기 — 홈페이지와 같은 키(center-setup · guide-*)로 보내
       홈페이지 숫자에 합쳐진다. 누를 때만 보내고, 페이지를 열었다는 것은 보내지 않는다.
    4) 사용 후기 — 서버의 공개 후기를 받아 '사용 후기' 칸에 그리고, [후기 쓰기] 창을 연다.
       후기 글은 페이지에 굽지 않는다(정본: docs/설계/사용후기-서버.md 10-6).

  페이지를 그리는 데 이 파일이 꼭 있어야 하지는 않다. 못 받아도 글과 링크는 그대로 보인다.
*/
(function () {
  /* 0) Solution Center 의 [홈페이지에서 쓰기] 가 연 링크에는 주소 끝에 쓰기 열쇠(#review=…)가 붙어 온다.
     다른 무엇보다 먼저 주소창에서 지운다. 남겨 두면 주소를 복사해 보내거나 화면을 찍을 때 열쇠가
     함께 나간다. 열쇠는 이 변수에만 두고 브라우저 저장소(localStorage 등)에는 넣지 않는다 —
     새로 고치면 사라지므로 Solution Center 에서 다시 열면 된다. 쓰는 곳은 아래 4). */
  var reviewKey = null;
  (function () {
    var h = location.hash || "";
    if (h.indexOf("#review=") !== 0) return;
    reviewKey = h.slice(8);
    try { history.replaceState(null, "", location.pathname + location.search); }
    catch (e) { try { location.hash = ""; } catch (e2) { } }
  })();

  /* 1) 밝게 · 어둡게.
     아무것도 고르지 않으면 시스템 설정을 따른다. 고른 값은 <head> 의 한 줄이 그리기 전에
     이미 붙여 두었다(깜빡임 방지). 여기서는 단추를 잇고 눌린 모양만 맞춘다. */
  var KEY = "hms-theme";
  var root = document.documentElement;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-theme-set]"));

  function apply(mode) {
    if (mode === "light" || mode === "dark") root.setAttribute("data-theme", mode);
    else root.removeAttribute("data-theme");
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-set") === mode));
    });
    if (window.hmsRedrawPlots) window.hmsRedrawPlots();
  }

  var saved = "system";
  try { saved = localStorage.getItem(KEY) || "system"; } catch (e) { }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var mode = b.getAttribute("data-theme-set");
      try { localStorage.setItem(KEY, mode); } catch (e) { }
      apply(mode);
    });
  });

  /* 2) 필지 그림. 홈페이지와 같은 방법 · 같은 씨앗이다. */
  (function () {
    var cv = document.getElementById("plots");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function line() {
      return getComputedStyle(document.documentElement).getPropertyValue("--grid").trim() || "#DCE3ED";
    }
    function draw() {
      var dpr = window.devicePixelRatio || 1;
      var w = cv.clientWidth, h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = line();
      ctx.lineWidth = 1;
      var seed = 20260827;
      function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
      var cell = 108;
      var cols = Math.ceil(w / cell) + 1, rows = Math.ceil(h / cell) + 1;
      var pts = [];
      for (var r = 0; r <= rows; r++) {
        pts[r] = [];
        for (var c = 0; c <= cols; c++) {
          pts[r][c] = { x: c * cell + (rnd() - .5) * cell * .5, y: r * cell + (rnd() - .5) * cell * .5 };
        }
      }
      for (var r2 = 0; r2 < rows; r2++) {
        for (var c2 = 0; c2 < cols; c2++) {
          var a = pts[r2][c2], b = pts[r2][c2 + 1], d = pts[r2 + 1][c2 + 1], e = pts[r2 + 1][c2];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y); ctx.lineTo(e.x, e.y);
          ctx.closePath(); ctx.stroke();
          if (rnd() > .68) {
            ctx.beginPath();
            ctx.moveTo((a.x + e.x) / 2, (a.y + e.y) / 2);
            ctx.lineTo((b.x + d.x) / 2, (b.y + d.y) / 2);
            ctx.stroke();
          }
        }
      }
    }
    window.hmsRedrawPlots = draw;
    draw();
    var timer;
    window.addEventListener("resize", function () {
      if (reduce) return;
      clearTimeout(timer); timer = setTimeout(draw, 160);
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      if (mq.addEventListener) mq.addEventListener("change", draw);
    }
  })();

  apply(saved);

  /* 3) 내려받기 세기. 파일은 GitHub 에서 그대로 받아 가고, 여기서는 '한 번 눌렸다' 만
     알린다. 서버가 멈춰 있어도 내려받기는 된다 — 숫자만 놓친다. text/plain 으로 보내는
     까닭은 홈페이지 스크립트의 주석에 있다(sendBeacon 은 사전 확인 요청을 못 한다). */
  var HIT = "https://novxbimaerfjszsxejlt.supabase.co/functions/v1/hms-catalog/api/download-hit";
  function tell(key) {
    var body = JSON.stringify({ file: key });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(HIT, new Blob([body], { type: "text/plain;charset=UTF-8" }));
      } else if (window.fetch) {
        fetch(HIT, { method: "POST", body: body, keepalive: true, mode: "no-cors",
                     headers: { "Content-Type": "text/plain;charset=UTF-8" } });
      }
    } catch (err) { /* 못 세도 화면은 그대로 돈다 */ }
  }
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("[data-dl]") : null;
    if (a) tell(a.getAttribute("data-dl"));
  }, true);

  /* 4) 사용 후기 (정본: docs/설계/사용후기-서버.md 7장 · 10-6).

     어디서 받나 — 내려받기 세기와 같은 서버의 hms-api. 열쇠 · 비밀값은 이 페이지에 없다.
     언제 받나 — 후기 칸이 화면 가까이 올 때 한 번(홈페이지 '만든 사람 소개' 와 같은 방식).
       서버가 5분 동안 다시 쓰라고 알려 주므로 곧 다시 열어도 서버를 또 부르지 않는다.
     어떻게 그리나 — 받은 글은 모두 글자로만 넣는다(textContent). innerHTML 을 쓰지 않으므로
       누가 글에 스크립트를 적어도 그대로 글자로 보일 뿐이다.
     쓰기 — [후기 쓰기] 는 서버의 쓰기 스위치가 켜져 있을 때만 보인다. 본인 확인은 두 길이다.
       ① 아이디 · 비밀번호(일반 사용자)  ② Solution Center 의 [홈페이지에서 쓰기] 가 연 링크(위 0).
       어느 쪽이든 확인되면 서버가 30분짜리 1회용 열쇠를 주고, 이 페이지는 그것을 변수에만 둔다.
       비밀번호는 보낸 뒤 곧바로 칸에서 지운다.
     이름 비공개 — 쓰기 칸의 확인란. 켜면 서버가 '졸린 수달' 같은 닉네임을 지어 가린 이름 대신 보인다
       (설계 5-5-1). 처음 열 때는 내 후기의 nickname 값으로 채운다.
     보내는 몸통은 text/plain 의 JSON 이다. 브라우저가 미리 묻기(OPTIONS)를 하지 않아 호출이 반으로 준다.
     글자 수는 서버와 같은 셈법(보이지 않는 글자를 지우고 코드포인트로 센다)으로 센다 — 이모지 하나가
     두 글자로 세어지면 서버가 받는 글을 여기서 '너무 길다' 고 막게 된다. */
  (function () {
    var slot = document.getElementById("reviews");
    var API = "https://novxbimaerfjszsxejlt.supabase.co/functions/v1/hms-api/api/reviews";
    /* 소개 페이지 → 솔루션 코드. 서버 hms_programs.homepage_path(scripts/reviews.sql)와 똑같아야 한다. */
    var PAGES = {
      "cad-coord-trans": "CAD_COORD_TRANS",
      "cadastral-map": "CADASTRAL_MAP_BUILDER",
      "dxf-merge": "DXF_MERGER",
      "building-register": "BUILDING_REGISTER",
      "realty-price": "REALTYPRICE_COLLECTOR",
      "thematic-attribute": "THEMATIC_ATTRIBUTE",
      "ppt-image": "PPT_IMAGE_PLACER",
      "vworld-download": "VWORLD_DOWNLOADER",
      "geocoder": "GEOCODER",
      "land-schedule": "LAND_SCHEDULE_BUILDER"
    };
    var BODY_MIN = 10, BODY_MAX = 1000, PAGE = 5;
    var KEY_SHAPE = /^[A-Za-z0-9_-]{43}$/;
    /* 서버 tidyText 와 같은 글자들(방향 바꾸기 · 폭 없는 공백 등). */
    var INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
    var MSG = {
      net: "서버에 닿지 못했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
      fail: "후기를 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.",
      load: "지금은 후기를 불러오지 못했습니다.",
      empty: "아직 후기가 없습니다. 써 보셨다면 첫 후기를 남겨 주세요.",
      loginFormat: "아이디와 숫자 6자리 비밀번호를 입력해 주세요.",
      gone: "링크가 만료되었거나 이미 사용했습니다. Solution Center 에서 [홈페이지에서 쓰기] 를 다시 누르시거나, 아이디로 다시 확인해 주세요.",
      expired: "확인한 지 30분이 지났습니다. 다시 확인해 주세요.",
      kept: "쓰던 글은 그대로 남아 있습니다.",
      /* 서버의 Pending 문장('이 칸에서 결과를…')은 센터 상세 창을 두고 한 말이라 다 보냄 화면에서는 이것을 쓴다. */
      done: "검수 중입니다. 결과는 Solution Center › 이 솔루션 상세 보기 › 사용 후기에서 보실 수 있습니다. 이 페이지의 [후기 쓰기]로 다시 확인하셔도 됩니다.",
      rating: "별점을 1개에서 5개 사이로 골라 주세요.",
      short: "후기를 10자 이상 적어 주세요.",
      long: "후기가 너무 깁니다. 1,000자 이내로 적어 주세요.",
      same: "바뀐 내용이 없습니다."
    };
    /* 서버가 안내 문구를 보내지 않았을 때(옛 서버)만 쓴다. 서버 guideFor() 와 같은 말이다. */
    var GUIDE = [
      "별점과 함께 써 보신 느낌을 10자 이상 적어 주세요.",
      "실제 지번·사업지·회사명·연락처는 적지 말아 주세요.",
      "검수 뒤에 공개됩니다. 이름은 김*수처럼 가려서 보이며, 완전 비공개로도 가능합니다.",
      "광고, 욕설, 개인정보, 실무 자료, 솔루션과 관계없는 글은 공개하지 않습니다."
    ];
    /* 이 사람 · 이 솔루션은 지금 쓸 수 없다는 답. 다시 눌러도 같으므로 열쇠를 버리고 까닭만 알린다. */
    var GATE = { sign_in: 1, restricted: 1, device: 1, tester_only: 1, program_closed: 1,
                 no_permission: 1, not_used: 1, not_found: 1, bad_program: 1 };

    var programId = PAGES[pageSlug()] || "";
    if (!slot || !programId || !window.fetch || !window.JSON || !window.Promise || !Array.isArray) return;
    var pageName = (document.querySelector("h1") || {}).textContent || "";

    /* ── 작은 도우미 ── */
    function el(tag, attrs, kids) {
      var n = document.createElement(tag);
      for (var k in attrs || {}) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
      }
      add(n, kids);
      return n;
    }
    function add(n, kids) {
      if (kids === null || kids === undefined) return;
      (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
        if (c === null || c === undefined || c === false) return;
        n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
    function str(v) { return typeof v === "string" ? v : ""; }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function say(node, text) { node.textContent = text || ""; node.hidden = !text; }
    function later(fn) { setTimeout(fn, 0); }
    /* 이 페이지에서 흐른 시간(밀리초). PC 시계를 고쳐도 건너뛰거나 되돌지 않는다. */
    function tick() { return window.performance && typeof performance.now === "function" ? performance.now() : Date.now(); }

    function pageSlug() {
      var p = (location.pathname || "").replace(/\/+$/, "");
      var last = p.slice(p.lastIndexOf("/") + 1);
      try { last = decodeURIComponent(last); } catch (e) { }
      return last.replace(/\.html?$/i, "").toLowerCase();
    }
    function pageFor(id) {
      for (var k in PAGES) if (Object.prototype.hasOwnProperty.call(PAGES, k) && PAGES[k] === id) return k + ".html";
      return "";
    }

    /* 서버 tidyText 와 같은 다듬기. 짝 잃은 반쪽 글자는 서버처럼 지운다(브라우저는 그것을 그대로 보낸다). */
    function tidy(s) {
      if (typeof s !== "string") return "";
      var out = "";
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c >= 0xD800 && c <= 0xDBFF) {
          var d = s.charCodeAt(i + 1);
          if (d >= 0xDC00 && d <= 0xDFFF) { out += s.charAt(i) + s.charAt(i + 1); i++; }
          continue;
        }
        if (c >= 0xDC00 && c <= 0xDFFF) continue;
        out += s.charAt(i);
      }
      return out.replace(/\r\n?/g, "\n").replace(INVISIBLE, "").replace(/\n{3,}/g, "\n\n").trim();
    }
    /* 코드포인트 수. DB 의 char_length 와 같은 셈이다. */
    function count(s) {
      var n = 0;
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c >= 0xD800 && c <= 0xDBFF) {
          var d = s.charCodeAt(i + 1);
          if (d >= 0xDC00 && d <= 0xDFFF) i++;
        }
        n++;
      }
      return n;
    }
    function toRating(v) { var n = Number(v); return n >= 1 && n <= 5 && Math.floor(n) === n ? n : 0; }

    /* 후기 별 그림. 모양은 Solution Center 의 둥근 별(RatingStars.cs 의 Shape)과 같다.
       칠한 별(on)은 파랑, 빈 별은 옅은 파랑으로 채운다 — 색은 solution.css 의 .rv-star 가 정한다.
       꾸밈 그림이라 읽어 주는 프로그램에는 숨기고 Tab 으로도 닿지 않게 한다. 별 수는 바깥의 이름
       (별 5개 중 n개 · n점 · 평균 별점)이 알린다. */
    var SVG_NS = "http://www.w3.org/2000/svg";
    var STAR = "M 22.54,10.07 Q 24.00,7.00 25.46,10.07 L 28.19,15.84 Q 28.88,17.29 30.47,17.49 L 36.80,18.31 Q 40.17,18.75 37.70,21.08 L 33.06,25.47 Q 31.89,26.56 32.19,28.14 L 33.37,34.41 Q 33.99,37.75 31.01,36.12 L 25.40,33.07 Q 24.00,32.30 22.60,33.07 L 16.99,36.12 Q 14.01,37.75 14.63,34.41 L 15.81,28.14 Q 16.11,26.56 14.94,25.47 L 10.30,21.08 Q 7.83,18.75 11.20,18.31 L 17.53,17.49 Q 19.12,17.29 19.81,15.84 Z";
    function star(on, cls) {
      var s = document.createElementNS(SVG_NS, "svg");
      s.setAttribute("viewBox", "7 6 34 33");
      s.setAttribute("class", "rv-star" + (on ? " on" : "") + (cls ? " " + cls : ""));
      s.setAttribute("aria-hidden", "true");
      s.setAttribute("focusable", "false");
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", STAR);
      s.appendChild(p);
      return s;
    }
    function stars(n) {
      var out = [];
      for (var i = 0; i < 5; i++) out.push(star(i < n));
      return out;
    }

    /* 날짜는 한국 시각으로 센다. 서버는 분까지만 보낸다. */
    function dateNode(iso) {
      var t = Date.parse(str(iso));
      if (!isFinite(t)) return null;
      var d = new Date(t + 9 * 3600000);
      var y = d.getUTCFullYear(), m = pad(d.getUTCMonth() + 1), day = pad(d.getUTCDate());
      return el("time", { datetime: y + "-" + m + "-" + day }, y + "." + m + "." + day);
    }
    /* 방문자 PC 시계로 본 시각(시:분). 방문자가 보는 작업 표시줄 시계와 같은 기준이다. */
    function clock(ms) {
      var d = new Date(ms);
      if (!isFinite(d.getTime())) return "";
      try { return d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" }); }
      catch (e) { return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
    }

    /* 서버 부르기. 실패는 서버가 보낸 한국어 한 문장(text/plain)을 그대로 쓰고, 갈라 처리할 코드는
       x-hms-reason 머리글에서 읽는다. 쿠키는 보내지 않는다. */
    function call(method, path, body) {
      var opts = { method: method, credentials: "omit", cache: method === "GET" ? "default" : "no-store" };
      if (body) {
        opts.headers = { "Content-Type": "text/plain;charset=UTF-8" };
        opts.body = JSON.stringify(body);
      }
      var timer = null;
      if (window.AbortController) {
        var ctl = new AbortController();
        opts.signal = ctl.signal;
        timer = setTimeout(function () { ctl.abort(); }, 20000);
      }
      return fetch(API + path, opts).then(function (r) {
        var at = tick(), code = "", date = "";
        try { code = r.headers.get("x-hms-reason") || ""; } catch (e) { }
        /* 서버 시각. 서버가 Date 머리글을 브라우저에 열어 줄 때만 읽힌다(지금은 못 읽음 — 없어도 된다). */
        try { date = r.headers.get("date") || ""; } catch (e) { }
        if (r.ok) {
          return r.json().then(function (d) {
            return { ok: true, status: r.status, data: d && typeof d === "object" ? d : {}, at: at, date: date };
          }, function () { return { ok: false, status: r.status, code: "", message: MSG.fail }; });
        }
        return r.text().then(function (t) {
          var type = (r.headers.get("content-type") || "").toLowerCase();
          t = str(t).trim();
          /* 서버의 거절 문장만 그대로 보인다. 중간 장비가 끼워 넣은 영어 · HTML 쪽은 보이지 않는다. */
          var readable = type.indexOf("text/plain") === 0 && t.length > 0 && t.length <= 600 && /[가-힣]/.test(t);
          return { ok: false, status: r.status, code: code, message: readable ? t : MSG.fail };
        });
      }).then(null, function () {
        return { ok: false, status: 0, code: "", message: MSG.net };
      }).then(function (res) { clearTimeout(timer); return res; });
    }

    /* ── 후기 칸 ── */
    var sum = el("p", { "class": "rv-sum", hidden: "" });
    var writeBtn = el("button", { type: "button", "class": "ghost rv-write", "aria-haspopup": "dialog", hidden: "" }, "후기 쓰기");
    var bar = el("div", { "class": "rv-bar", hidden: "" }, [sum, writeBtn]);
    var list = el("ul", { "class": "rv-list" });
    var note = el("p", { "class": "rv-note" }, "후기를 불러오는 중입니다.");
    var retry = el("button", { type: "button", "class": "ghost rv-retry", hidden: "" }, "다시 불러오기");
    var more = el("button", { type: "button", "class": "ghost rv-more", hidden: "" }, "더 보기");
    var live = el("p", { "class": "rv-sr", "aria-live": "polite" });
    slot.className = "rv";
    slot.setAttribute("aria-labelledby", "rv-title");
    slot.appendChild(el("div", { "class": "wrap" }, [
      el("div", { "class": "head" }, [
        el("h2", { id: "rv-title" }, "사용 후기"),
        el("p", null, "Solution Center 에서 이 솔루션을 설치해 써 보신 분들이 남긴 후기입니다. 검수한 뒤에 공개합니다.")
      ]),
      bar, list, note,
      el("div", { "class": "rv-more-line" }, [retry, more]),
      live
    ]));
    slot.hidden = false;

    var shown = { asked: false, busy: false, first: true, next: null, open: false, redo: false };

    function showWriteButton() {
      writeBtn.hidden = !(shown.open || key);
      bar.hidden = sum.hidden && writeBtn.hidden;
    }

    function summary(n, avg) {
      clear(sum);
      if (!n) { sum.hidden = true; return; }
      if (avg !== null) {
        add(sum, el("span", { "class": "rv-avg" }, [
          star(true, "rv-avg-star"),
          el("span", { "class": "rv-sr" }, "평균 별점 "),
          avg.toFixed(1),
          el("span", { "class": "rv-sr" }, "점")
        ]));
      }
      add(sum, el("span", { "class": "rv-total" }, "후기 " + fmt(n) + "편"));
      sum.hidden = false;
    }

    function reply(box, r) {
      clear(box);
      var body = r && typeof r === "object" ? str(r.body) : "";
      box.hidden = !body;
      if (!body) return;
      add(box, [
        el("p", { "class": "rv-reply-head" }, [el("b", null, "HMS 답변"), dateNode(r.repliedAtUtc)]),
        el("p", { "class": "rv-reply-body" }, body)
      ]);
    }

    function item(r) {
      var n = toRating(r.rating);
      var box = el("div", { "class": "rv-reply" });
      reply(box, r.reply);
      return el("li", { "class": "rv-item" }, [
        el("p", { "class": "rv-meta" }, [
          el("span", { "class": "rv-stars", role: "img", "aria-label": "별 5개 중 " + n + "개" }, stars(n)),
          el("span", { "class": "rv-name" }, str(r.name) || "HMS 사용자"),
          dateNode(r.writtenAtUtc)
        ]),
        el("p", { "class": "rv-body" }, str(r.body)),
        box
      ]);
    }

    function load() {
      if (shown.busy) return;
      shown.busy = true;
      shown.asked = true;
      var first = shown.first;
      retry.hidden = true;
      more.disabled = true;
      if (first) say(note, "후기를 불러오는 중입니다.");
      var q = "?programId=" + encodeURIComponent(programId) + "&limit=" + PAGE
            + (shown.next ? "&next=" + encodeURIComponent(shown.next) : "");
      call("GET", q).then(function (res) {
        shown.busy = false;
        more.disabled = false;
        if (!res.ok) {
          /* 이 솔루션의 후기가 없는 서버(시험 중 · 창구가 아직 없음)면 칸을 통째로 감춘다. */
          if (first && res.status === 404) { slot.hidden = true; return; }
          /* 다음 쪽 표시가 낡았으면(서버 열쇠가 바뀜) 처음부터 한 번 다시 받는다. */
          if (res.code === "bad_cursor" && !shown.redo) {
            shown.redo = true; shown.first = true; shown.next = null; clear(list); more.hidden = true;
            load();
            return;
          }
          say(note, first ? MSG.load : res.message);
          retry.hidden = false;
          return;
        }
        var d = res.data;
        var items = Array.isArray(d.items) ? d.items : [];
        if (first) {
          shown.first = false;
          shown.open = d.writeOpen === true;
          var n = Math.max(0, Math.floor(Number(d.count) || 0));
          /* 공개된 후기가 없고 지금은 받지도 않으면 칸을 통째로 감춘다. 남길 길이 없는데 첫 후기를
             권하지 않게(쓰기 스위치를 켜기 전 · 잠시 끈 동안). 링크로 열쇠를 든 분은 그대로 둔다. */
          if (!n && !items.length && !shown.open && !key) { slot.hidden = true; return; }
          var avg = typeof d.ratingAvg === "number" && isFinite(d.ratingAvg) ? d.ratingAvg : null;
          summary(n, avg);
          showWriteButton();
        }
        items.forEach(function (r) { if (r && typeof r === "object") list.appendChild(item(r)); });
        shown.next = typeof d.next === "string" && d.next ? d.next : null;
        more.hidden = !shown.next;
        if (!list.firstChild) say(note, MSG.empty); else say(note, "");
        if (!first && items.length) live.textContent = "후기 " + items.length + "편을 더 불러왔습니다.";
      });
    }
    retry.addEventListener("click", load);
    more.addEventListener("click", load);
    writeBtn.addEventListener("click", function () { startWrite(); });

    /* 칸이 화면 가까이 오면 한 번 받는다. 이를 모르는 옛 브라우저는 다 그린 뒤에 받는다. */
    if ("IntersectionObserver" in window) {
      var watch = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        watch.disconnect();
        if (!shown.asked) load();
      }, { rootMargin: "300px 0px" });
      watch.observe(slot);
    } else if (document.readyState === "complete") {
      load();
    } else {
      window.addEventListener("load", function () { if (!shown.asked) load(); });
    }

    /* ── 쓰기 창 ──
       <dialog> 로 연다. 열려 있는 동안 뒤쪽을 누를 수 없고, Esc 로 닫힌다. Tab 은 창 안에서만 돈다.
       바깥(흐린 뒷면)을 눌러도 닫지 않는다 — 쓰던 글이 한 번의 헛손질로 사라지지 않게. */
    var key = null;        // 쓰기 열쇠(30분 · 1회). 이 변수에만 둔다.
    var keyInfo = null;    // 마지막 확인 응답(name · mine · guide · expiresAtUtc · programName)
    var keyEnd = 0;        // 열쇠가 끝나는 때(tick() 기준). 0 이면 아직 모름 — 아래 keyEndFrom
    var dirty = false;     // 쓰기 칸을 손으로 고쳤는가(다시 확인해도 쓰던 글을 덮지 않게)
    var hold = false;      // 기다리는 사이 창을 닫았으면 답이 와도 창을 다시 열지 않는다
    var dlg = null, ui = {}, opener = null, native = false;

    function build() {
      if (dlg) return;
      ui.title = el("h2", { id: "rv-dlg-title" }, "후기 쓰기");
      ui.sub = el("p", { "class": "rv-dlg-sub" }, pageName);
      ui.alert = el("p", { "class": "rv-alert", role: "alert", hidden: "" });

      /* 확인 — 두 길 */
      ui.id = el("input", { id: "rv-id", name: "username", type: "text", autocomplete: "username",
        autocapitalize: "none", spellcheck: "false", maxlength: "24" });
      ui.pin = el("input", { id: "rv-pin", name: "password", type: "password", inputmode: "numeric",
        autocomplete: "current-password", maxlength: "6", "aria-describedby": "rv-pin-hint" });
      ui.loginErr = el("p", { "class": "rv-err", role: "alert", hidden: "" });
      ui.loginBtn = el("button", { type: "submit", "class": "rv-primary" }, "확인");
      ui.login = el("form", { "class": "rv-form", novalidate: "" }, [
        el("label", { "class": "rv-label", "for": "rv-id" }, "아이디"), ui.id,
        el("label", { "class": "rv-label", "for": "rv-pin" }, "비밀번호"), ui.pin,
        el("p", { "class": "rv-hint", id: "rv-pin-hint" }, "숫자 6자리입니다. 다섯 번 틀리면 15분 동안 잠깁니다."),
        ui.loginErr,
        el("div", { "class": "rv-acts" }, ui.loginBtn)
      ]);
      ui.verify = el("div", { "class": "rv-view", hidden: "" }, [
        el("p", { "class": "rv-lead" }, "후기는 Solution Center 에서 이 솔루션을 설치해 써 보신 분이 남길 수 있습니다. 먼저 본인 확인을 해 주세요."),
        el("div", { "class": "rv-way" }, [
          el("h3", null, "아이디가 있으신 분"),
          el("p", { "class": "rv-hint" }, "Solution Center 에 로그인할 때 쓰시는 아이디와 비밀번호를 넣어 주세요."),
          ui.login
        ]),
        el("div", { "class": "rv-way" }, [
          el("h3", null, "아이디가 없으시거나 비밀번호가 기억나지 않으시면"),
          el("p", { "class": "rv-hint" }, "Solution Center 에서 아래 차례로 눌러 주세요. 이 페이지가 확인된 채로 열립니다."),
          el("p", { "class": "rv-path" }, "Solution Center › 이 솔루션 상세 보기 › 사용 후기 › [홈페이지에서 쓰기]"),
          el("p", { "class": "rv-hint" }, "그 링크는 30분 동안 한 번 쓸 수 있습니다.")
        ])
      ]);

      /* 쓰기 */
      ui.until = el("p", { "class": "rv-lead" });
      ui.mineDate = el("span", { "class": "rv-mine-date" });
      ui.mineStatus = el("p", { "class": "rv-status" });
      ui.mineName = el("p", { "class": "rv-mine-name", id: "rv-mine-name", hidden: "" });
      ui.mineReply = el("div", { "class": "rv-reply", hidden: "" });
      ui.mine = el("div", { "class": "rv-mine", hidden: "" }, [
        el("p", { "class": "rv-mine-head" }, [el("b", null, "내 후기"), ui.mineDate]),
        ui.mineStatus, ui.mineName, ui.mineReply
      ]);
      ui.stars = [];
      ui.row = el("div", { "class": "rv-rate-row" });
      for (var i = 1; i <= 5; i++) {
        var input = el("input", { type: "radio", name: "rv-rating", id: "rv-r" + i, value: String(i) });
        var label = el("label", { "for": "rv-r" + i, title: i + "점" }, [star(false), el("span", { "class": "rv-sr" }, i + "점")]);
        ui.row.appendChild(input);
        ui.row.appendChild(label);
        ui.stars.push({ input: input, label: label });
      }
      ui.rateText = el("span", { "class": "rv-rate-text", "aria-hidden": "true" });
      ui.text = el("textarea", { id: "rv-text", rows: "7", maxlength: "4000", "aria-describedby": "rv-count rv-guide" });
      ui.count = el("p", { "class": "rv-count", id: "rv-count" });
      ui.guide = el("ul", { "class": "rv-guide", id: "rv-guide" });
      /* 이름 비공개(설계 5-5-1). 지금 보이는 이름은 위 '내 후기' 칸에 있고, 읽어 주는 프로그램에는 확인란 설명으로 함께 읽힌다. */
      ui.nick = el("input", { type: "checkbox", id: "rv-nick", "aria-describedby": "rv-nick-hint rv-mine-name" });
      ui.nickBox = el("div", { "class": "rv-nick" }, [
        el("div", { "class": "rv-nick-row" }, [ui.nick, el("label", { "for": "rv-nick" }, "이름 비공개 (닉네임으로 올리기)")]),
        el("p", { "class": "rv-hint", id: "rv-nick-hint" }, "켜면 '졸린 수달' 같은 닉네임이 자동으로 붙습니다.")
      ]);
      ui.editNote = el("p", { "class": "rv-hint", hidden: "" }, "고쳐 보내시면 검수가 끝날 때까지 공개 목록에서 빠집니다.");
      ui.writeErr = el("p", { "class": "rv-err", role: "alert", hidden: "" });
      ui.send = el("button", { type: "submit", "class": "rv-primary" }, "보내기");
      ui.form = el("form", { "class": "rv-form", novalidate: "" }, [
        el("fieldset", { "class": "rv-rate" }, [el("legend", null, "별점"), ui.row, ui.rateText]),
        el("label", { "class": "rv-label", "for": "rv-text" }, "후기"),
        ui.text, ui.count, ui.nickBox, ui.guide, ui.editNote, ui.writeErr,
        el("div", { "class": "rv-acts" }, [
          ui.send, el("button", { type: "button", "class": "rv-secondary", "data-close": "" }, "닫기")
        ])
      ]);
      ui.write = el("div", { "class": "rv-view", hidden: "" }, [ui.until, ui.mine, ui.form]);

      /* 다 보냄 · 알림 · 기다림 */
      ui.doneMsg = el("p", { "class": "rv-lead" });
      ui.doneStatus = el("p", { "class": "rv-status" });
      ui.doneName = el("p", { "class": "rv-mine-name", hidden: "" });
      ui.doneBtn = el("button", { type: "button", "class": "rv-primary", "data-close": "" }, "닫기");
      ui.done = el("div", { "class": "rv-view", hidden: "" }, [ui.doneMsg, ui.doneStatus, ui.doneName,
        el("div", { "class": "rv-acts" }, ui.doneBtn)]);
      ui.msgText = el("p", { "class": "rv-msg" });
      ui.msgBtn = el("button", { type: "button", "class": "rv-primary", "data-close": "" }, "닫기");
      ui.msg = el("div", { "class": "rv-view", hidden: "" }, [ui.msgText, el("div", { "class": "rv-acts" }, ui.msgBtn)]);
      ui.wait = el("div", { "class": "rv-view", hidden: "" }, el("p", { "class": "rv-lead", role: "status" }, "확인하는 중입니다."));

      ui.x = el("button", { type: "button", "class": "rv-x", "aria-label": "닫기", "data-close": "" }, "×");
      dlg = el("dialog", { "class": "rv-dlg", "aria-labelledby": "rv-dlg-title" }, el("div", { "class": "rv-dlg-in" }, [
        ui.x, ui.title, ui.sub, ui.alert, ui.wait, ui.verify, ui.write, ui.done, ui.msg
      ]));
      document.body.appendChild(dlg);

      dlg.addEventListener("click", function (e) {
        var c = e.target && e.target.closest ? e.target.closest("[data-close]") : null;
        if (c && dlg.contains(c)) close();
      });
      dlg.addEventListener("close", after);
      dlg.addEventListener("keydown", keys);
      ui.login.addEventListener("submit", function (e) { e.preventDefault(); login(); });
      ui.form.addEventListener("submit", function (e) { e.preventDefault(); submit(); });
      /* 고치기 시작하면 앞서 보인 안내(짧음 · 별점 등)는 거둔다. */
      ui.text.addEventListener("input", function () { dirty = true; say(ui.writeErr, ""); counter(); });
      ui.nick.addEventListener("change", function () { dirty = true; say(ui.writeErr, ""); });
      ui.stars.forEach(function (s, idx) {
        s.input.addEventListener("change", function () { dirty = true; say(ui.writeErr, ""); paint(); });
        s.label.addEventListener("mouseenter", function () { paint(idx + 1); });
      });
      ui.row.addEventListener("mouseleave", function () { paint(); });
    }

    function isOpen() { return !!dlg && dlg.hasAttribute("open"); }
    function open() {
      build();
      if (isOpen() || hold) return;
      opener = document.activeElement;
      native = false;
      if (typeof dlg.showModal === "function") {
        try { dlg.showModal(); native = true; } catch (e) { }
      }
      if (!native) {
        /* <dialog> 를 모르는 옛 브라우저: 화면 가운데에 띄워만 둔다(뒤쪽 막기는 못 함). */
        dlg.setAttribute("open", "");
        dlg.setAttribute("role", "dialog");
        dlg.setAttribute("aria-modal", "true");
        dlg.className = "rv-dlg rv-dlg-plain";
      }
    }
    function close() {
      if (!isOpen()) return;
      if (native && typeof dlg.close === "function") dlg.close();
      else { dlg.removeAttribute("open"); after(); }
    }
    function after() {
      ui.pin.value = "";
      var back = opener && opener !== document.body && document.documentElement.contains(opener) ? opener : null;
      if (!back && !writeBtn.hidden) back = writeBtn;
      opener = null;
      if (back && back.focus) { try { back.focus(); } catch (e) { } }
    }
    /* 창 안의 누를 수 있는 것. 감춰진 칸 안의 것은 뺀다. */
    function focusables() {
      return Array.prototype.filter.call(
        dlg.querySelectorAll("button, input, textarea, select, a[href], [tabindex]"),
        function (n) {
          if (n.disabled || n.getAttribute("tabindex") === "-1") return false;
          if (n.type === "radio" && !n.checked && n.name && dlg.querySelector("input[name='" + n.name + "']:checked")) return false;
          for (var p = n; p && p !== dlg; p = p.parentNode) if (p.hidden) return false;
          return true;
        });
    }
    function keys(e) {
      if ((e.key === "Escape" || e.key === "Esc") && !native) { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || !dlg.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !dlg.contains(at))) { e.preventDefault(); first.focus(); }
    }
    function focus(node) { later(function () { if (node && node.focus && isOpen()) { try { node.focus(); } catch (e) { } } }); }

    function view(name, title, sub, alert) {
      build();
      ["wait", "verify", "write", "done", "msg"].forEach(function (v) { ui[v].hidden = v !== name; });
      ui.title.textContent = title || "후기 쓰기";
      ui.sub.textContent = sub || pageName;
      say(ui.alert, alert || "");
      open();
    }
    function showVerify(alert) {
      view("verify", "", "", alert);
      say(ui.loginErr, "");
      focus(ui.id.value ? ui.pin : ui.id);
    }
    function showMsg(text) {
      view("msg");
      ui.msgText.textContent = text || MSG.fail;
      focus(ui.msgBtn);
    }
    function busy(btn, on, label) {
      btn.disabled = on;
      btn.textContent = label;
      if (btn.form) btn.form.setAttribute("aria-busy", on ? "true" : "false");
    }
    function forget() { key = null; keyInfo = null; keyEnd = 0; showWriteButton(); }
    /* 손으로 쓰던 글이 있으면 다시 확인해도 지우지 않는다는 것을 함께 알린다. */
    function kept() { return dirty && ui.text && ui.text.value.trim() ? "\n" + MSG.kept : ""; }

    /* 서버가 거절했을 때. 열쇠가 없어졌거나(ticket_gone) 이 사람이 쓸 수 없는 경우는 열쇠를 버린다. */
    function refused(res) {
      if (res.code === "write_closed") { shown.open = false; forget(); showMsg(res.message); return true; }
      if (res.code === "ticket_gone") { forget(); showVerify(res.message + kept()); return true; }
      if (GATE[res.code]) { forget(); showMsg(res.message); return true; }
      return false;
    }

    /* 열쇠가 끝나는 때. 방문자 PC 의 시계로 서버의 expiresAtUtc 를 직접 재지 않는다 — PC 시계가 30분 넘게
       빠르면 확인하자마자 '지났다' 가 되어 끝내 보낼 수 없다(시간대를 잘못 고른 뒤 시각만 손으로 맞춘 PC 등).
       그래서 답을 받은 순간부터 이 페이지에서 흐른 시간(tick)으로 잰다.
         남은 수명 = expiresAtUtc − 서버 시각(응답의 Date 머리글을 읽을 수 있을 때), 못 읽으면 30분.
       열쇠는 아이디 확인 바로 그때, 또는 센터가 링크를 열기 바로 앞에 만들어지므로 30분으로 잡으면 실제보다
       몇 초 늦게 끝날 뿐이다. 그 몇 초 사이에 보낸 것은 서버가 ticket_gone 으로 거절하고, 쓰던 글은 남는다.
       같은 열쇠를 다시 확인할 때는(창을 닫았다 다시 엶) 처음 잡은 때를 그대로 둔다. */
    var LIFE = 30 * 60000;
    function keyEndFrom(res) {
      var end = Date.parse(str(res.data && res.data.expiresAtUtc)), now = Date.parse(str(res.date));
      var left = isFinite(end) && isFinite(now) ? Math.min(LIFE, end - now) : LIFE;
      return (typeof res.at === "number" ? res.at : tick()) + Math.max(0, left);
    }
    function expired() { return keyEnd > 0 && tick() >= keyEnd; }

    function startWrite() {
      if (key) { check(false); return; }
      showVerify("");
    }

    /* 열쇠 확인. 링크로 열렸을 때와, 열쇠를 든 채 [후기 쓰기] 를 다시 눌렀을 때 부른다.
       열쇠를 쓰지 않고 수명도 늘리지 않는다. */
    function check(fromLink) {
      if (!KEY_SHAPE.test(key || "")) { forget(); showVerify(MSG.gone); return; }
      if (expired()) { var note1 = MSG.expired + kept(); forget(); showVerify(note1); return; }
      view("wait");
      focus(ui.x);
      call("POST", "/web/session", { ticket: key }).then(function (res) {
        hold = !isOpen();
        try { checked(res, fromLink); } finally { hold = false; }
      });
    }
    function checked(res, fromLink) {
      if (res.ok) {
        var d = res.data;
        /* 다른 솔루션의 링크면 그 솔루션 페이지로 옮긴다. 열쇠는 주소에 다시 붙여 넘기고,
           옮겨 간 페이지가 곧바로 지운다(위 0). */
        var other = fromLink && str(d.programId) && d.programId !== programId ? pageFor(d.programId) : "";
        if (other) {
          var k = key;
          key = null;
          location.replace(location.pathname.replace(/[^\/]*\/?$/, "") + other + "#review=" + k);
          return;
        }
        shown.open = true;
        keyInfo = d;
        if (!keyEnd) keyEnd = keyEndFrom(res);
        showWriteButton();
        writeView(d);
        return;
      }
      if (refused(res)) return;
      showMsg(res.message);   // 망 · 서버 오류. 열쇠는 그대로 두어 [후기 쓰기] 로 다시 해 볼 수 있다.
      showWriteButton();
    }

    function login() {
      var id = ui.id.value.trim(), pin = ui.pin.value.trim();
      if (!/^[A-Za-z0-9._-]{4,24}$/.test(id) || !/^\d{6}$/.test(pin)) {
        say(ui.loginErr, MSG.loginFormat);
        focus(/^[A-Za-z0-9._-]{4,24}$/.test(id) ? ui.pin : ui.id);
        return;
      }
      say(ui.loginErr, "");
      say(ui.alert, "");
      busy(ui.loginBtn, true, "확인하는 중…");
      call("POST", "/web/login", { loginId: id, pin: pin, programId: programId }).then(function (res) {
        busy(ui.loginBtn, false, "확인");
        ui.pin.value = "";
        hold = !isOpen();
        try { loggedIn(res); } finally { hold = false; }
      });
    }
    function loggedIn(res) {
      if (res.ok && KEY_SHAPE.test(str(res.data.ticket))) {
        key = res.data.ticket;
        keyInfo = res.data;
        keyEnd = keyEndFrom(res);
        shown.open = true;
        showWriteButton();
        writeView(res.data);
        return;
      }
      if (res.ok) { say(ui.loginErr, MSG.fail); return; }
      if (res.code === "write_closed") { refused(res); return; }
      say(ui.loginErr, res.message);
      focus(res.code === "login_failed" ? ui.pin : ui.loginBtn);
    }

    function rating() {
      for (var i = 0; i < ui.stars.length; i++) if (ui.stars[i].input.checked) return i + 1;
      return 0;
    }
    function setRating(n) {
      ui.stars.forEach(function (s, i) { s.input.checked = i + 1 === n; });
      paint();
    }
    function paint(hover) {
      var n = hover || rating();
      /* 칠하기는 이름표의 on 하나로 한다(별 그림의 색은 solution.css 가 이것을 보고 정한다). */
      ui.stars.forEach(function (s, i) { s.label.className = i < n ? "on" : ""; });
      ui.rateText.textContent = rating() ? rating() + "점" : "별을 눌러 골라 주세요";
    }
    function counter() {
      var n = count(tidy(ui.text.value)), left = BODY_MAX - n;
      ui.count.textContent = n < BODY_MIN ? n + "자 · " + BODY_MIN + "자 이상 적어 주세요."
        : left >= 0 ? "남은 글자 " + fmt(left) + "자"
        : fmt(-left) + "자 넘었습니다. " + fmt(BODY_MAX) + "자 이내로 줄여 주세요.";
      ui.count.setAttribute("data-over", left < 0 ? "true" : "false");
    }
    function firstStar() {
      var n = rating();
      return ui.stars[n ? n - 1 : 0].input;
    }

    function writeView(d) {
      var mine = d.mine && typeof d.mine === "object" ? d.mine : null;
      view("write", mine ? "내 후기 고치기" : "후기 쓰기", str(d.programName));
      /* 끝나는 시각은 이 PC 시계로 '지금 + 남은 시간' 이다. 시계가 틀린 PC 라도 그 PC 의 시계 기준으로 맞다. */
      var until = keyEnd ? clock(Date.now() + (keyEnd - tick())) : "";
      ui.until.textContent = "확인되었습니다." + (until ? " " + until + "까지 이 창에서 보내실 수 있습니다." : "");
      ui.mine.hidden = !mine;
      if (mine) {
        clear(ui.mineDate);
        add(ui.mineDate, dateNode(mine.writtenAtUtc));
        ui.mineStatus.textContent = str(mine.statusText);
        ui.mineStatus.setAttribute("data-status", str(mine.status));
        reply(ui.mineReply, mine.reply);
      }
      say(ui.mineName, mine && str(mine.shownName) ? "지금 보이는 이름: " + str(mine.shownName) : "");
      ui.editNote.hidden = !(mine && mine.status === "Published");
      clear(ui.guide);
      var lines = (Array.isArray(d.guide) ? d.guide : []).filter(function (g) { return typeof g === "string" && g; });
      (lines.length ? lines : GUIDE).forEach(function (g) { ui.guide.appendChild(el("li", null, g)); });
      /* 손으로 고쳐 둔 글이 있으면 그대로 둔다(열쇠가 지나 다시 확인한 경우 등). */
      if (!dirty) {
        setRating(mine ? toRating(mine.rating) : 0);
        ui.text.value = mine ? str(mine.body) : "";
        ui.nick.checked = !!mine && mine.nickname === true;   // 처음이면 꺼짐
      }
      say(ui.writeErr, "");
      counter();
      paint();
      focus(firstStar());
    }

    function submit() {
      if (!key) { showVerify(MSG.gone); return; }
      if (expired()) { var note2 = MSG.expired + kept(); forget(); showVerify(note2); return; }
      var n = rating(), body = tidy(ui.text.value), len = count(body), nick = ui.nick.checked === true;
      var stop = !n ? [MSG.rating, firstStar()] : len < BODY_MIN ? [MSG.short, ui.text]
        : len > BODY_MAX ? [MSG.long, ui.text] : null;
      var mine = keyInfo && keyInfo.mine && typeof keyInfo.mine === "object" ? keyInfo.mine : null;
      /* 이름 비공개를 켜고 끄는 것만 바꿔도 고침이다(설계 5-5-1). */
      if (!stop && mine && toRating(mine.rating) === n && str(mine.body) === body
          && (mine.nickname === true) === nick) stop = [MSG.same, ui.text];
      if (stop) { say(ui.writeErr, stop[0]); focus(stop[1]); return; }
      say(ui.writeErr, "");
      busy(ui.send, true, "보내는 중…");
      call("POST", "/web/submit", { ticket: key, rating: n, body: body, nickname: nick }).then(function (res) {
        busy(ui.send, false, "보내기");
        if (res.ok) {
          var d = res.data, now = d.mine && typeof d.mine === "object" ? d.mine : {};
          forget();
          dirty = false;
          ui.text.value = "";
          ui.nick.checked = false;
          setRating(0);
          view("done", "후기를 보냈습니다");
          ui.doneMsg.textContent = str(d.message) || "검수 뒤 공개됩니다.";
          var pending = !str(now.status) || now.status === "Pending";
          say(ui.doneStatus, pending ? MSG.done : str(now.statusText));
          ui.doneStatus.setAttribute("data-status", str(now.status) || "Pending");
          say(ui.doneName, str(now.shownName) ? "공개될 때 보이는 이름: " + str(now.shownName) : "");
          focus(ui.doneBtn);
          return;
        }
        if (refused(res)) return;
        say(ui.writeErr, res.message);   // 횟수 제한 · 글 검사 · 망 오류 — 쓰던 글은 그대로 둔다
        focus(ui.send);
      });
    }

    /* 링크로 열렸으면 후기 칸으로 내려가 두고 곧바로 열쇠를 확인한다. 창을 닫으면 후기가 바로 보인다. */
    if (reviewKey !== null) {
      key = reviewKey;
      reviewKey = null;
      /* 페이지는 부드럽게 내려가게 해 두었는데, 곧이어 창을 열면 그 움직임이 중간에 멈춘다. 바로 옮긴다. */
      try { slot.scrollIntoView({ block: "start", behavior: "instant" }); }
      catch (e) { try { slot.scrollIntoView(); } catch (e2) { } }
      check(true);
    }
  })();
})();
