/* Nouvelle /Buvette — buvette/noter.js : les avis (26/12/2026, Figma 216:2).
   Sur la fiche d'un enseignant : les tickets, « Lire tous les avis » et « Donner mon avis » pour qui a déjà pris un cours avec lui
   (soi ou son enfant). Sur un tournoi terminé : trois notes pour qui l'a joué.
   Serveur : /api/public/avis, /api/avis/mien, /api/public/resa/avis (le jeton dit qui note), /api/avis/tournoi. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    A = window.AvisEleves,
    live = () => D.mode === 'live',
    enc = encodeURIComponent,
    lus = {}; // enseignant ou tournoi → ce que le serveur a répondu
  const lire = (cle, demander, demo) => {
    if (cle in lus) return lus[cle];
    if (!live()) return (lus[cle] = demo());
    lus[cle] = null;
    demander().then(
      r => {
        lus[cle] = r;
        BV.redessiner();
      },
      () => {} // les avis ne sont qu'un plus : la fiche reste entière sans eux
    );
    return null;
  };
  const publics = (k, nb) => D.api(`/api/public/avis?ou=fiche&c=${enc(D.club)}&k=${enc(k)}&nb=${nb}`);
  const rate = e =>
    window.Socle.message({
      etat: 'erreur',
      titre: 'Pas fait',
      detail: e.status ? e.message : 'Vérifie ta connexion, puis réessaie.'
    });
  const mien = k => (lus['m ' + k] || {}).l || [];

  /* ---------- la fiche de l'enseignant ---------- */
  BV.avisProf = k => {
    const d = lire(
      'p ' + k,
      () => publics(k, 3),
      () => A.demo(M.nom(k))
    );
    lire(
      'm ' + k,
      () => D.api(`/api/avis/mien?c=${enc(D.club)}&k=${enc(k)}`),
      () => ({ l: [{ moi: true, prenom: BV.prenom(M.nom(D.moi)), note: 0, t: 'demo' }] })
    );
    const l = mien(k),
      donner = l
        .map((x, i) =>
          BV.bouton(
            x.moi
              ? x.note
                ? 'Changer mon avis'
                : 'Donner mon avis'
              : x.note
                ? `Changer l’avis de ${x.prenom}`
                : `Donner l’avis de ${x.prenom}`,
            'noterProf',
            { id: k, plein: true, picto: 'etoile', attr: ` data-i="${i}"` }
          )
        )
        .join('');
    if (!(d && d.n) && !donner) return '';
    return B.groupe(
      'Les avis',
      `<div class="pile">${
        d && d.n
          ? A.tickets(d, { lire: BV.bouton(`Lire les ${d.n} avis`, 'lireAvisProf', { id: k, plein: true }) })
          : ''
      }${donner}</div>`
    );
  };
  /* un panneau dont le contenu vient du serveur : il s'ouvre au toucher et se remplit ensuite. Rend son corps et ce qui a
     été lu, ou rien s'il a été fermé ou si la lecture a échoué. */
  const panneauLu = async (titre, demander) => {
    const p = BV.panneau(titre, `<div data-lu>${window.Socle.attendre('Chargement')}</div>`),
      zone = p.querySelector('[data-lu]'),
      la = () => zone.isConnected && p.open && p.dataset.sortie === undefined;
    try {
      const r = await demander();
      if (la()) return { p, zone, r };
    } catch (e) {
      if (!la()) return;
      BV.fermerPanneau();
      rate(e);
    }
  };
  // rien à rendre : le bouton n'est pas tenu, un panneau refermé pendant la lecture peut se rouvrir
  BV.A.lireAvisProf = d => void lireTous(d);
  BV.A.noterProf = d => void noterProf(d);
  const lireTous = async d => {
    const o = await panneauLu('Tous les avis', async () => (live() ? publics(d.id, 500) : lus['p ' + d.id]));
    if (o) o.zone.innerHTML = A.chiffres(o.r);
  };
  const noterProf = async d => {
    const x = mien(d.id)[+d.i];
    if (!x) return;
    const adresse = '/api/public/resa/avis';
    const o = await panneauLu('Ton avis', async () =>
      live()
        ? D.api(`${adresse}?t=${enc(x.t)}`)
        : { coach: M.nom(d.id), prenom: x.prenom, seances: 12, depuis: BV.auj().slice(0, 7) }
    );
    if (!o) return;
    const { p, zone, r: info } = o;
    zone.innerHTML = '';
    A.donner(zone, {
      info,
      titre: A.titrer(p),
      ko: n => `buvette/ko/${n}.webp`,
      envoyer: b => (live() ? D.api(adresse, { t: x.t, ...b }) : {}),
      retirer: () => (live() ? D.api(adresse, { t: x.t, retirer: true }) : {}),
      fini: () => {
        BV.fermerPanneau();
        if (live()) ['p ', 'm '].forEach(y => delete lus[y + d.id]);
        BV.redessiner();
      }
    });
  };

  /* ---------- un tournoi terminé ---------- */
  const LIGNES = [
    ['orga', 'L’organisation'],
    ['horaires', 'Les horaires'],
    ['niveau', 'Le niveau des tableaux']
  ];
  BV.avisTournoi = o => {
    const t = o.j.tid;
    if (o.e !== 'fini' || !t) return '';
    const r = lire(
      't ' + t,
      () => D.api(`/api/avis/tournoi?c=${enc(D.club)}&t=${enc(t)}`),
      () => ({ peut: true, note: null })
    );
    return r && r.peut
      ? BV.bouton(r.note ? 'Changer mon avis' : 'Donner mon avis', 'noterTournoi', {
          id: o.p.id,
          plein: true,
          picto: 'etoile',
          attr: ` data-t="${BV.esc(t)}"`
        })
      : '';
  };
  BV.A.noterTournoi = d => {
    const deja = (lus['t ' + d.t] || {}).note || {},
      v = { orga: deja.orga || 0, horaires: deja.horaires || 0, niveau: deja.niveau || 0 },
      p = BV.panneau(
        'Ce tournoi t’a plu ?',
        `<div class="av-form"><div class="av-tournoi">${LIGNES.map(([k, nom]) => `<div><span>${nom}</span>${A.noteur(k, v[k], nom)}</div>`).join('')}</div>${BV.champ('avis', 'Un mot, si tu veux', deja.texte || '', { long: true, max: 600 })}<p class="t-petit t-second">Seule l’organisation du tournoi lit ton avis, avec ton prénom.</p></div>`,
        `<button class="bouton bouton--principal bouton--plein" type="button" data-envoyer>${P('envoyer')}<span class="bouton__nom">Envoyer mon avis</span></button>`,
        { sous: M.titre(D.get('post', d.id)) }
      ),
      corps = p.querySelector('.av-form');
    corps.onclick = ev => {
      const b = ev.target.closest('[data-av-note] button');
      if (!b) return;
      v[b.parentElement.dataset.avNote] = +b.dataset.v;
      A.noter(b, +b.dataset.v);
    };
    p.querySelector('[data-envoyer]').onclick = async ev => {
      if (LIGNES.some(([k]) => !v[k]))
        return window.Socle.message({ etat: 'erreur', titre: 'Donne une note aux trois lignes.' });
      const note = { ...v, texte: corps.querySelector('textarea').value.trim() };
      try {
        await window.Socle.occupe(ev.currentTarget, async () => {
          if (live()) await D.api('/api/avis/tournoi', { c: D.club, t: d.t, ...note });
        });
      } catch (e) {
        return rate(e);
      }
      lus['t ' + d.t] = { peut: true, note };
      BV.fermerPanneau();
      BV.redessiner();
      BV.dire('Merci !', 'L’organisation lira ton avis.');
    };
  };
})();
