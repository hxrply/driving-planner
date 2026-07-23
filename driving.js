/* Driving Test Planner — a private, on-device planner.
 * No network calls, no scraping: everything lives in localStorage on this
 * browser. The only outbound action is a plain link to the official GOV.UK
 * service, which the user opens and operates themselves. */
(function () {
  "use strict";

  var KEY = "dtPlanner.v1";
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  var state = load();

  function blank() {
    return {
      name: "", licence: "", ref: "", current: "",
      centres: [], earliest: "", latest: "", days: [],
      log: []
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var s = JSON.parse(raw);
      var b = blank();
      // merge so missing keys from older versions get defaults
      for (var k in b) if (!(k in s)) s[k] = b[k];
      return s;
    } catch (e) {
      return blank();
    }
  }

  var saveTimer = null;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    var flag = $("savedFlag");
    if (flag) {
      flag.textContent = "Saved ✓";
      flag.classList.add("flash");
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        flag.textContent = "Saved on this device";
        flag.classList.remove("flash");
      }, 1200);
    }
  }

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ── Text / date fields ── */
  function bindField(id, key) {
    var el = $(id);
    if (!el) return;
    el.value = state[key] || "";
    el.addEventListener("input", function () {
      state[key] = el.value;
      save();
    });
  }

  /* ── Test centres ── */
  function renderCentres() {
    var wrap = $("centreChips");
    wrap.innerHTML = "";
    if (!state.centres.length) {
      wrap.innerHTML = '<span class="dt-chips-empty">No centres added yet.</span>';
      return;
    }
    state.centres.forEach(function (name, i) {
      var chip = document.createElement("span");
      chip.className = "dt-chip";
      chip.innerHTML = esc(name) + ' <button aria-label="Remove">×</button>';
      chip.querySelector("button").addEventListener("click", function () {
        state.centres.splice(i, 1);
        save();
        renderCentres();
      });
      wrap.appendChild(chip);
    });
  }

  function addCentre() {
    var input = $("fCentre");
    var v = input.value.trim();
    if (!v) return;
    state.centres.push(v);
    input.value = "";
    save();
    renderCentres();
    input.focus();
  }

  /* ── Day toggles ── */
  function renderDays() {
    var wrap = $("dayToggles");
    wrap.innerHTML = "";
    DAYS.forEach(function (d) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dt-day" + (state.days.indexOf(d) !== -1 ? " on" : "");
      btn.textContent = d;
      btn.addEventListener("click", function () {
        var idx = state.days.indexOf(d);
        if (idx === -1) state.days.push(d); else state.days.splice(idx, 1);
        save();
        renderDays();
      });
      wrap.appendChild(btn);
    });
  }

  /* ── Check log ── */
  var RESULT_LABEL = {
    none: "Nothing available",
    found: "Found an earlier slot",
    booked: "Booked a new date"
  };

  function fmtTime(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" }) +
      " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }

  function renderLog() {
    var list = $("logList");
    list.innerHTML = "";
    if (!state.log.length) {
      list.innerHTML = '<div class="dt-log-empty">No checks logged yet. Log one after each visit to spot the best times.</div>';
    } else {
      state.log.forEach(function (entry, i) {
        var row = document.createElement("div");
        row.className = "dt-log-item r-" + entry.result;
        var label = RESULT_LABEL[entry.result] || entry.result;
        var text = entry.note ? label + " — " + entry.note : label;
        row.innerHTML =
          '<span class="li-dot"></span>' +
          '<span class="li-time">' + esc(fmtTime(entry.ts)) + '</span>' +
          '<span class="li-text">' + esc(text) + '</span>' +
          '<button class="li-del" aria-label="Delete">×</button>';
        row.querySelector(".li-del").addEventListener("click", function () {
          state.log.splice(i, 1);
          save();
          renderLog();
        });
        list.appendChild(row);
      });
    }
    // stats
    var total = state.log.length;
    var found = state.log.filter(function (e) { return e.result !== "none"; }).length;
    $("logStats").innerHTML = "<b>" + total + "</b> check" + (total === 1 ? "" : "s") +
      " · <b>" + found + "</b> with a slot";
  }

  function addLog() {
    state.log.unshift({
      ts: Date.now(),
      result: $("logResult").value,
      note: $("logNote").value.trim()
    });
    $("logNote").value = "";
    save();
    renderLog();
  }

  /* ── Init ── */
  function init() {
    bindField("fName", "name");
    bindField("fLicence", "licence");
    bindField("fRef", "ref");
    bindField("fCurrent", "current");
    bindField("fEarliest", "earliest");
    bindField("fLatest", "latest");

    $("addCentreBtn").addEventListener("click", addCentre);
    $("fCentre").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addCentre(); }
    });

    $("addLogBtn").addEventListener("click", addLog);
    $("logNote").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); addLog(); }
    });

    $("clearBtn").addEventListener("click", function () {
      if (!confirm("Erase all saved details and your check log from this browser? This can't be undone.")) return;
      state = blank();
      try { localStorage.removeItem(KEY); } catch (e) {}
      // repaint everything
      bindField("fName", "name"); bindField("fLicence", "licence");
      bindField("fRef", "ref"); bindField("fCurrent", "current");
      bindField("fEarliest", "earliest"); bindField("fLatest", "latest");
      renderCentres(); renderDays(); renderLog();
    });

    renderCentres();
    renderDays();
    renderLog();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
