/* Nouvelle /Buvette — buvette/mots.js : les commentaires sous une publication, un tournoi ou une rencontre
   (Figma 156:2223). Trois présentations, celles de l'affichage choisi : 'fil' (bulles et réponses décalées),
   'lignes' (sans bulle, le cœur à droite) et 'rapide' (le fil, avec six réactions à envoyer d'un toucher).
   Un commentaire est un message (coll. « msg », ref p:… ou r:…) ; rep : celui auquel il répond ; reBy : qui a réagi. */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    esc = BV.esc,
    Disc = window.Discussion;

  const jaime = m => (m.reBy || {})[D.moi];
  const nReactions = m => Object.values(m.reBy || {}).filter(Boolean).length;
  const contenu = m =>
    (m.ko && window.Autocollants.dessin(m.ko)) ||
    `${m.x ? `<p>${BV.texte(m.x)}</p>` : ''}${m.img ? `<button class="bv-photo" type="button" data-a="voirPhoto" data-src="${esc(BV.image(m.img))}" aria-label="Agrandir la photo"><img src="${esc(BV.image(m.img))}" alt="" loading="lazy"></button>` : ''}`;
  const coeur = m => {
    const n = nReactions(m),
      oui = !!jaime(m);
    return `<button class="bv-mot__geste" type="button" data-a="aimerMot" data-id="${esc(m.id)}" aria-pressed="${oui}" aria-label="${oui ? 'Ne plus aimer' : 'Aimer'} ce commentaire${n ? ', ' + n : ''}">${P('coeur')}${n ? BV.defile(n) : ''}</button>`;
  };
  const gestes = (m, avecCoeur) =>
    `<span class="bv-mot__gestes">${avecCoeur ? coeur(m) : ''}<button class="bv-mot__geste" type="button" data-a="repondre" data-id="${esc(m.id)}">Répondre</button><button class="bv-mot__geste" type="button" data-a="optionsMsg" data-id="${esc(m.id)}" aria-label="Options du commentaire">${P('plusdoptions')}</button></span>`;
  const mot = (m, style, reponse) =>
    `<div class="bv-mot${reponse ? ' bv-mot--reponse' : ''}" data-m="${esc(m.id)}" data-options${m.by === D.moi ? ' data-moi' : ''}><a href="#/adherent/${esc(m.by)}" aria-label="${esc(M.nom(m.by))}">${BV.visage(m.by, reponse ? 32 : '')}</a><div><div class="bv-mot__texte"><span class="bv-mot__qui"><b>${esc(m.by === D.moi ? 'Toi' : M.nom(m.by))}</b><span>${esc(BV.moment(m.at))}${m.mod ? ', modifié' : ''}</span></span>${contenu(m)}</div>${gestes(m, style !== 'lignes')}</div>${style === 'lignes' ? coeur(m) : ''}</div>`;

  /* les réponses se rangent sous le premier commentaire de leur échange */
  const arbre = l => {
    const par = new Map(l.map(m => [m.id, m])),
      racine = m => {
        let x = m;
        for (let i = 0; i < 20 && x.rep && par.has(x.rep) && x.rep !== m.id; i++) x = par.get(x.rep);
        return x;
      },
      g = new Map();
    l.forEach(m => {
      const r = racine(m);
      if (r === m) g.set(m.id, g.get(m.id) || []);
      else g.set(r.id, (g.get(r.id) || []).concat(m));
    });
    return l.filter(m => racine(m) === m).map(m => ({ m, reps: g.get(m.id) || [] }));
  };
  const TRIS = [
    ['recents', 'Récents'],
    ['aimes', 'Les plus aimés']
  ];
  const fil = (ref, style, vide) => {
    const l = M.fil(ref),
      tri = BV.F['tri ' + ref] === 'aimes' ? 'aimes' : 'recents',
      a = arbre(l).sort(
        (x, y) => (tri === 'aimes' && nReactions(y.m) - nReactions(x.m)) || (y.m.at || 0) - (x.m.at || 0)
      );
    if (!l.length) return `<div class="bv-mots-vide">${P('message')}<b>${esc(vide)}</b></div>`;
    return `${a.length > 2 ? BV.filtres('tri ' + ref, TRIS, tri) : ''}<div class="bv-mots" data-style="${style}">${a
      .map(({ m, reps }) => {
        const cle = 'reps ' + m.id,
          tout = BV.F[cle] === '1' || reps.length < 3,
          vues = tout ? reps : reps.slice(-1);
        return `<div class="bv-echange">${mot(m, style)}${tout ? '' : `<button class="bv-mot__suite" type="button" data-a="filtrer" data-de="${esc(cle)}" data-v="1">Voir ${reps.length - 1} autres réponses</button>`}${vues.map(r => mot(r, style, true)).join('')}</div>`;
      })
      .join(
        ''
      )}</div>${D.plusAnciens[ref] ? BV.bouton('Plus anciens', 'messagesAnciens', { attr: ` data-ref="${esc(ref)}"`, genre: 'discret' }) : ''}`;
  };
  const rapides = ref =>
    `<div class="di-emojis" role="group" aria-label="Réagir d’un toucher">${Disc.REACTIONS.map(x => `<button type="button" data-a="motRapide" data-ref="${esc(ref)}" data-v="${x}" aria-label="Commenter ${x}">${x}</button>`).join('')}</div>`;
  B.mots = (ref, { style = 'fil', titre = 'Commentaires', vide = 'Lance la discussion' } = {}) => {
    const n = M.fil(ref).length;
    return B.groupe(
      titre,
      (style === 'rapide' ? rapides(ref) : '') + fil(ref, style, vide),
      n ? `<span>${n}</span>` : ''
    );
  };
  /* les commentaires repliés sur une ligne */
  B.motsReplies = (ref, cle) => {
    const l = M.fil(ref),
      der = l[l.length - 1];
    return B.deplier(
      cle,
      {
        picto: 'message',
        titre: l.length ? BV.pluriel(l.length, 'commentaire') : 'Commenter',
        detail: der ? `${BV.prenom(M.nom(der.by))} : ${BV.net(der.x) || 'Photo'}`.slice(0, 60) : ''
      },
      `${l.length ? fil(ref, 'lignes', '') : ''}${B.ecrire(ref)}`
    );
  };
  B.ecrire = (ref, invite = 'Ton commentaire') => Disc.bandeau(ref) + Disc.champ(ref, invite);

  /* ---------- gestes ---------- */
  BV.A.aimerMot = d =>
    D.modifier('msg', d.id, m => {
      m.reBy = m.reBy || {};
      if (m.reBy[D.moi]) delete m.reBy[D.moi];
      else m.reBy[D.moi] = '❤️';
    });
  BV.A.motRapide = d =>
    D.modifier('msg', BV.nouvelId('m'), o => Object.assign(o, { ref: d.ref, by: D.moi, at: Date.now(), x: d.v }));
  /* ---------- depuis le mur : la page, ou un panneau par-dessus (affichage C) ---------- */
  const dansPanneau = ref =>
    `<div data-mots="${esc(ref)}">${rapides(ref)}${fil(ref, 'rapide', 'Lance la discussion')}</div>`;
  BV.A.commenter = d => {
    const p = D.get('post', d.id);
    if (!p) return;
    if (BV.affichage('publication') !== 'c') return (location.hash = BV.lienPub(p));
    const ref = 'p:' + p.id;
    BV.panneau(
      'Commentaires',
      dansPanneau(ref),
      `<div class="bv-panneau-ecrire"><div data-reponse="${esc(ref)}">${Disc.bandeau(ref)}</div>${Disc.champ(ref, 'Ton commentaire')}</div>`,
      { sous: M.titre(p) || M.nom(M.auteur(p)) }
    );
  };
  /* le panneau ouvert suit ce qui arrive */
  BV.apresDessin.push(() => {
    const d = document.getElementById('bv-panneau'),
      z = d && d.open && d.querySelector('[data-mots]');
    if (!z) return;
    z.outerHTML = dansPanneau(z.dataset.mots);
    const r = d.querySelector('[data-reponse]');
    if (r) r.innerHTML = Disc.bandeau(r.dataset.reponse);
  });
})();
