/* /Vestiaire — casiers/humeurs.js : l'humeur, demandée quand on coche la case du jour, si le casier le veut (c.hum).
   Toujours facultative : fermer le panneau suffit. Chaque choix s'enregistre aussitôt. */
(function () {
  const VE = window.VE,
    { D, A, V, esc } = VE;
  /* clé (regles.js) : [nom, autocollant de Kō] */
  VE.HUMEURS = {
    triste: ['Triste', 'tristesse'],
    colere: ['En colère', 'rage'],
    decu: ['Déçu', 'bougon'],
    stresse: ['Stressé', 'panique'],
    fatigue: ['Fatigué', 'a-bout'],
    bof: ['Bof', 'et-alors'],
    surpris: ['Surpris', 'surpris'],
    calme: ['Calme', 'emoji-innocent'],
    content: ['Content', 'clin-doeil'],
    motive: ['Motivé', 'emoji-en-feu'],
    fier: ['Fier', 'emoji-cool'],
    heureux: ['Heureux', 'trop-content']
  };
  VE.basculer = (l, k) => ((l || []).includes(k) ? l.filter(x => x !== k) : [...(l || []), k]);
  VE.choixHumeurs = (choisies, a) =>
    `<div class="ve-humeurs" role="group" aria-label="Humeur">${V.HUMEURS.map(k => `<button type="button" role="checkbox" aria-checked="${(choisies || []).includes(k)}" data-a="${a}" data-v="${k}">${VE.ko(VE.HUMEURS[k][1], 52)}<span>${VE.HUMEURS[k][0]}</span></button>`).join('')}</div>`;

  let H = null;
  const valeur = () => V.valeur(D.etat, V.casier(D.etat, H.id), H.d);
  const peindre = () =>
    VE.panneau('Tu te sens comment ?', VE.choixHumeurs((valeur() || {}).h, 'humeur'), {
      sous: `${V.casier(D.etat, H.id).nom}, c’est coché. Choisis-en une ou plusieurs.`,
      pied: VE.bouton((valeur() || {}).h ? 'C’est noté' : 'Pas maintenant', 'finHumeur', {
        genre: (valeur() || {}).h ? 'principal' : 'surface'
      })
    });
  /* seulement aujourd'hui et quand la case vient d'être cochée ; une grande série se fête d'abord */
  VE.demanderHumeur = (id, d) => {
    const c = V.casier(D.etat, id),
      fete = document.getElementById('ve-moment');
    if (!c || !c.hum || d !== D.auj() || !V.fait(D.etat, c, d)) return;
    H = { id, d };
    if (fete.open) fete.addEventListener('close', peindre, { once: true });
    else peindre();
  };
  A.humeur = d => {
    const v = valeur();
    if (!v) return VE.fermer(); // le casier ou la case a changé entre-temps sur un autre appareil
    if (VE.tenter({ t: 'jour', id: H.id, d: H.d, v: { ...v, h: VE.basculer(v.h, d.v) } })) peindre();
    VE.redessiner();
  };
  A.finHumeur = () => VE.fermer();

  /* sur la fiche du casier : ce qui revient le plus dans le mois affiché */
  VE.mesHumeurs = (c, mois) => {
    const jours = Object.entries(D.etat.jours[c.id] || {}).filter(
        ([d, v]) => d.slice(0, 7) === mois.slice(0, 7) && v.h
      ),
      l = V.HUMEURS.map(k => [k, jours.filter(([, v]) => v.h.includes(k)).length])
        .filter(x => x[1])
        .sort((a, b) => b[1] - a[1]);
    if (!l.length && !c.hum) return '';
    return VE.section(
      'Mes humeurs du mois',
      l.length
        ? VE.liste(
            l.map(([k, n]) =>
              VE.ligne({
                avant: VE.ko(VE.HUMEURS[k][1], 40),
                titre: VE.HUMEURS[k][0],
                plus: VE.jauge(n / l[0][1], c.c),
                fin: VE.puce(VE.pluriel(n, 'jour'))
              })
            )
          )
        : `<div class="carte"><p class="t-petit t-second">${esc('Elles s’ajoutent ici quand tu en notes une.')}</p></div>`
    );
  };
})();
