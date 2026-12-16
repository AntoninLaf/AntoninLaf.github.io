import { t, detectLang, setLang, lang } from "./i18n.js";
import { renderHome, renderAbout, renderProject, renderStory, renderCode, renderNotFound } from "./pages.js";
import { findProject } from "../projects/index.js";
import { findStory } from "../stories/index.js";
import { armInk } from "./ink.js";
import { renderSpiral, mountSpiral } from "./spiral.js";
import { renderAsk, askFromPage } from "./ask.js";

const host = document.getElementById("sheet-host");
const backLink = document.getElementById("back-link");
const langBtn = document.getElementById("lang-toggle");
const askTab = document.getElementById("ask-tab");
const askPanel = document.getElementById("ask-panel");
const askClose = document.getElementById("ask-close");
const askBody = document.getElementById("ask-body");

const narrow = window.matchMedia("(max-width: 760px)");
const still = window.matchMedia("(prefers-reduced-motion: reduce)");
const has3d = typeof CSS !== "undefined" && CSS.supports && CSS.supports("transform-style", "preserve-3d");
const short = window.matchMedia("(max-height: 520px)");
// The spiral opens the site only where it can be seen whole: a computer-sized window with 3D.
// Phones, phones held sideways, very short windows and browsers without 3D open on the map instead.
// (spiral.js still carries a phone layout, compact, in case the spiral should come back to phones.)
const fullSpiral = () => has3d && !narrow.matches && !short.matches;
let cleanup = () => {};      // the spiral's listeners, removed when the page changes
let lastSeen = null;          // the last project opened, so the spiral turns back to it
let prevRoute = null;
let backToAbout = false;
let introPlayed = false;
try { introPlayed = sessionStorage.getItem("intro") === "1"; } catch (_) {}

function route() {
  const h = location.hash.replace(/^#\/?/, "");
  if (h === "" ) return { name: "home" };
  if (h === "about") return { name: "about" };
  if (h === "map") return { name: "map" };
  if (h === "code") return { name: "code" };
  const m = h.match(/^p\/([a-z0-9-]+)$/);
  if (m) return { name: "project", slug: m[1] };
  const st = h.match(/^story\/([a-z0-9-]+)$/);
  if (st) return { name: "story", slug: st[1] };
  return { name: "404" };
}

function pageTitle(r) {
  const base = "Antonin Laferrière-Mailfait";
  if (r.name === "about") return `${t("about.title")}, ${base}`;
  if (r.name === "map") return `${t("work.map")}, ${base}`;
  if (r.name === "code") return `${t("code.title")}, ${base}`;
  if (r.name === "project") { const p = findProject(r.slug); if (p) return `${(p.text[lang()] || p.text.en).title}, ${base}`; }
  if (r.name === "story") { const s = findStory(r.slug); if (s) return `${(s.text[lang()] || s.text.en).title}, ${base}`; }
  if (r.name === "home") return base;
  return `404, ${base}`;
}

function render(first) {
  const r = route();
  let html;
  cleanup(); cleanup = () => {};
  let intro = false;
  if (r.name === "home") {
    intro = !introPlayed;
    html = fullSpiral() ? renderSpiral({ intro, flat: false, compact: false }) : renderHome({ intro, stacked: narrow.matches });
    introPlayed = true; try { sessionStorage.setItem("intro", "1"); } catch (_) {}
  } else if (r.name === "map") {
    html = renderHome({ intro: false, stacked: narrow.matches });
  } else if (r.name === "about") {
    html = renderAbout();
  } else if (r.name === "code") {
    html = renderCode();
  } else if (r.name === "project") {
    const p = findProject(r.slug);
    html = p ? renderProject(p) : renderNotFound();
  } else if (r.name === "story") {
    const s = findStory(r.slug);
    html = s ? renderStory(s) : renderNotFound();
  } else {
    html = renderNotFound();
  }

  const old = host.querySelector(".sheet:not(.leaving)");
  if (old && !first) {
    old.classList.add("leaving");
    old.addEventListener("animationend", () => old.remove(), { once: true });
    setTimeout(() => old.remove(), 600);
  } else if (old) {
    old.remove();
  }
  host.insertAdjacentHTML("beforeend", html);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });

  // A case opened from the spiral goes back to the spiral; opened from About, back to About.
  const same = prevRoute && prevRoute.name === r.name && prevRoute.slug === r.slug;   // a language switch re-renders the same page
  const fromAbout = same ? backToAbout : r.name === "story" && !(prevRoute && (prevRoute.name === "home" || prevRoute.name === "map"));
  backToAbout = fromAbout;
  backLink.hidden = r.name === "home";
  backLink.textContent = fromAbout ? t("story.index") : t("nav.back");
  backLink.setAttribute("href", fromAbout ? "#/about" : "#/");
  armInk(host);
  const sheet = host.querySelector(".sheet:not(.leaving)");
  if (r.name === "project") { const p = findProject(r.slug); if (p && p.mount) p.mount(sheet, lang()); }
  if (r.name === "about") { const rd = sheet.querySelector(".road"); if (rd && rd.scrollWidth > rd.clientWidth) rd.scrollLeft = rd.scrollWidth; }   // phones: open the road on the recent years
  if (r.name === "home" && fullSpiral()) cleanup = mountSpiral(sheet, { intro, focus: lastSeen, still: still.matches, compact: false, rerender: () => render(true) });
  if (r.name === "project" || r.name === "story") lastSeen = r.slug;
  // After a page turn, keyboard and screen-reader users start at the top of the new page, not where the old one left them.
  if (!first && !same) host.focus({ preventScroll: true });
  prevRoute = r;
  document.title = pageTitle(r);
}

function paintChrome() {
  const other = lang() === "en" ? "fr" : "en";
  langBtn.innerHTML = lang() === "en" ? `<b>EN</b> / FR` : `EN / <b>FR</b>`;
  langBtn.setAttribute("aria-label", other === "fr" ? "Passer au français" : "Switch to English");
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  askTab.setAttribute("aria-label", t("ask.tab"));
  askClose.setAttribute("aria-label", t("ask.close"));
  renderAsk(askBody);
}

langBtn.addEventListener("click", () => {
  setLang(lang() === "en" ? "fr" : "en");
  paintChrome();
  render(true);
});

const askVeil = document.getElementById("ask-veil");
const callout = document.getElementById("quill-callout");
let askOpener = null;   // what had focus before the panel opened, to hand it back on close
function openAsk() {
  if (!askPanel.classList.contains("open")) askOpener = document.activeElement;
  askPanel.classList.add("open");
  askPanel.setAttribute("aria-hidden", "false");
  askVeil.hidden = false;
  callout.hidden = true;
  setTimeout(() => { const i = document.getElementById("ask-input"); if (i) i.focus(); }, 350);
}
function closeAsk() {
  askPanel.classList.remove("open");
  askPanel.setAttribute("aria-hidden", "true");
  askVeil.hidden = true;
  if (askOpener && askPanel.contains(document.activeElement)) askOpener.focus();
  askOpener = null;
}
// While the panel is open, Tab stays inside it.
askPanel.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const stops = [...askPanel.querySelectorAll("button, a[href], input")].filter((el) => !el.hidden && el.offsetParent !== null);
  if (!stops.length) return;
  const first = stops[0], last = stops[stops.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
askTab.addEventListener("click", openAsk);
askClose.addEventListener("click", closeAsk);
askVeil.addEventListener("click", closeAsk);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && askPanel.classList.contains("open")) closeAsk();
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName);
  if (e.key === "?" && !typing && !askPanel.classList.contains("open")) { e.preventDefault(); openAsk(); }
});
// Any "question I'm happy to take" asks the notebook.
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-open-ask]")) { openAsk(); return; }
  const jump = e.target.closest("[data-jump]");
  if (jump) { e.preventDefault(); const el = document.getElementById(jump.dataset.jump); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const li = e.target.closest(".questions li, [data-ask-question]");
  if (!li) return;
  openAsk();
  setTimeout(() => askFromPage(li.textContent.trim()), 420);
});
// A one-time handwritten nudge toward the quill.
let nudged = false;
try { nudged = sessionStorage.getItem("nudged") === "1"; } catch (_) {}
if (!nudged) {
  setTimeout(() => {
    if (askPanel.classList.contains("open")) return;
    callout.textContent = t("ask.callout");
    callout.hidden = false;
    try { sessionStorage.setItem("nudged", "1"); } catch (_) {}
    setTimeout(() => { callout.hidden = true; }, 9000);
  }, introPlayed ? 2500 : 7000);
}

// Printing, or saving a page as a PDF: finish every drawing and open every folded note first.
window.addEventListener("beforeprint", () => {
  host.querySelectorAll(".ink-on-view").forEach((el) => el.classList.add("inked"));
  host.querySelectorAll("details").forEach((d) => { d.open = true; });
});

window.addEventListener("hashchange", () => render(false));
narrow.addEventListener("change", () => { if (["home", "map"].includes(route().name)) render(true); });
short.addEventListener("change", () => { if (route().name === "home") render(true); });
still.addEventListener("change", () => { if (route().name === "home") render(true); });

setLang(detectLang());
paintChrome();
render(true);
