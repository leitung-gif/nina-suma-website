/* Nina Suma. Vier kleine Hilfen, die Seite läuft auch ohne dieses Skript. */
(function () {
  "use strict";

  /* 1. Menü auf schmalen Schirmen */
  var knopf = document.querySelector(".menue-knopf");
  var nav = document.getElementById("nav");
  if (knopf && nav) {
    var zu = function () {
      nav.classList.remove("offen");
      knopf.classList.remove("menue-zu");
      knopf.setAttribute("aria-expanded", "false");
      knopf.textContent = "Menü";
      document.documentElement.style.overflow = "";
    };
    knopf.setAttribute("role", "button");
    knopf.setAttribute("aria-expanded", "false");
    knopf.setAttribute("aria-controls", "nav");
    knopf.addEventListener("keydown", function (ev) {
      if (ev.key === " " || ev.key === "Spacebar") { ev.preventDefault(); knopf.click(); }
    });
    knopf.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (nav.classList.contains("offen")) { zu(); return; }
      nav.classList.add("offen");
      knopf.classList.add("menue-zu");
      knopf.setAttribute("aria-expanded", "true");
      knopf.textContent = "Schliessen";
      document.documentElement.style.overflow = "hidden";
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && nav.classList.contains("offen")) { zu(); knopf.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 1079) { zu(); } });
  }

  /* 2. Vergangene Termine ausblenden. Ohne Skript steht die Liste vom Stand der Seite. */
  var heute = new Date();
  var iso = heute.getFullYear() + "-" + ("0" + (heute.getMonth() + 1)).slice(-2) + "-" + ("0" + heute.getDate()).slice(-2);
  var alt = document.querySelectorAll("[data-tag]");
  for (var i = 0; i < alt.length; i++) {
    if (alt[i].getAttribute("data-tag") < iso) {
      var liste = alt[i].parentNode;
      liste.removeChild(alt[i]);
      if (!liste.children.length) {
        var block = liste.closest("[data-monat]");
        if (block) { block.hidden = true; }
      }
    }
  }
  /* Leerer Zustand: kein Termin mehr in der Zukunft */
  if (alt.length && !document.querySelector("[data-tag]")) {
    var leer = document.querySelector(".agenda__leer");
    if (leer) { leer.hidden = false; }
    var kurz = document.querySelector(".naechste");
    if (kurz) {
      var satz = document.createElement("p");
      satz.textContent = "Im Moment steht kein Termin fest. Neue Daten kommen laufend dazu.";
      kurz.parentNode.replaceChild(satz, kurz);
    }
  }

  /* 3. Feste Aktion auf dem Handy weicht, sobald das Formular oder derselbe Knopf im Inhalt zu sehen ist */
  var leiste = document.querySelector(".leiste");
  if (leiste && "IntersectionObserver" in window) {
    var wort = leiste.textContent.replace(/\s+/g, " ").trim();
    var ziele = Array.prototype.filter.call(document.querySelectorAll("main .knopf"), function (k) {
      return k.textContent.replace(/\s+/g, " ").trim() === wort;
    });
    var form = document.querySelector("#komitee form");
    if (form) { ziele.push(form); }
    var zuSehen = [];
    var waechter = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        var i = zuSehen.indexOf(e.target);
        if (e.isIntersecting && i < 0) { zuSehen.push(e.target); }
        if (!e.isIntersecting && i >= 0) { zuSehen.splice(i, 1); }
      });
      leiste.classList.toggle("weg", zuSehen.length > 0);
    }, { threshold: 0.15 });
    ziele.forEach(function (z) { waechter.observe(z); });
  }

  /* 4. Formulare: Fehler am Feld, dann fertige Nachricht im eigenen Mailprogramm */
  var geladen = Date.now();
  var meldung = function (el) {
    var name = (el.closest(".feld") && el.closest(".feld").querySelector("label") || {}).textContent || "dieses Feld";
    if (el.type === "checkbox") { return "Ohne deine Zustimmung darf dein Name nicht erscheinen. Bitte setze den Haken."; }
    if (el.validity.valueMissing) {
      var was = { "Vorname": "deinen Vornamen", "Nachname": "deinen Nachnamen", "Wohnort": "deinen Wohnort", "E-Mail": "deine E-Mail-Adresse" }[name];
      if (el.tagName === "TEXTAREA") { return "Bitte schreib deine Nachricht in dieses Feld."; }
      return was ? "Bitte trag " + was + " ein." : "Bitte füll dieses Feld aus.";
    }
    if (el.validity.typeMismatch) { return "Diese E-Mail-Adresse ist unvollständig. Sie braucht ein @ und eine Endung wie .ch."; }
    return "Bitte prüfe diese Angabe.";
  };
  var zeige = function (el) {
    var halter = el.type === "checkbox" ? el.closest(".haken") : el.closest(".feld");
    var id = "fehler-" + (el.id || el.name);
    var p = document.getElementById(id);
    if (el.validity.valid) {
      if (p) { p.parentNode.removeChild(p); }
      el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby");
      return true;
    }
    if (!p) { p = document.createElement("p"); p.className = "fehler"; p.id = id; halter.appendChild(p); }
    p.textContent = meldung(el);
    el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", id);
    return false;
  };
  Array.prototype.forEach.call(document.querySelectorAll("form[data-mail]"), function (f) {
    f.noValidate = true;
    var status = f.querySelector("[role=status]");
    var felder = Array.prototype.filter.call(f.elements, function (el) { return el.willValidate && !el.closest(".topf"); });
    felder.forEach(function (el) {
      el.addEventListener("blur", function () { if (el.getAttribute("aria-invalid")) { zeige(el); } });
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid")) { zeige(el); } });
      el.addEventListener("change", function () { if (el.getAttribute("aria-invalid")) { zeige(el); } });
    });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var erste = null;
      felder.forEach(function (el) { if (!zeige(el) && !erste) { erste = el; } });
      if (erste) {
        erste.focus();
        if (status) { status.classList.remove("gesendet"); status.textContent = "Es fehlt noch etwas. Die Hinweise stehen bei den Feldern."; }
        return;
      }
      if (f.hasAttribute("data-vorschau")) {
        if (status) { status.classList.add("gesendet"); status.textContent = "Alles richtig ausgefüllt. In der Vorschau wird nichts gesendet."; }
        return;
      }
      var topf = f.querySelector(".topf input");
      if (topf && topf.value) { return; }
      if (Date.now() - geladen < 2500) {
        if (status) { status.classList.remove("gesendet"); status.textContent = "Das ging sehr schnell. Bitte klick noch einmal."; }
        return;
      }
      var zeilen = [];
      Array.prototype.forEach.call(f.elements, function (el) {
        if (!el.name || el.closest(".topf") || el.type === "submit") { return; }
        if (el.type === "checkbox") { if (el.checked) { zeilen.push(el.value); } return; }
        if (el.value) { zeilen.push(el.name + ": " + el.value); }
      });
      window.location.href = f.getAttribute("action") + "?subject=" + encodeURIComponent(f.getAttribute("data-betreff")) +
        "&body=" + encodeURIComponent(zeilen.join("\n"));
      if (status) {
        status.classList.add("gesendet");
        status.textContent = "Dein Mailprogramm öffnet sich. Gesendet ist die Nachricht erst, wenn du dort auf Senden klickst.";
      }
    });
  });
})();
