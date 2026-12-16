// Le studio manceau : affichage de l'inventaire et des notices à partir des fichiers de data/.
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = f => fetch(f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const ICON_PHOTO = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 8"/></svg>';

const svgI = p => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CAT_ICONS = {
  cuisson: svgI('<path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z"/><path d="M3 11h18M9 4c0 1.5 1 1.5 1 3M13 4c0 1.5 1 1.5 1 3"/>'),
  evier: svgI('<path d="M4 13h16v2a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M12 13V6a2 2 0 0 1 4 0"/>'),
  vaisselle: svgI('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/>'),
  repas: svgI('<path d="M4 9h16M6 9v10M18 9v10M8 5h8"/>'),
  literie: svgI('<path d="M3 18V8M21 18v-5H3M7 13V10h6v3"/>'),
  linge: svgI('<path d="M12 6a2 2 0 1 1 2 2c-1 0-2 .7-2 2l8 5H4l8-5"/>'),
  entretien: svgI('<path d="M14 3l-4 9M7 12h7l3 9H4z"/>'),
  ustensiles: svgI('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2 6 0 8v10"/>'),
  couverts: svgI('<path d="M8 3v18M6 3v5a2 2 0 0 0 4 0V3M16 21V3c2 1 3 4 3 7h-3"/>'),
  sdb: svgI('<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6 12V6a2 2 0 0 1 4 0"/>'),
  eclairage: svgI('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>'),
  securite: svgI('<path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="M9 12l2 2 4-4"/>')
};
const DEF_ICON = svgI('<rect x="4" y="4" width="16" height="16" rx="3"/>');

/* ---------- Visionneuse de photos ---------- */
const lb = { list: [], i: 0, cap: "" };
function openLightbox(photos, caption, start = 0) {
  lb.list = photos; lb.i = start; lb.cap = caption;
  const d = $("#lb");
  showPhoto();
  d.showModal();
}
function showPhoto() {
  const p = lb.list[lb.i];
  $("#lb-img").src = "photos/" + p;
  $("#lb-img").alt = lb.cap;
  $("#lb-cap").textContent = lb.cap + (lb.list.length > 1 ? ` · ${lb.i + 1}/${lb.list.length}` : "");
  $("#lb-prev").hidden = $("#lb-next").hidden = lb.list.length < 2;
}
function step(n) { lb.i = (lb.i + n + lb.list.length) % lb.list.length; showPhoto(); }
function setupLightbox() {
  const d = $("#lb"); if (!d) return;
  $("#lb-close").onclick = () => d.close();
  $("#lb-prev").onclick = () => step(-1);
  $("#lb-next").onclick = () => step(1);
  d.addEventListener("click", e => { if (e.target.tagName === "FIGURE" || e.target === d) d.close(); });
  d.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  let x0 = null;
  d.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  d.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50 && lb.list.length > 1) step(dx < 0 ? 1 : -1); x0 = null; });
}

/* ---------- Sections repliables ---------- */
const OUVERTS = new Set(); // sections ouvertes à la main, gardées pendant une recherche
function ouvrirCible(id) {
  const t = document.getElementById(id); if (!t) return;
  const d = t.matches("details") ? t : t.closest("details");
  if (d) d.open = true;
  t.scrollIntoView({ block: "start" });
}
function setupFolding(conteneur) {
  const box = $(conteneur);
  box.addEventListener("toggle", e => {
    const d = e.target; if (!d.matches || !d.matches("details.cat")) return;
    if ($("#q") && $("#q").value.trim()) return; // ouverture automatique pendant une recherche
    d.open ? OUVERTS.add(d.id) : OUVERTS.delete(d.id);
    majToutBtn();
  }, true);
  $("#chips").addEventListener("click", e => {
    const a = e.target.closest("a[href^='#']"); if (!a) return;
    e.preventDefault(); ouvrirCible(a.getAttribute("href").slice(1));
  });
  const btn = $("#toggle-all");
  if (btn) btn.onclick = () => {
    const tous = [...box.querySelectorAll("details.cat")];
    const ouvrir = !tous.every(d => d.open);
    tous.forEach(d => { d.open = ouvrir; });
    majToutBtn();
  };
  function majToutBtn() {
    if (!btn) return;
    const tous = [...box.querySelectorAll("details.cat")];
    btn.textContent = tous.length && tous.every(d => d.open) ? "Tout replier" : "Tout déplier";
  }
  majToutBtn();
}

/* Photos de l'inventaire à garder sur l'appareil pour la lecture sans réseau (voir hors-ligne.js). */
const garderPhotos = inv => {
  window.HORS_LIGNE = [...new Set(inv.categories.flatMap(c => c.items.flatMap(it => it.photos || [])))].flatMap(p => ["photos/mini/" + p, "photos/" + p]);
};

/* ---------- Accueil ---------- */
async function pageAccueil() {
  try {
    const [inv, not] = await Promise.all([load("data/inventaire.json"), load("data/notices.json")]);
    garderPhotos(inv);
    const n = inv.categories.reduce((a, c) => a + c.items.length, 0);
    $("#count-inv").textContent = `${n} articles`;
    $("#count-not").textContent = `${not.notices.length} équipements`;
  } catch (e) { /* les compteurs restent vides */ }
}

/* ---------- Inventaire ---------- */
let INV = null;
function renderInventaire(q = "") {
  const nq = norm(q.trim());
  let shown = 0, total = 0, pieces = 0;
  const html = INV.categories.map(c => {
    const items = c.items.filter(it => !nq || norm(`${it.nom} ${it.detail} ${c.titre} ${c.piece}`).includes(nq));
    shown += items.length;
    if (!items.length) return "";
    const rows = items.map(it => {
      const ph = it.photos || [];
      const k = INV._idx++;
      INV._map[k] = it;
      const thumb = ph.length
        ? `<button class="thumb" type="button" data-k="${k}" aria-label="Voir la photo : ${esc(it.nom)}"><img src="photos/mini/${esc(ph[0])}" alt="" loading="lazy">${ph.length > 1 ? `<span class="n">${ph.length}</span>` : ""}</button>`
        : `<span class="thumb empty" title="Photo à venir">${ICON_PHOTO}</span>`;
      const notice = it.notice ? `<a class="nl" href="notices.html#${esc(it.notice)}">Voir la notice →</a>` : "";
      return `<div class="item">${thumb}<div><span class="t">${esc(it.nom)}</span>${it.detail ? `<span class="d">${esc(it.detail)}</span>` : ""}${notice}</div><div class="qty" aria-label="Quantité : ${esc(it.qte)}">${esc(it.qte)}</div></div>`;
    }).join("");
    const n = items.reduce((a, it) => a + (Number(it.qte) || 0), 0);
    return `<details class="cat" id="${esc(c.id)}"${nq || OUVERTS.has(c.id) ? " open" : ""}><summary class="cat-h"><span class="cat-ico">${CAT_ICONS[c.id] || DEF_ICON}</span><div><h2>${esc(c.titre)}</h2><small>${esc(c.piece)} · ${n} objet${n > 1 ? "s" : ""}</small></div><span class="chev" aria-hidden="true"></span></summary><div class="list">${rows}</div></details>`;
  }).join("");
  INV.categories.forEach(c => c.items.forEach(it => { total += Number(it.qte) || 0; pieces++; }));
  $("#inv").innerHTML = html || `<p class="empty-res">Aucun article ne correspond à « ${esc(q)} ».</p>`;
  $("#summary").innerHTML = `<span><b>${pieces}</b> articles</span><span><b>${total}</b> objets au total</span><span><b>${INV.categories.length}</b> catégories</span>`;
}
async function pageInventaire() {
  setupLightbox();
  try { INV = await load("data/inventaire.json"); }
  catch (e) { $("#inv").innerHTML = '<p class="empty-res">L\'inventaire n\'a pas pu être chargé.</p>'; return; }
  garderPhotos(INV);
  INV._idx = 0; INV._map = {};
  if (INV.enCours) $("#banner").hidden = false;
  $("#chips").innerHTML = INV.categories.map(c => `<a href="#${esc(c.id)}">${esc(c.titre)}</a>`).join("");
  renderInventaire();
  setupFolding("#inv");
  $("#q").addEventListener("input", e => { INV._idx = 0; INV._map = {}; renderInventaire(e.target.value); });
  $("#inv").addEventListener("click", e => {
    const b = e.target.closest(".thumb[data-k]"); if (!b) return;
    const it = INV._map[b.dataset.k];
    openLightbox(it.photos, it.nom);
  });
}

/* ---------- Notices ---------- */
async function pageNotices() {
  let data;
  try { data = await load("data/notices.json"); }
  catch (e) { $("#not").innerHTML = '<p class="empty-res">Les notices n\'ont pas pu être chargées.</p>'; return; }
  let archive = {};
  try { archive = await load("data/notices-archive.json"); } catch (e) { /* pas encore d'archive */ }
  $("#chips").innerHTML = data.groupes.map(g => `<a href="#g-${esc(g.id)}">${esc(g.titre)}</a>`).join("");
  $("#not").innerHTML = data.groupes.map(g => {
    const cards = data.notices.filter(n => n.groupe === g.id).map(n => {
      const links = n.liens.map((l, i) => {
        const local = l.fichier && archive[l.fichier];
        const cls = `btn${i === 0 ? " primary" : ""}`;
        return local
          ? `<a class="${cls}" href="${esc(l.fichier)}${l.page ? `#page=${l.page}` : ""}" target="_blank" rel="noopener">${esc(l.label)} <span class="src">PDF</span></a>`
          : `<a class="${cls}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} <span class="src">${esc(l.source)} ↗</span></a>`;
      }).join("");
      const srcs = n.liens.filter(l => l.fichier && archive[l.fichier]).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.source)}</a>`);
      const orig = srcs.length ? `<p class="orig">Copies conservées ici. Originaux : ${[...new Set(srcs)].join(", ")}.</p>` : "";
      const tips = n.astuces && n.astuces.length ? `<ul class="tips">${n.astuces.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` : "";
      return `<article class="ncard" id="${esc(n.id)}"><h3>${esc(n.nom)}</h3><p class="m">${esc(n.modele)}</p>${tips}<div class="btns">${links}</div>${orig}</article>`;
    }).join("");
    const nb = data.notices.filter(n => n.groupe === g.id).length;
    return `<details class="cat" id="g-${esc(g.id)}"><summary class="cat-h"><div><h2>${esc(g.titre)}</h2><small>${nb} équipement${nb > 1 ? "s" : ""}</small></div><span class="chev" aria-hidden="true"></span></summary><div class="ncards">${cards}</div></details>`;
  }).join("");
  setupFolding("#not");
  if (location.hash) ouvrirCible(location.hash.slice(1));
}

/* ---------- QR code ---------- */
function pageQR() {
  const url = "https://oliviercalmels.github.io/le-studio-manceau/";
  $("#print").onclick = () => window.print();
  const share = $("#share");
  if (navigator.share) share.onclick = () => navigator.share({ title: "Le studio manceau", text: "Le livret du studio : inventaire et notices", url }).catch(() => {});
  else share.hidden = true;
  $("#copy").onclick = async () => {
    try { await navigator.clipboard.writeText(url); $("#copy").textContent = "Lien copié ✓"; }
    catch (e) { prompt("Copiez le lien :", url); }
  };
}

const page = document.body.dataset.page;
if (page === "qr") pageQR();
if (page === "accueil") pageAccueil();
if (page === "inventaire") pageInventaire();
if (page === "notices") pageNotices();

// À l'impression, tout déplier pour que la liste soit complète.
window.addEventListener("beforeprint", () => document.querySelectorAll("details.cat").forEach(d => { d.open = true; }));
