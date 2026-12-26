/* /Vestiaire — casiers/moments.js : le premier lancement, et ce qu'on fête quand une série ou un trophée tombe.
   Kō ne vient qu'à ces deux moments : au premier lancement, et pour les grandes séries. */
(function () {
  const VE = window.VE,
    { D, A, V, esc } = VE;
  const ko = (nom, t) =>
    `<img class="ve-ko" src="buvette/ko/${nom}.webp" width="${t}" height="${t}" alt="" decoding="async">`;

  /* ---------- premier lancement ---------- */
  let choix = ['Sport', 'Nourriture', 'Lecture'],
    passe = false;
  VE.premierLancement = () => !passe && !D.etat.casiers.length && !D.etat.depuis;
  const IDEES = () => VE.IDEES.filter(i => ['Sport', 'Nourriture', 'Lecture', 'Sommeil'].includes(i.nom));
  VE.PREMIER = {
    corps: () =>
      `<div class="ve-accueil">${ko('emoji-salut', 128)}<h1 class="t-ecran">Ouvre ton vestiaire</h1><p class="t-petit t-second">Un casier par habitude. Tu coches quand c’est fait.</p></div>` +
      VE.section(
        'Tes premiers casiers',
        VE.liste(
          IDEES().map(i =>
            VE.ligne({
              avant: VE.tuile(i),
              titre: i.nom,
              a: 'choisirPremier',
              data: `data-v="${i.nom}" tabindex="-1"`,
              fin: VE.coche(i, choix.includes(i.nom), 'choisirPremier', `data-v="${i.nom}"`)
            })
          )
        )
      ) +
      '<p class="t-petit t-second ve-centre">Les objectifs s’ajoutent plus tard, si tu en veux.</p>',
    pied: () => VE.bouton('Commencer', 'commencer', { genre: 'principal' })
  };
  A.choisirPremier = d => {
    choix = choix.includes(d.v) ? choix.filter(x => x !== d.v) : [...choix, d.v];
    VE.redessiner();
  };
  A.commencer = () => {
    passe = true;
    VE.tenter(
      IDEES()
        .filter(i => choix.includes(i.nom))
        .map(i => ({ t: 'casier', c: VE.neuf(i) }))
    );
    VE.dessiner(true);
    VE.lireInvitation();
  };

  /* ---------- fêter ---------- */
  const GRANDS = {
    suite30: 'Un mois entier',
    suite100: 'Cent jours',
    suite200: 'Deux cents jours',
    suite365: 'Une année entière'
  };
  VE.feter = () => {
    const l = V.nouveaux(D.etat, D.auj());
    if (!l.length) return;
    VE.tenter({ t: 'troph', ids: l.map(t => t.id), d: D.auj() });
    const grand = l.filter(t => GRANDS[t.id]).pop();
    if (grand) return moment(grand);
    const t = l[l.length - 1];
    window.Socle.message({
      etat: 'reussi',
      titre: l.length > 1 ? `${l.length} trophées gagnés` : `Trophée gagné : ${t.nom}`,
      detail: l.length > 1 ? l.map(x => x.nom).join(', ') : t.phrase,
      action: { nom: 'Voir', faire: h => (h.fermer(), VE.fermer(), VE.aller('trophees')) }
    });
  };
  function moment(t) {
    const d = document.getElementById('ve-moment');
    VE.fermer();
    d.dataset.texte = `${t.cible} jours de suite dans mon /Vestiaire`;
    d.innerHTML = `<div class="ve-moment__corps">${ko('trop-content', 200)}<p class="ve-moment__nombre">${t.cible}</p><h1 class="t-ecran">jours de suite</h1><p class="t-petit t-second">${esc(GRANDS[t.id])}. Tu gagnes la plaque ${t.cible}.</p></div><div class="ve-moment__pied"><button class="bouton bouton--principal bouton--plein" type="button" data-a="finMoment">Continuer</button>${navigator.share ? VE.bouton('Partager', 'partagerMoment', { picto: 'partager' }) : ''}</div>`;
    d.showModal();
  }
  A.finMoment = () => document.getElementById('ve-moment').close();
  A.partagerMoment = () =>
    navigator.share({ text: document.getElementById('ve-moment').dataset.texte }).catch(() => {});
})();
