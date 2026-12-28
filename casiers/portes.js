/* /Vestiaire — casiers/portes.js : le deuxième affichage de l'accueil, les portes de casier (maquette Figma 241:609).
   Fermée tant que ce n'est pas validé, ouverte et en couleur après. Toucher une porte fermée valide ; toucher une porte ouverte
   montre le détail, et sa coche la referme ; rester appuyé ouvre le détail à tout moment (data-long, calendrier.js).
   L'affichage par défaut reste la liste de cartes (jour.js). Le choix est retenu sur l'appareil. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const CLE = 'vestiaire-affichage',
    CHOIX = [
      ['a', 'menu', 'La liste', 'Une carte par casier, avec sa coche'],
      ['b', 'cadenas', 'Les portes de casier', 'Touche une porte pour l’ouvrir, reste appuyé pour le détail']
    ];
  let choisi = '';
  try {
    choisi = localStorage.getItem(CLE) || '';
  } catch (e) {
    /* stockage interdit : le choix tient jusqu'à la fermeture */
  }
  VE.affichage = page => (page === 'aujourdhui' ? (choisi === 'b' ? 'b' : 'a') : '');
  VE.boutonAffichage = () =>
    `<button class="bouton-picto bouton-picto--creux" type="button" data-a="affichage" aria-label="Affichage : ${CHOIX.find(x => x[0] === VE.affichage('aujourdhui'))[2]}" title="Changer d’affichage">${P('filtre')}</button>`;
  A.affichage = () =>
    VE.panneau(
      'Affichage',
      `<div class="liste ve-liste" role="group" aria-label="Choisir l’affichage">${CHOIX.map(
        ([v, picto, nom, detail]) => {
          const ici = v === VE.affichage('aujourdhui');
          return `<button class="ligne" type="button" data-a="choisirAffichage" data-v="${v}" aria-pressed="${ici}"${ici ? ' aria-selected="true"' : ''}>${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${nom}</span><span class="ligne__detail">${detail}</span></span>${ici ? P('cocher') : ''}</button>`;
        }
      ).join('')}</div>`,
      { sous: 'Retenu pour l’accueil, sur cet appareil' }
    );
  A.choisirAffichage = d => {
    choisi = d.v;
    try {
      localStorage.setItem(CLE, d.v);
    } catch (e) {
      /* voir plus haut */
    }
    VE.fermer();
    VE.redessiner();
  };

  /* où en est le casier aujourd'hui, de 0 à 1 ; sans rien de noté, son seul objectif en cours. null : rien à mesurer */
  function avance(c, d) {
    const n = !c.obj ? 0 : c.obj.par === 's' ? V.total(D.etat, c, V.semaine(d)) : V.quantite(D.etat, c, d),
      l = V.proposes(D.etat, c.id);
    if (n) return Math.min(1, n / c.obj.n);
    return l.length === 1 ? V.part(D.etat, l[0]) : c.obj ? 0 : null;
  }
  function porte(c, d) {
    const on = V.fait(D.etat, c, d),
      part = avance(c, d),
      detail = VE.etatDuJour(c, d),
      ids = `data-id="${c.id}" data-d="${d}"`,
      nom = `<span class="ve-porte__nom">${esc(c.nom)}</span>`,
      texte = `<span class="ve-porte__detail">${esc(detail)}</span>`;
    // le battant garde sa place dans la page quand la porte s'ouvre : c'est lui qui tourne
    return `<div class="ve-porte" ${VE.fond(c.c)}${on ? ' data-fait' : ''}${on || V.prevu(c, d) ? '' : ' data-repos'}><button class="ve-porte__corps" type="button" data-a="porte" data-long ${ids} data-cle="carte-${c.id}" aria-label="${esc(`${c.nom}, ${on ? 'fait' : 'à faire'}. ${detail}`)}"><span class="ve-porte__dedans">${P(c.p)}<span class="ve-porte__textes">${nom}${texte}</span></span><span class="ve-porte__battant"${part ? ' data-commence' : ''}><span class="ve-porte__grille"></span><span class="ve-porte__loquet"></span><span class="ve-porte__textes"><span class="ve-porte__tete">${P(c.p)}${nom}</span>${texte}${part == null ? '' : VE.jauge(part)}</span></span></button>${on ? `<button class="ve-porte__coche" type="button" role="checkbox" aria-checked="true" aria-label="${esc(c.nom)}" data-a="cocher" ${ids} data-cle="coche-${c.id}"><span>${P('cocher')}</span></button>` : ''}</div>`;
  }
  VE.portes = (l, d) => `<div class="ve-portes">${l.map(c => porte(c, d)).join('')}</div>`;
  A.porte = d => {
    const c = V.casier(D.etat, d.id);
    if (!c) return;
    // ouverte : son détail. Une quantité à atteindre en entier : on demande combien plutôt que de l'inventer
    const tout = c.obj && c.obj.par === 'j' && c.obj.des === 'tout';
    if (V.fait(D.etat, c, d.d) || tout) VE.noter(d.id, d.d);
    else A.cocher(d);
  };
})();
