/* Nouvelle /Pista — pista/donnees.js : les données, et seulement elles.
   Mêmes adresses que le serveur sert depuis toujours :
   - GET  /api/tournaments              mes tournois (résumés) ; 401 = pas connecté → démonstration ;
   - GET  /api/t/:id/events?diff=1      le tournoi en direct (premier état complet, puis seulement les changements) ;
   - POST /api/t/:id/action             { type, payload } : une action du moteur (Engine.reduce, public/js/engine.js) ;
   - POST /api/t/:id/undo               { rev } : défaire la dernière action (bouton « Annuler » de 5 s).
   Une action est jouée tout de suite sur l'appareil par le même moteur que le serveur, puis envoyée derrière, une par
   une et dans l'ordre : D.agir rend la main aussitôt, et « c'est fait » n'est dit qu'une fois le serveur d'accord
   (Socle.guichet). Sans réseau, elle est gardée et repart au retour de la connexion. Ce que le serveur tire au sort
   (AU_SERVEUR) n'est pas joué ici : l'appareil montrerait un autre tirage que le vrai.
   Sans compte, l'appli montre un tournoi de démonstration fabriqué par le moteur : rien n'est enregistré. */
(function () {
  const PI = window.PI,
    E = window.Engine;
  /* le moteur du tournoi ouvert : animation, tournoi interne, ou tournoi homologué */
  const moteur = T => (T && T.kind === 'animation' ? window.Ani : T && T.kind === 'interne' ? window.Int : E),
    migrer = T => (moteur(T) === E ? E.migrate(T) : T),
    resoudre = T => (moteur(T) === E ? E.resolve(T) : {});
  const D = (PI.D = {
    mode: 'chargement', // chargement | demo | live | erreur
    tournois: [],
    tid: '', // tournoi ouvert
    T: null, // son état (celui du serveur + mes actions pas encore confirmées)
    R: null, // qui joue quoi (Engine.resolve), recalculé à chaque état
    rev: 0,
    canUndo: false,
    simu: null, // simulation ouverte : { reel, histo } ; D.T est alors une copie, et rien ne part au serveur
    connecte: false,
    enRoute: false, // le direct est demandé, pas encore là : ce n'est pas « hors ligne »
    erreur: ''
  });
  const ecoutes = [];
  D.ecouter = f => ecoutes.push(f);
  const prevenir = () => ecoutes.forEach(f => f());

  /* ---------- la file hors ligne ---------- */
  const cleFile = tid => 'pista-file-' + tid;
  const lire = (k, d) => {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch (e) {
      return d;
    }
  };
  const ecrire = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      /* stockage plein ou interdit : la file vit en mémoire */
    }
  };
  /* une ligne d'envoi par tournoi : changer de tournoi ne retient pas ce qui partait pour l'autre
     { file : pas encore parties, envoyees : parties, pas encore dans l'état du serveur, defait : une annulation en route } */
  const lignes = new Map(),
    ligne = tid => {
      if (!lignes.has(tid))
        lignes.set(tid, { tid, file: lire(cleFile(tid), []), envoyees: [], occupee: false, defait: null, recus: 0 });
      return lignes.get(tid);
    };
  const garder = l =>
    ecrire(
      cleFile(l.tid),
      l.file.map(({ type, payload, cid }) => ({ type, payload, cid }))
    );
  let serveur = null; // dernier état reçu du serveur
  const rendre = window.Socle.guichet(() => {
    const l = D.mode === 'live' && !D.simu && D.tid && ligne(D.tid);
    return !!l && (l.occupee || !!l.file.length);
  });

  /* une paire ou un terrain ajouté reçoit son vrai numéro du serveur : d'ici là il en a un provisoire, et ce qu'on lui
     fait entre-temps part avec le vrai */
  const vrais = new Map();
  D.vrai = id => vrais.get(id) || id;
  const PROVISOIRE = /attente-[a-z0-9]+/g,
    NEUFS = { 'pair/add': 'pairs', 'court/add': 'courts' };
  const traduire = p => {
    const j = JSON.stringify(p || {});
    return j.includes('attente-') ? JSON.parse(j.replace(PROVISOIRE, x => D.vrai(x))) : p;
  };
  const sansId = x => JSON.stringify(Object.assign({}, x, { id: '', registeredAt: '' }));
  function reconnaitre(a, avant) {
    const quoi = NEUFS[a.type];
    if (!quoi || !a.neuf || !serveur) return;
    const connus = new Set(((avant && avant[quoi]) || []).map(x => x.id).concat([...vrais.values()])),
      l = (serveur[quoi] || []).filter(y => !connus.has(y.id)),
      x = l.find(y => sansId(y) === a.neuf) || (l.length === 1 && l[0]);
    if (x) vrais.set('attente-' + a.cid, x.id);
  }

  function poser() {
    const l = ligne(D.tid),
      T = PI.copie(l.defait ? l.defait.etat : serveur);
    l.envoyees.concat(l.file).forEach(a => {
      if (a.muette || a.defaite) return;
      try {
        moteur(T).reduce(T, { type: a.type, payload: traduire(a.payload) });
        const quoi = NEUFS[a.type],
          x = quoi && T[quoi][T[quoi].length - 1];
        if (x) {
          a.neuf = sansId(x);
          x.id = 'attente-' + a.cid;
        }
      } catch (e) {
        /* refusée par le serveur entre-temps : sans effet */
      }
    });
    if (D.simu) {
      D.simu.reel = T; // le vrai tournoi continue de se mettre à jour derrière la simulation
      return prevenir();
    }
    D.T = T;
    D.R = resoudre(T);
    prevenir();
  }

  /* ---------- la liste des tournois ---------- */
  D.demarrer = async () => {
    if (!/^https?:$/.test(location.protocol)) return demo(); // ouverte depuis un fichier : pas de serveur
    // ce que cet appareil a vu la dernière fois s'affiche tout de suite, sans attendre le serveur
    let repondu = false,
      auto = '';
    const ouvrirDuJour = () => {
      const t = PI.M.enCours();
      if (!t || D.tid) return;
      auto = t.id;
      // le tournoi du jour s'ouvre en direct à côté : la page ne reste jamais figée s'il tarde ou échoue
      D.ouvrir(t.id).then(prevenir, e => {
        console.error(e);
        prevenir();
      });
    };
    const memoire = Promise.race([
      window.Appareil.memoire.lire('pista').then(g => {
        if (!g || repondu) return g;
        D.mode = 'live';
        poserListe(g);
        ouvrirDuJour();
        return g;
      }),
      new Promise(ok => setTimeout(ok, 1000, null))
    ]).catch(() => null);
    const lireListe = () => fetch('/api/tournaments', { credentials: 'include' }).catch(() => null);
    let r = await lireListe();
    if (!r || r.status >= 500) {
      await new Promise(ok => setTimeout(ok, 1500)); // réseau qui accroche : un second essai
      r = await lireListe();
    }
    repondu = !!r;
    if (r && (r.status === 401 || r.status === 404)) {
      D.fermer();
      lignes.clear();
      window.Appareil.memoire.vider(); // plus de compte ici : rien de lui ne reste sur l'appareil
      if (!racine()) return demo();
      location.replace(D.adresseConnexion() + location.hash); // session finie : la connexion, puis le même écran
      return new Promise(() => {});
    }
    const garde = r && r.ok ? null : await memoire; // sans réseau : la dernière liste vue
    if (!garde && (!r || !r.ok)) {
      // une panne n'est pas une démonstration : on le dit, sinon on croit ses données perdues
      D.mode = 'erreur';
      D.erreur = 'Pas de réseau, ou le serveur ne répond pas. Tes tournois sont bien gardés.';
      return prevenir();
    }
    const d = garde || (await r.json());
    if (!garde) window.Appareil.memoire.ecrire('pista', d);
    D.mode = 'live';
    poserListe(d);
    // le compte connecté : montré dans les réglages et quand la liste est vide (on voit tout de suite un mauvais compte)
    fetch('/api/me', { credentials: 'include' })
      .then(x => x.json())
      .then(x => {
        D.moi = x.user || null;
        D.compte = (x.user && x.user.email) || '';
        prevenir();
      })
      .catch(() => {});
    // le tournoi ouvert d'après la mémoire n'est plus celui du jour (fini, supprimé, autre compte)
    const jour = PI.M.enCours();
    if (auto && D.tid === auto && !D.simu && (!jour || jour.id !== auto)) D.fermer();
    ouvrirDuJour();
    prevenir();
  };
  function poserListe(d) {
    D.modeles = d.presets || [];
    D.mesModeles = d.mine || [];
    D.tournois = (d.tournaments || []).filter(t => !t.example);
    prevenir(); // la liste s'affiche tout de suite, sans attendre le direct
  }

  /* relire la liste (après une création, une copie, une suppression) */
  D.relire = async () => {
    if (D.mode !== 'live') return;
    const d = await fetch('/api/tournaments', { credentials: 'include' })
      .then(x => x.json())
      .catch(() => ({}));
    if (d.tournaments) {
      window.Appareil.memoire.ecrire('pista', d);
      D.tournois = d.tournaments.filter(t => !t.example);
    }
    prevenir();
  };
  D.fermer = () => {
    if (flux) flux.close();
    flux = null;
    D.tid = '';
    D.T = D.R = D.simu = null;
  };

  /* ---------- la simulation : une copie du tournoi, sur cet appareil seulement ---------- */
  const cleSimu = () => 'pista-simu-' + D.tid;
  const jouerSimu = T => {
    D.T = T;
    D.R = resoudre(T);
    ecrire(cleSimu(), { at: Date.now(), T });
    prevenir();
  };
  D.simuGardee = () => lire(cleSimu(), null);
  D.simuler = T => {
    D.simu = { reel: D.simu ? D.simu.reel : D.T, histo: [] };
    jouerSimu(T);
  };
  D.quitterSimu = () => {
    if (!D.simu) return;
    D.T = D.simu.reel;
    D.simu = null;
    D.R = resoudre(D.T);
    prevenir();
  };
  /* ---------- ouvrir un tournoi en direct ---------- */
  let flux = null,
    attendu = 0;
  function retenir(id) {
    clearTimeout(attendu);
    attendu = setTimeout(
      () => D.tid === id && serveur && window.Appareil.memoire.ecrire('pista-tournoi', { id, etat: serveur }),
      1500
    );
  }
  addEventListener('online', () => D.relire());
  D.ouvrir = id => {
    if (D.tid === id && D.T) return Promise.resolve();
    if (flux) flux.close();
    D.tid = id;
    D.T = D.simu = null;
    if (D.mode === 'demo') {
      if (id === PI.DEMO.ID) {
        serveur = PI.DEMO.etat();
        poser();
      } else prevenir(); // les autres tournois de démonstration n'ont que leur résumé
      return Promise.resolve();
    }
    const l = ligne(id);
    l.defait = null;
    serveur = null;
    D.rev = 0;
    D.connecte = false;
    D.enRoute = true;
    return new Promise(ok => {
      let brut = null;
      // le tournoi tel que cet appareil l'a vu la dernière fois, en attendant le direct
      window.Appareil.memoire
        .lire('pista-tournoi')
        .then(g => {
          if (!g || g.id !== id || D.tid !== id || D.T) return;
          serveur = g.etat;
          poser();
          ok();
        })
        .catch(() => {});
      const ouvrir = () => {
        flux = new EventSource('/api/t/' + encodeURIComponent(id) + '/events?diff=1');
        flux.onopen = () => {
          D.connecte = true;
          pomper(l);
        };
        flux.onmessage = ev => {
          try {
            recevoir(ev);
          } catch (e) {
            console.error(e);
            D.erreurDirect = e.message;
            prevenir();
          }
          ok();
        };
        const recevoir = ev => {
          const d = JSON.parse(ev.data);
          if (d.patch) {
            if (!brut || brut.rev !== d.base) {
              flux.close();
              brut = null;
              return ouvrir();
            }
            brut = { rev: d.rev, state: E.applyDiff(brut.state, d.patch) };
          } else brut = { rev: d.rev, state: d.state };
          const avant = serveur;
          serveur = migrer(PI.copie(brut.state));
          l.recus++;
          if (!l.envoyees.some(a => a.cid === d.cid)) {
            window.Socle.mouvement.distant();
            l.avant = null; // un autre a changé le tournoi : « Annuler » attend l'état du serveur
          }
          D.rev = d.rev;
          D.canUndo = !!d.canUndo;
          l.envoyees = l.envoyees.filter(a => {
            if (a.cid !== d.cid && (!a.rev || a.rev > d.rev)) return true;
            a.vue = true;
            reconnaitre(a, avant);
            return false;
          });
          D.connecte = true;
          D.enRoute = false;
          retenir(id);
          poser();
        };
        flux.onerror = () => {
          D.connecte = D.enRoute = false;
          prevenir();
          ok();
        };
      };
      ouvrir();
      setTimeout(() => {
        // pas de réponse du direct : la page continue quand même
        if (D.tid === id && D.enRoute) {
          D.enRoute = false;
          prevenir();
        }
        ok();
      }, 8000);
    });
  };

  /* ---------- agir ---------- */
  let nCid = 0;
  const moi = Math.random().toString(36).slice(2, 8),
    pause = ms => new Promise(ok => setTimeout(ok, ms)),
    jusqua = async (vrai, ms) => {
      for (const fin = Date.now() + ms; !vrai() && Date.now() < fin;) await pause(40);
    };
  /* ces actions tirent au sort ou fabriquent des numéros : seul le résultat du serveur compte, on l'attend */
  const AU_SERVEUR = new Set([
    'convoc/prepare',
    'convoc/ajouter',
    'draw/prepare',
    'draw/create',
    'draw/auto',
    'draw/flipRandom',
    'pairs/fictifs'
  ]);
  D.agir = (type, payload) => {
    if (!D.T) return Promise.reject(new Error('Aucun tournoi ouvert'));
    if (type === 'pairs/import')
      payload = Object.assign({}, payload, {
        list: payload.list.map(x => Object.assign({ id: 'p' + Math.random().toString(36).slice(2, 9) }, x))
      });
    const essai = PI.copie(D.T);
    try {
      moteur(essai).reduce(essai, { type, payload }); // refusée ici = refusée au serveur : on le dit tout de suite
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: e.message });
      return Promise.reject(e);
    }
    if (D.simu) {
      D.simu.histo = D.simu.histo.slice(-29).concat([D.T]);
      jouerSimu(essai);
      return Promise.resolve({ ok: true });
    }
    if (D.mode === 'demo') {
      PI.DEMO.historique.push(PI.copie(D.T));
      D.T = essai;
      D.R = resoudre(essai);
      prevenir();
      return Promise.resolve({ ok: true });
    }
    const l = ligne(D.tid),
      a = { type, payload, cid: moi + ++nCid, muette: AU_SERVEUR.has(type) };
    if (a.muette && l.file.concat(l.envoyees).some(x => x.type === type && !x.rev)) {
      horsLigne(); // la même attend déjà le réseau : pas deux tirages
      return Promise.reject(new Error('Déjà en attente'));
    }
    l.avant = D.T;
    l.file.push(a);
    const suite = a.muette ? new Promise((ok, ko) => (a.fini = { ok, ko })) : Promise.resolve({ ok: true });
    pomper(l);
    if (!a.muette) poser();
    return suite;
  };
  const horsLigne = () =>
    window.Socle.message({
      etat: 'hors-ligne',
      titre: 'Hors ligne',
      detail: 'L’action est gardée et partira au retour du réseau.',
      duree: 4000
    });
  const ici = l => D.tid === l.tid && serveur;
  /* envoie la ligne, une action à la fois : elles arrivent dans l'ordre où elles ont été faites */
  async function pomper(l) {
    if (l.occupee) return;
    clearTimeout(l.essai);
    let issue = 'ok';
    while (l.file.length && issue !== 'attente') {
      l.occupee = true;
      const a = l.file.shift();
      l.envoyees.push(a);
      garder(l);
      issue = await partir(l, a);
      if (issue === 'refus') rendre('refus');
      if (issue === 'ok' && PI.joueursPerimes) PI.joueursPerimes();
    }
    l.occupee = false;
    garder(l);
    if (issue === 'attente') l.essai = setTimeout(pomper, 8000, l);
    rendre(issue);
  }
  async function partir(l, a) {
    let r = null;
    // son terrain ou sa paire vient d'être ajouté : on attend son vrai numéro
    if (JSON.stringify(traduire(a.payload) || {}).includes('attente-'))
      await jusqua(() => !JSON.stringify(traduire(a.payload)).includes('attente-'), 4000);
    const corps = JSON.stringify({ type: a.type, payload: traduire(a.payload), cid: a.cid });
    try {
      r = await fetch('/api/t/' + encodeURIComponent(l.tid) + '/action', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        keepalive: corps.length < 20000, // fermer la page juste après n'arrête pas l'envoi
        body: corps
      });
    } catch (e) {
      r = null;
    }
    if (a.vue) {
      // le direct l'a déjà rapportée : inutile de la renvoyer
      if (a.fini) a.fini.ok({ ok: true });
      return 'ok';
    }
    if (!r || (r.status >= 502 && r.status <= 504)) {
      l.envoyees = l.envoyees.filter(x => x !== a);
      l.file.unshift(a);
      if (!a.dite) horsLigne();
      a.dite = true;
      if (a.fini) a.fini.ko(new Error('Hors ligne'));
      if (ici(l)) poser();
      return 'attente';
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(d.error || 'Action refusée');
      l.envoyees = l.envoyees.filter(x => x !== a);
      window.Socle.message({ etat: 'erreur', titre: e.message });
      if (ici(l)) poser();
      if (a.fini) a.fini.ko(e);
      return 'refus';
    }
    a.rev = d.rev || 1;
    if (D.rev >= a.rev && D.tid === l.tid) l.envoyees = l.envoyees.filter(x => x !== a);
    if (a.fini) {
      // le résultat arrive par le direct, juste après
      await jusqua(() => a.vue || D.tid !== l.tid || D.rev >= a.rev, 4000);
      a.fini.ok(d);
    }
    return 'ok';
  }
  addEventListener('online', () => lignes.forEach(pomper));

  /* défaire la dernière action (bandeau « Annuler ») */
  D.annuler = async () => {
    if (D.simu) {
      const avant = D.simu.histo.pop();
      if (avant) jouerSimu(avant);
      return;
    }
    if (D.mode === 'demo') {
      const avant = PI.DEMO.historique.pop();
      if (avant) {
        D.T = avant;
        D.R = resoudre(avant);
        prevenir();
      }
      return;
    }
    const l = ligne(D.tid),
      der = l.file.pop();
    if (der) {
      // pas encore partie : elle ne partira pas
      garder(l);
      return poser();
    }
    // l'écran d'avant revient tout de suite ; le serveur défait derrière
    if (l.avant) {
      l.defait = { etat: l.avant };
      l.avant = null;
      l.envoyees.forEach(a => (a.defaite = true));
      poser();
    }
    await jusqua(() => !l.occupee, 60000);
    l.occupee = true;
    const n = l.recus,
      r = await fetch('/api/t/' + encodeURIComponent(l.tid) + '/undo', {
        method: 'POST',
        credentials: 'include'
      }).catch(() => null);
    if (r && r.ok) await jusqua(() => l.recus > n || D.tid !== l.tid, 1500);
    l.defait = null;
    l.occupee = false;
    l.envoyees = l.envoyees.filter(a => !a.defaite);
    if (ici(l)) poser();
    if (r && r.ok) {
      if (PI.joueursPerimes) PI.joueursPerimes();
      rendre('ok');
    } else {
      rendre('refus');
      window.Socle.message({ etat: 'erreur', titre: 'Pas annulé', detail: 'Le serveur n’a pas répondu. Réessaie.' });
    }
    pomper(l);
  };

  const racine = () => location.pathname === '/';
  D.adresseConnexion = () =>
    racine() ? '/connexion' : '/club/acces.html?app=pista&retour=' + encodeURIComponent(location.pathname);

  function demo() {
    D.mode = 'demo';
    D.tournois = PI.DEMO.tournois();
    return D.ouvrir(PI.DEMO.ID).then(prevenir);
  }
})();
