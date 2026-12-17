/* =========================================================
   Pawfect – reminder alerts (beep + browser notification)
   Loaded automatically by navbar.js on every logged-in page.

   While any Pawfect page is open, every 20 seconds it checks your
   reminders. When one reaches its date + time (and is not done),
   it beeps, shows a popup banner and a browser notification, once.
   Reminders with no time ring at 9:00 AM on their date.
   ========================================================= */
(function () {
  "use strict";
  if (!window.PawfectApi || !PawfectApi.isLoggedIn()) return;

  var ICON = new URL("Pawfect_Logo.png", document.currentScript.src).href;
  var DEFAULT_TIME = "09:00";
  var CHECK_EVERY_MS = 20000;
  var SEEN_KEY = "pawfect_alerted_reminders";
  var reminders = [];
  var lastFetch = 0;

  function seen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return {}; }
  }
  function markSeen(key) {
    var s = seen(); s[key] = Date.now();
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) { /* ignore */ }
  }

  /* ---------- Sound: three short beeps (no audio file needed) ---------- */
  var audioCtx = null;
  function unlockAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx && AC) audioCtx = new AC();
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    } catch (e) { /* ignore */ }
  }
  // browsers only allow sound after the person has clicked/typed once on the page
  ["click", "keydown", "touchstart"].forEach(function (ev) {
    document.addEventListener(ev, unlockAudio, { passive: true });
  });

  function beep() {
    unlockAudio();
    if (!audioCtx) return;
    for (var i = 0; i < 3; i++) {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var start = audioCtx.currentTime + i * 0.35;
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(start); osc.stop(start + 0.3);
    }
  }

  /* ---------- Browser notification ---------- */
  function askPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }
  ["click", "keydown"].forEach(function (ev) {
    document.addEventListener(ev, askPermission, { once: true });
  });

  function notify(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    try {
      var n = new Notification(title, { body: body, icon: ICON });
      n.onclick = function () { window.focus(); n.close(); };
    } catch (e) { /* some mobile browsers need a service worker; the banner below still shows */ }
  }

  /* ---------- In-page banner (works even if notifications are blocked) ---------- */
  function banner(title, body) {
    var box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;top:16px;right:16px;z-index:99999;max-width:320px;" +
      "background:#fff;border-left:5px solid #d4a017;border-radius:10px;padding:14px 16px;" +
      "box-shadow:0 8px 24px rgba(0,0,0,.2);font-family:Inter,Arial,sans-serif;cursor:pointer;";
    var t = document.createElement("strong"); t.textContent = "🔔 " + title;
    var p = document.createElement("div"); p.textContent = body; p.style.marginTop = "4px";
    box.append(t, p);
    box.addEventListener("click", function () { box.remove(); });
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 30000);
  }

  /* ---------- Checking ---------- */
  function dueDate(r) {
    return new Date(r.remind_date + "T" + ((r.remind_time || DEFAULT_TIME).slice(0, 5)) + ":00");
  }

  function check() {
    var now = new Date();
    var done = seen();
    reminders.forEach(function (r) {
      if (r.is_done || !r.remind_date) return;
      var key = r.id + "@" + r.remind_date + " " + (r.remind_time || "");
      if (done[key]) return;
      var due = dueDate(r);
      // ring once it is due; ignore anything more than 12 hours old (e.g. old overdue ones)
      if (now >= due && now - due < 12 * 3600 * 1000) {
        markSeen(key);
        var title = "Reminder: " + r.name;
        var body = r.details || "It's time!";
        beep(); notify(title, body); banner(title, body);
      }
    });
  }

  async function refresh() {
    try {
      var data = await PawfectApi.request("/reminders", { auth: true });
      reminders = (data && data.items) || [];
      lastFetch = Date.now();
    } catch (e) { /* offline: keep using the last copy */ }
  }

  async function tick() {
    if (Date.now() - lastFetch > 60000) await refresh();   // pick up new/edited reminders each minute
    check();
  }

  tick();
  setInterval(tick, CHECK_EVERY_MS);
})();
