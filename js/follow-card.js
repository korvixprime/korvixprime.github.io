/* Korvix Prime follow card: local avatar, no third-party X widgets. */
(function () {
  "use strict";
  if (window.__kpFollowCard) return;
  window.__kpFollowCard = true;

  var KEY = "kp-follow-card-dismissed";
  var TTL_MS = 7 * 24 * 60 * 60 * 1000;
  var DELAY_MS = 2500;
  var AVATAR = "assets/p7rim3-avatar.jpg";
  var PROFILE = "https://x.com/P7RIM3";
  var FOLLOW = "https://x.com/intent/follow?screen_name=P7RIM3";

  var css = [
    ".kp-follow{position:fixed;z-index:4000;right:16px;bottom:16px;bottom:max(16px,calc(12px + env(safe-area-inset-bottom,0px)));",
    "left:auto;width:min(300px,calc(100vw - 24px));box-sizing:border-box;",
    "padding:14px 14px 14px;border-radius:var(--radius,16px);",
    "background:linear-gradient(180deg,var(--void-3,#0F1828),var(--void-2,#0A1120));",
    "color:var(--text,#E8ECF2);border:1px solid var(--line-strong,rgba(148,170,200,.22));",
    "box-shadow:0 18px 48px -12px rgba(0,0,0,.7),0 0 0 1px rgba(44,180,214,.12);",
    "font-family:var(--font-body,Inter,system-ui,sans-serif);",
    "opacity:0;transform:translateY(12px);pointer-events:none;visibility:hidden;",
    "transition:opacity .28s ease,transform .28s ease,visibility 0s linear .28s}",
    ".kp-follow.is-visible{opacity:1;transform:translateY(0);pointer-events:auto;visibility:visible;",
    "transition:opacity .28s ease,transform .28s ease}",
    ".kp-follow[hidden]{display:none !important}",
    ".kp-follow-close{position:absolute;top:6px;right:6px;width:36px;height:36px;border:0;padding:0;",
    "border-radius:999px;background:transparent;color:var(--text-dim,#6B7486);cursor:pointer;",
    "display:grid;place-items:center}",
    ".kp-follow-close:hover,.kp-follow-close:focus-visible{color:var(--white,#fff);background:rgba(255,255,255,.08)}",
    ".kp-follow-close:focus-visible{outline:2px solid var(--ion-cyan,#2CB4D6);outline-offset:2px}",
    ".kp-follow-profile{display:flex;align-items:center;gap:10px;padding-right:28px;text-decoration:none;color:inherit}",
    ".kp-follow-profile:hover{text-decoration:none;color:inherit}",
    ".kp-follow-avatar{width:48px;height:48px;border-radius:999px;object-fit:cover;flex:none;",
    "background:var(--void-3,#0F1828);border:1px solid var(--line,rgba(148,170,200,.12))}",
    ".kp-follow-id{display:flex;flex-direction:column;gap:1px;min-width:0}",
    ".kp-follow-name-row{display:flex;align-items:center;gap:5px;min-width:0}",
    ".kp-follow-name{font-family:var(--font-display,sans-serif);font-size:0.98rem;font-weight:700;",
    "letter-spacing:-.01em;line-height:1.2;color:var(--white,#fff)}",
    ".kp-follow-verified{flex:none;display:block;color:#1D9BF0}",
    ".kp-follow-handle{font-family:var(--font-mono,ui-monospace,monospace);font-size:0.72rem;",
    "font-weight:500;letter-spacing:.02em;color:var(--text-dim,#6B7486)}",
    ".kp-follow-bio{margin:10px 0 12px;font-size:0.84rem;line-height:1.4;color:var(--text-muted,#9AA3B2)}",
    ".kp-follow-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;",
    "padding:0.7rem 1rem;border-radius:999px;font-family:var(--font-body,Inter,system-ui,sans-serif);",
    "font-size:0.9rem;font-weight:600;line-height:1;text-decoration:none;",
    "background:linear-gradient(180deg,var(--signal-orange-hi,#FF7A2E),var(--signal-orange,#F55702));",
    "color:#fff;border:0;box-sizing:border-box}",
    ".kp-follow-btn:hover,.kp-follow-btn:focus-visible{color:#fff;text-decoration:none;filter:brightness(1.08)}",
    ".kp-follow-btn:focus-visible{outline:2px solid var(--ion-cyan,#2CB4D6);outline-offset:2px}",
    ".kp-follow-btn svg{display:block;flex:none}",
    "@media (max-width:720px){.kp-follow{right:12px;width:min(260px,calc(100vw - 24px));padding:12px;",
    "bottom:max(12px,calc(8px + env(safe-area-inset-bottom,0px)))}",
    ".kp-follow-avatar{width:40px;height:40px}",
    ".kp-follow-name{font-size:0.9rem}",
    ".kp-follow-bio{margin:8px 0 10px;font-size:0.8rem}",
    ".kp-follow-btn{padding:0.6rem 0.9rem;font-size:0.84rem}}",
    "@media (prefers-reduced-motion:reduce){.kp-follow,.kp-follow.is-visible{transition:none;transform:none}}"
  ].join("");

  var html = [
    '<aside id="kp-follow-card" class="kp-follow" role="dialog" aria-labelledby="kp-follow-name" aria-describedby="kp-follow-bio" aria-hidden="true" hidden>',
    '<button type="button" class="kp-follow-close" aria-label="Dismiss follow prompt">',
    '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">',
    '<path d="M2 2l8 8M10 2l-8 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    "</button>",
    '<a class="kp-follow-profile" href="', PROFILE, '" target="_blank" rel="noopener noreferrer">',
    '<img class="kp-follow-avatar" src="', AVATAR, '" width="48" height="48" alt="">',
    '<span class="kp-follow-id"><span class="kp-follow-name-row">',
    '<span id="kp-follow-name" class="kp-follow-name">P7RIM3</span>',
    '<svg class="kp-follow-verified" width="16" height="16" viewBox="0 0 22 22" aria-hidden="true" focusable="false">',
    '<circle cx="11" cy="11" r="11" fill="currentColor"/>',
    '<path d="M9.6 14.85 6.7 11.95l1.05-1.05 1.85 1.85 4.65-4.65 1.05 1.05z" fill="#fff"/>',
    "</svg></span>",
    '<span class="kp-follow-handle">@P7RIM3</span></span></a>',
    '<p id="kp-follow-bio" class="kp-follow-bio">Cybersecurity, AI, big tech, space and science.</p>',
    '<a class="kp-follow-btn" href="', FOLLOW, '" target="_blank" rel="noopener noreferrer">',
    '<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" focusable="false">',
    '<path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.995-9.14L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>',
    "</svg>Follow</a>",
    "</aside>"
  ].join("");

  function lsGet(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
  }
  function paramOn(name) {
    try {
      var v = String(new URLSearchParams(location.search).get(name) || "").toLowerCase();
      return v === "1" || v === "true" || v === "yes";
    } catch (e) { return false; }
  }

  function boot() {
    if (document.getElementById("kp-follow-card")) return;
    var style = document.createElement("style");
    style.setAttribute("data-kp-follow", "");
    style.textContent = css;
    document.head.appendChild(style);
    document.body.insertAdjacentHTML("beforeend", html);

    var card = document.getElementById("kp-follow-card");
    if (!card) return;
    var forced = paramOn("follow");

    function dismissedRecently() {
      if (forced) return false;
      try {
        var t = Number(lsGet(KEY) || 0);
        return t > 0 && (Date.now() - t) < TTL_MS;
      } catch (e) { return false; }
    }

    function show() {
      if (card.classList.contains("is-visible") && !card.hidden) return;
      card.hidden = false;
      try { card.removeAttribute("hidden"); } catch (e) {}
      card.style.removeProperty("display");
      card.setAttribute("aria-hidden", "false");
      try { void card.offsetWidth; } catch (e) {}
      function arm() { card.classList.add("is-visible"); }
      arm();
      try { requestAnimationFrame(function () { requestAnimationFrame(arm); }); } catch (e) {}
    }

    function hide(persist) {
      card.classList.remove("is-visible");
      card.setAttribute("aria-hidden", "true");
      function done(e) {
        if (e && e.target !== card) return;
        card.hidden = true;
        card.removeEventListener("transitionend", done);
      }
      card.addEventListener("transitionend", done);
      setTimeout(done, 320);
      if (persist) lsSet(KEY, String(Date.now()));
    }

    var closeBtn = card.querySelector(".kp-follow-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { hide(true); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && card.classList.contains("is-visible")) hide(true);
    });

    if (dismissedRecently()) return;
    if (forced) { show(); return; }
    setTimeout(show, DELAY_MS);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
