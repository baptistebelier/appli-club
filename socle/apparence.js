/* Socle /RAM — apparence.js : le jour ou la nuit, les couleurs et l'arrière-plan suivent le compte.
   Dans /Dojo et /Buvette : chaque choix fait dans l'appli est rangé avec le compte (POST /api/apparence).
   Sur la page publique de réservation (<html data-apparence="compte">) : poser(v) habille la page aux couleurs de la personne
   connectée, poser(null) la remet comme pour un visiteur. */
(function () {
  const doc = document,
    racine = doc.documentElement,
    appli = racine.dataset.app,
    duCompte = racine.dataset.apparence === 'compte';

  /* ---------- la page publique ---------- */
  let mode = 'auto';
  const sombre = matchMedia('(prefers-color-scheme: dark)');
  const poserMode = () => {
    racine.dataset.mode = mode === 'auto' ? (sombre.matches ? 'nuit' : 'jour') : mode;
  };
  function poser(v) {
    mode = v && (v.mode === 'jour' || v.mode === 'nuit') ? v.mode : 'auto';
    poserMode();
    window.Couleurs.poser((v || {}).couleurs);
    window.Ambiance.poser(v);
  }
  if (duCompte) {
    let v = null;
    try {
      v = JSON.parse(localStorage.getItem('resa-apparence') || 'null'); // celle de la dernière visite, sans attendre le serveur
    } catch (e) {
      /* stockage interdit ou abîmé : l'apparence d'un visiteur */
    }
    poser(v);
    sombre.addEventListener('change', poserMode);
  }

  /* ---------- /Dojo et /Buvette : l'appareil range ses choix avec le compte ---------- */
  const lire = cle => {
    try {
      return localStorage.getItem(cle);
    } catch (e) {
      return null;
    }
  };
  const objet = t => {
    try {
      return JSON.parse(t || '{}') || {};
    } catch (e) {
      return {};
    }
  };
  function actuelle() {
    const m = lire(appli + '-mode'),
      a = lire(appli + '-ambiance'),
      c = lire(appli + '-couleurs');
    return { choisi: !!(m || a || c), v: { mode: m || 'auto', couleurs: objet(c), ...objet(a) } };
  }
  let qui = '',
    minuteur = 0;
  async function envoyer(premier) {
    const { v } = actuelle(),
      marque = qui + '|' + JSON.stringify(v);
    if (lire(appli + '-apparence') === marque) return;
    try {
      const r = await fetch('/api/apparence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        keepalive: true,
        body: JSON.stringify({ appli, apparence: v, premier: !!premier })
      });
      if (r.ok) localStorage.setItem(appli + '-apparence', marque);
    } catch (e) {
      /* hors connexion : repris au prochain choix ou à la prochaine ouverture */
    }
  }
  /* un compte est ouvert (k : sa clé). Ce que l'appareil a déjà de choisi est rangé, sans remplacer un choix venu d'ailleurs */
  function suivre(k) {
    if (duCompte || !k || qui === k) return;
    qui = k;
    if (actuelle().choisi) envoyer(!(lire(appli + '-apparence') || '').startsWith(k + '|'));
  }
  doc.addEventListener('apparence', () => {
    if (!qui) return;
    clearTimeout(minuteur);
    minuteur = setTimeout(envoyer, 800);
  });

  window.Apparence = { poser, suivre, change: () => doc.dispatchEvent(new Event('apparence')) };
})();
