/* APC — commande d'un pré-état daté ou d'un état daté (pages /pre-etat-date/ et /etat-date/, 18/12/2026).
   Dépose les fichiers dans l'espace privé, puis enregistre la demande. Le document vient de data-doc du formulaire. */
(function () {
  "use strict";
  var API = "https://bmvytqfddrfgcgokoxfn.supabase.co";
  var CLE = "sb_publishable_tGwuRROW7-AjWdE8K8ZbFA_R8_V2LUU";
  var SEAU = "depots-apc", MAX = 25 * 1024 * 1024, MAXN = 20;
  function el(id) { return document.getElementById(id); }
  function v(id) { var e = el(id); return e ? e.value.trim() : ""; }
  var f = el("f"), btn = el("envoyer"), err = el("erreur"), att = el("patiente");
  var input = el("fichier"), depot = el("depot"), liste = el("liste"), choisis = [];
  if (!f) return;
  var DOCS = {
    pre_etat_date: { titre: "PRÉ-ÉTAT DATÉ (19 €)", page: "pre-etat-date" },
    etat_date: { titre: "ÉTAT DATÉ (49 €), préparé pour le syndic", page: "etat-date" }
  };
  var doc = DOCS[f.getAttribute("data-doc")] || DOCS.pre_etat_date;

  function montre(e, t) { e.textContent = t; e.classList.add("on"); }
  function cache(e) { e.classList.remove("on"); }
  function refuse(t, id) {
    montre(err, t);
    var c = id && el(id);
    if (c && c.focus) c.focus();
  }
  function taille(o) { return o < 1048576 ? Math.max(1, Math.round(o / 1024)) + " Ko" : (o / 1048576).toFixed(1).replace(".", ",") + " Mo"; }
  function dessine() {
    liste.innerHTML = "";
    choisis.forEach(function (fi, i) {
      var li = document.createElement("li"), g = document.createElement("span"), b = document.createElement("button");
      g.textContent = fi.name + " (" + taille(fi.size) + ")";
      b.type = "button"; b.textContent = "✕"; b.setAttribute("aria-label", "Retirer " + fi.name);
      b.onclick = function () { choisis.splice(i, 1); dessine(); };
      li.appendChild(g); li.appendChild(b); liste.appendChild(li);
    });
  }
  function ajoute(fs) {
    cache(err); var refus = [];
    Array.prototype.forEach.call(fs, function (fi) {
      if (fi.size > MAX) { refus.push(fi.name + " (trop lourd)"); return; }
      if (choisis.length >= MAXN) { refus.push(fi.name + " (au-delà de 20 fichiers)"); return; }
      if (choisis.some(function (c) { return c.name === fi.name && c.size === fi.size; })) return;
      choisis.push(fi);
    });
    if (refus.length) montre(err, "Ces fichiers n'ont pas pu être ajoutés : " + refus.join(", ") + ".");
    dessine();
  }
  depot.addEventListener("click", function () { input.click(); });
  depot.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  input.addEventListener("change", function () { ajoute(input.files); input.value = ""; });
  ["dragenter", "dragover"].forEach(function (n) { depot.addEventListener(n, function (e) { e.preventDefault(); depot.classList.add("sur"); }); });
  ["dragleave", "drop"].forEach(function (n) { depot.addEventListener(n, function (e) { e.preventDefault(); depot.classList.remove("sur"); }); });
  depot.addEventListener("drop", function (e) { if (e.dataTransfer && e.dataTransfer.files) ajoute(e.dataTransfer.files); });

  /* Type envoyé à l'espace privé : celui du navigateur s'il est accepté, sinon celui de l'extension (une photo HEIC choisie sous Windows arrive sans type). */
  var PAR_EXTENSION = {
    pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic",
    csv: "text/csv", txt: "text/plain", doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", zip: "application/zip"
  };
  function typeDe(fi) {
    for (var k in PAR_EXTENSION) if (PAR_EXTENSION[k] === fi.type) return fi.type;
    var m = /\.([A-Za-z0-9]+)$/.exec(fi.name || ""), ext = m ? m[1].toLowerCase() : "";
    return Object.prototype.hasOwnProperty.call(PAR_EXTENSION, ext) ? PAR_EXTENSION[ext] : (fi.type || "application/octet-stream");
  }
  function propre(nom) { return nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9._-]/g, "_").slice(-90); }

  /* Page état daté : un syndic professionnel établit lui-même son état daté (décret 67-223, article 5), la page le dit et n'envoie pas la demande. */
  var pro = el("syndic-pro");
  if (pro) Array.prototype.forEach.call(f.querySelectorAll("input[name=syndic]"), function (r) {
    r.addEventListener("change", function () { pro.classList.toggle("on", r.checked && r.value === "professionnel"); });
  });

  f.addEventListener("submit", function (e) {
    e.preventDefault(); cache(err); cache(att);
    if (v("site_web")) return;
    var nom = v("nom"), email = v("email"), adresse = v("adresse"), syndic = f.querySelector("input[name=syndic]:checked");
    if (nom.length < 2) return refuse("Indiquez votre nom et votre prénom.", "nom");
    if (!/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/.test(email)) return refuse("Cette adresse e-mail ne semble pas valable. C'est là que vous recevrez le document.", "email");
    if (adresse.length < 8) return refuse("Indiquez l'adresse du logement et le numéro de lot.", "adresse");
    if (pro && syndic && syndic.value === "professionnel") return refuse(pro.textContent);
    if (!el("cgv").checked) return refuse("Cochez la case qui accepte les conditions.", "cgv");
    btn.disabled = true;
    var tds = el("tout_de_suite").checked, src = "";
    try { src = sessionStorage.getItem("apc_src") || ""; } catch (x) {}
    var ref = "vente-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
    var chemins = [], envoyes = 0, rates = 0;
    var texte = doc.titre +
      "\nLogement et lot : " + adresse +
      "\nSyndic : " + (syndic ? syndic.value : "non précisé") +
      "\nPromesse ou acte prévu : " + (v("promesse") || "non précisé") +
      "\nExécution immédiate demandée : " + (tds ? "OUI (demande expresse de commencer avant la fin du délai de 14 jours, sait qu'il ne pourra plus se rétracter une fois le document final livré, art. L. 221-25 et L. 221-28, 1°)" : "NON (démarrage au 15e jour)") +
      "\nConditions acceptées le " + new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) +
      (v("message") ? "\n\nMessage : " + v("message") : "");
    var entetes = { "apikey": CLE, "Authorization": "Bearer " + CLE };
    function envoiFichier(i) {
      if (i >= choisis.length) return Promise.resolve();
      var fi = choisis[i], chemin = ref + "/" + (i + 1) + "-" + propre(fi.name);
      montre(att, "Envoi de vos papiers : " + (i + 1) + " sur " + choisis.length + " (" + fi.name + ")");
      return fetch(API + "/storage/v1/object/" + SEAU + "/" + encodeURI(chemin), {
        method: "POST", headers: Object.assign({ "Content-Type": typeDe(fi) }, entetes), body: fi
      }).then(function (r) { if (!r.ok) throw 0; chemins.push(chemin); envoyes++; })
        .catch(function () { rates++; chemins.push("[ÉCHEC] " + fi.name); })
        .then(function () { return envoiFichier(i + 1); });
    }
    envoiFichier(0).then(function () {
      montre(att, "Enregistrement de votre demande…");
      return fetch(API + "/rest/v1/rpc/apc_deposer_demande", {
        method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, entetes),
        body: JSON.stringify({ p_type: "vente_lot", p_nom: nom, p_email: email, p_message: texte, p_copropriete: adresse,
          p_code_postal: (/\b\d{5}\b/.exec(adresse) || [null])[0], p_urgence: "normale", p_fichiers: chemins,
          p_origine: "site:" + doc.page + ":" + ref + (src ? ":" + src : "") })
      });
    }).then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        cache(att);
        if (!res.ok) {
          var m = (res.d && (res.d.message || res.d.hint)) || "";
          btn.disabled = false;
          return montre(err, /trop_de_demandes/.test(m) ? "Vous avez déjà envoyé plusieurs demandes dans l'heure : elles sont bien arrivées."
            : "Votre demande n'a pas pu être enregistrée. Réessayez dans un instant, ou appelez le 06 30 52 99 86.");
        }
        el("numero").textContent = res.d.numero_dossier;
        el("recu").textContent = res.d.recu_le || "";
        if (choisis.length) {
          var p = el("depot-ok"); p.style.display = "block";
          p.textContent = envoyes + (envoyes > 1 ? " fichiers bien reçus" : " fichier bien reçu") +
            (rates ? ", " + rates + " non reçu" + (rates > 1 ? "s" : "") + " : joignez-les en répondant à l'accusé de réception." : ".");
        }
        el("formulaire").style.display = "none";
        if (el("barre-tel")) el("barre-tel").style.display = "none";
        el("confirmation").classList.add("on");
        try { if (window.apcVisite) window.apcVisite("demande"); } catch (x) {}
        window.scrollTo(0, 0);
      }).catch(function () { cache(att); btn.disabled = false; montre(err, "La connexion n'a pas abouti. Vérifiez votre accès à internet et réessayez : vos réponses sont toujours là."); });
  });

  /* La barre du téléphone s'efface quand le bouton du haut ou le formulaire est à l'écran. */
  var barre = el("barre-tel"), cibles = [el("commande"), document.querySelector(".hero .btn.gros")], vus = [false, false];
  if (barre && "IntersectionObserver" in window) {
    cibles.forEach(function (c, i) {
      if (!c) return;
      new IntersectionObserver(function (es) {
        vus[i] = es[es.length - 1].isIntersecting;
        barre.classList.toggle("loin", vus[0] || vus[1]);
      }).observe(c);
    });
  }
})();
