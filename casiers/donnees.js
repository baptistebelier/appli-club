/* /Vestiaire — casiers/donnees.js : les données de la personne, avec ou sans réseau.
   Chaque geste s'applique tout de suite ici (regles.js), puis part au serveur ; sans réseau, il attend dans une file gardée
   sur l'appareil, au nom du compte. Chaque changement pose une valeur entière : l'envoyer deux fois ne change rien.
   D.mode : chargement, live (connecté), demo (non connecté), erreur. */
(function () {
  const VE = window.VE,
    V = VE.V,
    CLE = 'vestiaire-memoire';
  const D = (VE.D = {
    mode: 'chargement',
    etat: V.vide(),
    moi: null,
    amis: null, // la page Amis, lue à son ouverture
    file: [],
    horsLigne: false,
    erreur: ''
  });
  D.auj = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const lireMemoire = () => {
    try {
      return JSON.parse(localStorage.getItem(CLE) || 'null');
    } catch (e) {
      return null;
    }
  };
  const garder = () => {
    if (D.mode !== 'live') return;
    try {
      localStorage.setItem(CLE, JSON.stringify({ moi: D.moi, etat: D.etat, file: D.file }));
    } catch (e) {
      /* stockage plein ou interdit : tout marche encore avec le réseau */
    }
  };
  D.oublier = () => {
    try {
      localStorage.removeItem(CLE);
    } catch (e) {
      /* rien à oublier */
    }
  };
  D.api = async (chemin, corps) => {
    let r;
    try {
      r = await fetch('/api/vestiaire' + chemin, {
        credentials: 'include',
        ...(corps
          ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }
          : {})
      });
    } catch (e) {
      throw Object.assign(new Error('Pas de réseau : réessaie dans un instant.'), { code: 0 });
    }
    const d = await r.json().catch(() => null);
    if (!r.ok || !d)
      throw Object.assign(new Error((d && d.error) || 'Le serveur ne répond pas.'), { code: r.ok ? 502 : r.status });
    return d;
  };
  /* sur vestiaire.riseandmove.fr, l'appli est à la racine ; sur les autres domaines, à /vestiaire/ */
  const ailleurs = /^\/vestiaire\//.test(location.pathname),
    exemple = /^\/demo\/?$/.test(location.pathname);
  D.adresseConnexion = () => {
    const page = (ailleurs ? '/vestiaire/' : '/') + location.search;
    return page === '/' ? '/connexion' : '/connexion?retour=' + encodeURIComponent(page);
  };
  const rejouer = () =>
    D.file.forEach(o => {
      try {
        V.appliquer(D.etat, o, o.d && o.d > D.auj() ? o.d : D.auj());
      } catch (e) {
        /* refusé depuis (nom pris sur un autre appareil) : le serveur le dira */
      }
    });
  function montrerDemo() {
    D.mode = 'demo';
    D.moi = { id: '', nom: 'Toi' };
    D.etat = VE.demo(D.auj());
    D.file = [];
    D.amis = VE.demoAmis();
    D.etat.amis = D.amis.map(a => a.id);
  }

  /* ---------- lire ---------- */
  let gestes = 0,
    lecture = null;
  D.lire = () => {
    lecture =
      lecture ||
      lireServeur().finally(() => {
        lecture = null;
      });
    return lecture;
  };
  async function lireServeur() {
    const n = gestes;
    let e;
    try {
      e = await D.api('');
    } catch (x) {
      // session finie : rien de ce compte ne reste à l'écran ; ce qui attendait repart à la reconnexion
      if (x.code === 401 && !exemple && (!ailleurs || D.mode === 'live')) {
        location.replace(D.adresseConnexion() + location.hash); // la connexion, puis le même écran
        return new Promise(() => {});
      }
      if (x.code === 401) montrerDemo();
      else if (D.mode === 'live') D.horsLigne = x.code === 0 || D.horsLigne;
      else throw x;
      return VE.redessiner();
    }
    // un geste fait pendant la lecture : cette réponse est déjà dépassée, la suivante sera juste
    if (n !== gestes && D.mode === 'live') return void setTimeout(() => D.lire().catch(() => {}), 1500);
    const m = lireMemoire();
    // un autre compte s'est connecté sur cet appareil : ce que le premier avait en attente ne part pas sous son nom
    if (!m || !m.moi || m.moi.id !== e.moi.id) D.file = [];
    else if (D.mode !== 'live') D.file = m.file || [];
    D.mode = 'live';
    D.horsLigne = false;
    D.moi = e.moi;
    D.etat = { ...V.vide(), ...e };
    rejouer();
    garder();
    if (D.file.length) envoyer();
    VE.redessiner();
  }
  D.demarrer = async () => {
    if (!/^https?:$/.test(location.protocol) || exemple) return montrerDemo();
    const m = lireMemoire();
    if (m && m.moi && m.etat) {
      // déjà ouvert ici : ses casiers tout de suite, la mise à jour du serveur ensuite
      Object.assign(D, { mode: 'live', moi: m.moi, etat: { ...V.vide(), ...m.etat }, file: m.file || [] });
      VE.redessiner();
    }
    await D.lire();
  };

  /* ---------- changer ---------- */
  /* applique ici, puis envoie ; un refus (nom déjà pris…) lève une erreur et rien ne part */
  D.faire = ops => {
    const l = [].concat(ops);
    l.forEach(o => V.appliquer(D.etat, o, D.auj()));
    if (D.mode !== 'live') return;
    gestes++;
    D.file.push(...l);
    garder();
    clearTimeout(attente);
    attente = setTimeout(envoyer, 350);
  };
  D.attend = (id, d) => D.file.some(o => o.t === 'jour' && o.id === id && o.d === d);
  let attente = 0,
    envoi = false;
  /* « C'est fait » attend la réponse : dès qu'un message en dépend, l'envoi part sans son petit délai */
  const rendre = window.Socle.guichet(() => {
    if (D.mode !== 'live' || !D.file.length) return false;
    if (!envoi) envoyer();
    return true;
  });
  async function envoyer() {
    clearTimeout(attente);
    if (envoi || !D.file.length || D.mode !== 'live') return;
    envoi = true;
    const l = D.file.slice(0, 500),
      avant = D.horsLigne;
    let relire = false,
      issue = 'ok';
    try {
      const r = await D.api('/ops', { ops: l, pour: D.moi.id });
      D.file.splice(0, l.length);
      D.horsLigne = false;
      if (r.refus.length) {
        relire = true;
        issue = 'refus';
        window.Socle.message({ etat: 'erreur', titre: 'Un changement n’a pas été gardé', detail: r.refus[0].message });
      }
    } catch (x) {
      issue = 'refus';
      if (x.code === 401 || x.code === 409) relire = true;
      else if (x.code >= 400 && x.code < 429) {
        D.file.splice(0, l.length);
        relire = true;
      } else {
        issue = 'attente';
        D.horsLigne = true;
        attente = setTimeout(envoyer, 20000);
      }
    }
    envoi = false;
    garder();
    if (issue !== 'ok' || !D.file.length) rendre(issue);
    if (relire) D.lire().catch(() => {});
    else if (D.file.length && !D.horsLigne) envoyer();
    if (avant !== D.horsLigne || D.horsLigne) VE.redessiner();
  }
  D.reessayer = async () => {
    await envoyer();
    await D.lire();
  };
  addEventListener('online', () => D.mode === 'live' && D.reessayer().catch(() => {}));
  addEventListener('offline', () => {
    if (D.mode !== 'live') return;
    D.horsLigne = true;
    VE.redessiner();
  });
  let vu = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      vu = Date.now();
      envoyer();
    } else {
      VE.redessiner(); // le jour a pu changer
      if (D.mode === 'live' && Date.now() - vu > 30000) D.lire().catch(() => {});
    }
  });
  D.lireAmis = async () => {
    if (D.mode !== 'live') return;
    try {
      D.amis = (await D.api('/amis')).amis;
      D.erreurAmis = '';
    } catch (x) {
      D.erreurAmis = x.message;
    }
    VE.redessiner();
  };
})();
