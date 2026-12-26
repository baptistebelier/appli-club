/* Nouvelle /Pista — pista/avis-joueurs.js : ce que les joueurs disent d'un tournoi terminé (26/12/2026).
   Ils notent depuis /Buvette (organisation, horaires, niveau) ; seul le juge-arbitre lit. Serveur : /api/pista/avis (lib/avis.js). */
(function () {
  const PI = window.PI,
    D = PI.D,
    esc = PI.esc,
    A = window.AvisEleves,
    lus = {};
  const DEMO = {
    n: 2,
    orga: 5,
    horaires: 4,
    niveau: 4.5,
    l: [
      { nom: 'P100 de Noël', p: 'Inès', orga: 5, horaires: 4, niveau: 5, txt: 'Superbe journée, merci !' },
      { nom: 'P100 de Noël', p: 'Hugo', orga: 5, horaires: 4, niveau: 4, txt: '' }
    ]
  };
  const LIGNES = [
    ['orga', 'L’organisation'],
    ['horaires', 'Les horaires'],
    ['niveau', 'Le niveau']
  ];
  /* tid vide : tous mes tournois */
  PI.avisJoueurs = (tid = '') => {
    if (D.mode !== 'live') lus[tid] = DEMO;
    else if (!(tid in lus)) {
      lus[tid] = null;
      PI.appel('/api/pista/avis?t=' + encodeURIComponent(tid)).then(
        r => {
          lus[tid] = r;
          if (r.n) PI.redessiner();
        },
        () => {} // un plus : le tournoi s'affiche sans
      );
    }
    const r = lus[tid];
    if (!r || !r.n) return '';
    const mots = r.l.filter(a => a.txt).slice(0, 30);
    return `<h2 class="pi-section">L’avis des joueurs</h2><div class="av-carte"><div class="av-moyennes">${LIGNES.map(
      ([k, nom]) =>
        `<p><span>${nom}</span>${A.etoiles(r[k])}<b>${r[k].toLocaleString('fr-FR', { minimumFractionDigits: 1 })}</b></p>`
    ).join('')}</div><p class="av-quand">${PI.pluriel(r.n, 'joueur a répondu', 'joueurs ont répondu')}</p>${
      mots.length
        ? `<div class="av-liste">${mots.map(a => `<article class="av-rangee"><header><b>${esc(a.p || 'Un joueur')}</b>${tid ? '' : `<span class="av-quand">${esc(a.nom)}</span>`}</header><p class="av-texte">${esc(a.txt).replace(/\n/g, '<br>')}</p></article>`).join('')}</div>`
        : ''
    }</div>`;
  };
})();
