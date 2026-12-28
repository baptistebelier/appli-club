/* /Vestiaire — casiers/ko-mots.js : ce que Kō dit sur l'accueil, d'après ce qui est coché. Rien que du calcul, testé sans navigateur.
   dire(etat, aujourd'hui, heure, prénom) → { ko : image de buvette/ko, titre, texte }. Le premier cas vrai gagne, du plus rare au plus courant.
   Jamais de reproche : un oubli se dit sans insister. Plusieurs façons de le dire : elles changent avec le jour, pas à chaque geste. */
(function (racine, faire) {
  if (typeof module === 'object' && module.exports) module.exports = faire(require('./regles.js'));
  else racine.VKo = faire(racine.VRegles);
})(typeof self !== 'undefined' ? self : this, function (V) {
  const PALIERS = [7, 14, 30, 100, 200, 365];
  const jours = n => `${n} jour${n > 1 ? 's' : ''}`;
  const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
  const nombre = n => NOMBRES[n] || String(n);
  const grand = t => t[0].toUpperCase() + t.slice(1);

  function dire(e, auj, heure, prenom = '') {
    const coches = [...new Set(e.casiers.flatMap(c => V.cochesDe(e, c)))].filter(d => d <= auj).sort(),
      prevus = V.servis(e).filter(c => V.attendu(e, c, auj)),
      restent = prevus.filter(c => !V.fait(e, c, auj)),
      faits = V.compte(e, [auj]),
      suite = V.serieGenerale(e, auj).n,
      dernier = coches[coches.length - 1],
      absence = dernier ? V.ecart(dernier, auj) : 0,
      auChoix = l => l[V.ecart('2026-01-01', auj) % l.length],
      m = (ko, titre, texte) => ({ ko, titre, texte });

    /* ---------- rien n'a jamais été coché ---------- */
    if (!dernier) {
      const debut = e.casiers.map(c => c.cree).sort()[0] || auj;
      return V.ecart(debut, auj) < 2
        ? m('emoji-je-croise-les-doigts', 'Coche ta première case', 'Touche la case d’un casier quand c’est fait.')
        : m('allez', 'On commence petit ?', 'Rien de coché pour l’instant. Choisis le plus facile, et c’est lancé.');
    }
    /* ---------- tout est fait, ou rien n'est prévu ---------- */
    if (!prevus.length)
      return faits
        ? m('emoji-cool', 'Même un jour de repos', 'Rien n’était prévu, et tu as coché quand même.')
        : m('dodo', 'Repos aujourd’hui', 'Aucun casier prévu. Ta série ne bouge pas.');
    if (!restent.length) {
      if (PALIERS.includes(suite)) return m('champion', `${jours(suite)} de suite !`, 'Et tout est coché. Chapeau.');
      if (prevus.length === 1) return m('high-five', 'C’est coché !', `${prevus[0].nom}, c’est fait pour aujourd’hui.`);
      const fin = suite > 1 ? `${jours(suite)} de suite. À demain.` : 'Tu peux souffler. À demain.';
      if (heure >= 21) return m('dodo', 'Bonne nuit', `Tout est coché. ${fin}`);
      return auChoix([
        m('trop-content', 'Tout est coché !', fin),
        m('emoji-confettis', 'Journée pleine !', fin),
        m('victoire', 'Carton plein !', fin)
      ]);
    }
    /* ---------- une partie est faite ---------- */
    if (faits) {
      if (restent.length === 1) return m('allez', 'Plus qu’un !', `Il reste ${restent[0].nom} pour tout cocher.`);
      return auChoix([
        m('emoji-clin-doeil', 'C’est bien parti', `Encore ${nombre(restent.length)}, quand tu veux.`),
        m('high-five', 'Bien joué', `${grand(nombre(faits))} de fait, encore ${nombre(restent.length)}.`)
      ]);
    }
    /* ---------- rien aujourd'hui, mais il y a une histoire ---------- */
    if (absence > 14)
      return m(
        'gros-coeur',
        prenom ? `Te revoilà, ${prenom} !` : 'Te revoilà !',
        (e.troph || {}).retour1 ? 'Une case, et c’est reparti.' : 'Une case, et tu gagnes le trophée du retour.'
      );
    if (absence > 1 && !suite)
      return m('gros-coeur', 'On s’y remet ?', 'Une seule case aujourd’hui, et une nouvelle série démarre.');
    if (PALIERS.includes(suite + 1))
      return m('emoji-en-feu', 'Tu y es presque', `Une case, et ça fait ${jours(suite + 1)} de suite.`);
    if (absence > 1)
      return m('emoji-cool', 'Petite pause', `Ta série de ${jours(suite)} tient toujours. Une case la prolonge.`);
    if (heure >= 18 && suite > 1)
      return m(
        'emoji-je-croise-les-doigts',
        'Il reste la soirée',
        `${jours(suite)} de suite : une case, et ça continue.`
      );
    if (heure >= 5 && heure < 11)
      return m(
        'pause-cafe',
        prenom ? `Bonjour ${prenom}` : 'Bonjour',
        prevus.length > 1
          ? `${grand(nombre(prevus.length))} casiers t’attendent. Tu commences par lequel ?`
          : `${prevus[0].nom} t’attend aujourd’hui.`
      );
    return auChoix([
      m('je-me-prepare', 'Prêt quand tu l’es', 'Une petite case pour lancer la journée ?'),
      m('allez', 'Allez, une première', `Et si tu commençais par ${prevus[0].nom} ?`)
    ]);
  }

  /* quand on touche Kō : une astuce, puis la suivante */
  const ASTUCES = [
    'Un appui long sur un jour du calendrier permet de noter un détail.',
    'Un oubli par semaine ne casse pas ta série. Ça se règle dans Réglages.',
    'Tu as oublié de cocher hier ? Touche le jour dans la semaine, juste au-dessus.',
    'En vacances ? Mets un casier en pause : sa série t’attend.',
    'Glisse tes casiers pour mettre le plus important en premier.',
    'De tes casiers, tes amis ne voient que les séries que tu choisis.',
    'Un grand but ? Range-le dans Projets : il avance quand tu coches.',
    'Même sans réseau, tu peux cocher. Tout part quand il revient.'
  ];
  return { dire, ASTUCES };
});
