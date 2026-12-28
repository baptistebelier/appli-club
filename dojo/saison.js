/* Nouvelle /Dojo — dojo/saison.js : la saison d'un élève (rétroplanning, collection retro).
   L'enseignant prépare des périodes, des objectifs et des tournois ; « Proposer » fige une copie (pub) que l'élève
   voit dans /Buvette et accepte ou commente. Tant que ce n'est pas proposé de nouveau, il garde l'ancienne copie. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc;
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });
  const TYPES = { tech: 'Technique', tact: 'Tactique', perf: 'Résultat' };
  const ROLES = { prepa: 'Préparation', perf: 'Objectif' };
  const COUL = ['bleu', 'vert', 'rose'];
  const copie = r => {
    const o = {};
    ['titre', 'debut', 'fin', 'mesos', 'objectifs', 'tournois'].forEach(c => (o[c] = DJ.copie(r[c])));
    return o;
  };
  const de = k =>
    D.liste('retro')
      .filter(r => r.to === k)
      .sort((a, b) => String(b.debut).localeCompare(String(a.debut)))[0];
  const periode = x => `Du ${DJ.jourMois(x.debut)} au ${DJ.jourMois(x.fin)}`;
  /* où en est l'accord de l'élève : [couleur, mot], ou rien s'il n'a pas de saison */
  const etat = r =>
    !r.v
      ? ['neutre', 'Brouillon']
      : r.pub && JSON.stringify(copie(r)) !== JSON.stringify(r.pub)
        ? ['attention', 'À proposer']
        : r.etat === 'accepte'
          ? ['reussi', 'Acceptée']
          : r.etat === 'modif'
            ? ['attention', 'Changement demandé']
            : ['neutre', 'En attente'];
  DJ.etatSaison = k => {
    const r = de(k);
    return r ? etat(r) : null;
  };
  const etiquette = r => {
    const [genre, mot] = etat(r);
    return `<span class="etiquette etiquette--${genre}">${genre === 'reussi' ? P('cocher') : genre === 'attention' ? P('attention') : ''}${mot}</span>`;
  };
  const tri = (l, c) => (l || []).slice().sort((a, b) => String(a[c]).localeCompare(String(b[c])));
  const encours = m => DJ.auj() >= m.debut && DJ.auj() <= m.fin;

  /* ---------- la partie « Saison » de la fiche ---------- */
  DJ.ongletSaison = k => {
    const r = de(k),
      B = DJ.B;
    if (!r)
      return DJ.etat(
        'agenda',
        'Pas encore de saison',
        'Pose les grandes périodes, les objectifs et les tournois de l’année.',
        `<button class="bouton bouton--discret" type="button" data-a="saison" data-id="${esc(k)}">${P('plus')}<span class="bouton__nom">Préparer sa saison</span></button>`
      );
    const rep = r.rep && r.rep.v === r.v ? r.rep : null,
      mesos = tri(r.mesos, 'debut'),
      tournois = tri(r.tournois, 'date');
    /* l : [élément, titre, détail] */
    const bloc = (sorte, titre, picto, l) => {
      const attrs = `data-a="etape" data-r="${esc(r.id)}" data-sorte="${sorte}"`;
      return (
        B.partie(titre, { nom: 'Ajouter', attrs }) +
        (l.length
          ? B.lignes(
              l
                .map(([x, t, d]) =>
                  B.ligne({
                    attrs: `${attrs} data-id="${esc(x.id)}"`,
                    gauche: P(picto),
                    titre: t,
                    detail: d.filter(Boolean).join(', ')
                  })
                )
                .join('')
            )
          : B.dit('Rien pour l’instant.'))
      );
    };
    return `${B.partie(r.titre, { etiquette: etiquette(r) })}
      ${B.dit(periode(r))}
      ${mesos.length ? `<div class="dj-frise" role="img" aria-label="${esc(mesos.map(m => `${m.nom}, ${periode(m)}${encours(m) ? ', en cours' : ''}`).join(' ; '))}">${mesos.map(m => `<span${encours(m) ? ' data-ici' : ''}>${esc(m.nom)}</span>`).join('')}</div>` : ''}
      ${rep && rep.txt ? `<div class="dj-bulle"><span class="t-petit-fort">${esc(DJ.prenom(M.nom(rep.by || k)))}</span><p>${esc(rep.txt)}</p></div>` : ''}
      ${bloc(
        'mesos',
        'Périodes',
        'agenda',
        mesos.map(m => [m, m.nom, [periode(m), m.but]])
      )}
      ${bloc(
        'objectifs',
        'Objectifs',
        'etoile',
        (r.objectifs || []).map(o => [o, o.txt, [TYPES[o.type], (mesos.find(m => m.id === o.meso) || {}).nom]])
      )}
      ${bloc(
        'tournois',
        'Tournois',
        'trophee',
        tournois.map(t => [t, t.nom, [DJ.jourLong(t.date), t.lieu, ROLES[t.type]]])
      )}
      <div class="dj-pied"><button class="bouton bouton--discret" type="button" data-a="saison" data-id="${esc(k)}" data-r="${esc(r.id)}">${P('crayon')}<span class="bouton__nom">Dates et titre</span></button>${['Acceptée', 'En attente'].includes(etat(r)[1]) ? '' : `<button class="bouton bouton--discret" type="button" data-a="proposerSaison" data-r="${esc(r.id)}">${P('envoyer')}<span class="bouton__nom">Proposer</span></button>`}</div>`;
  };
  /* en résumé : la période en cours et le prochain tournoi */
  DJ.resumeSaison = k => {
    const r = de(k),
      B = DJ.B;
    if (!r)
      return (
        B.partie('Saison', { nom: 'Préparer', attrs: `data-a="saison" data-id="${esc(k)}"` }) + B.dit('Rien de prévu.')
      );
    const attrs = 'data-a="ficheEntiere" data-id="saison"',
      m = (r.mesos || []).find(encours),
      t = tri(r.tournois, 'date').find(x => x.date >= DJ.auj());
    return (
      B.partie('Saison', { etiquette: etiquette(r) }) +
      B.lignes(
        (m || !t
          ? B.ligne({
              attrs,
              gauche: P('agenda'),
              titre: m ? m.nom : r.titre,
              detail: m ? [`Jusqu’au ${DJ.jourMois(m.fin)}`, m.but].filter(Boolean).join(', ') : periode(r)
            })
          : '') +
          (t
            ? B.ligne({
                attrs,
                gauche: P('trophee'),
                titre: t.nom,
                detail: [DJ.jourLong(t.date), t.lieu].filter(Boolean).join(', ')
              })
            : '')
      )
    );
  };

  const valider = `<button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>`;
  const retirer = (a, r, sorte, id) =>
    `<button class="action-panneau action-panneau--danger" type="button" data-a="${a}" data-r="${esc(r)}" data-sorte="${sorte || ''}" data-id="${esc(id || '')}">${P('corbeille')}<span class="bouton__nom">Supprimer</span></button>`;
  const deux = (a, b) => `<div class="dj-champs-2">${a}${b}</div>`;
  DJ.A.saison = d => {
    const r = d.r ? D.get('retro', d.r) : null,
      an = new Date().getFullYear() - (new Date().getMonth() < 7 ? 1 : 0);
    DJ.panneau(
      'Saison',
      `<form class="dj-feuille" data-saison="saison" data-id="${esc(d.id)}" data-r="${esc(d.r || '')}">${DJ.champ('titre', 'Titre', r ? r.titre : `Saison ${an}-${an + 1}`, { requis: true, max: 80 })}${deux(DJ.champ('debut', 'Début', r ? r.debut : `${an}-09-01`, { type: 'date', requis: true }), DJ.champ('fin', 'Fin', r ? r.fin : `${an + 1}-06-30`, { type: 'date', requis: true }))}${valider}${r ? retirer('supprimerSaison', r.id) : ''}</form>`
    );
  };
  DJ.A.etape = d => {
    const r = D.get('retro', d.r),
      x = (r[d.sorte] || []).find(y => y.id === d.id) || {},
      auj = DJ.auj() >= r.debut && DJ.auj() <= r.fin ? DJ.auj() : r.debut;
    const champs = {
      mesos: () =>
        DJ.champ('nom', 'Nom', x.nom || '', { requis: true, max: 40, aide: 'Reprise, développement, compétition…' }) +
        deux(
          DJ.champ('debut', 'Début', x.debut || auj, { type: 'date', requis: true }),
          DJ.champ('fin', 'Fin', x.fin || DJ.plus(auj, 41), { type: 'date', requis: true })
        ) +
        DJ.champ('but', 'But', x.but || '', { max: 200 }),
      objectifs: () =>
        DJ.champ('txt', 'Objectif', x.txt || '', { requis: true, long: true }) +
        DJ.choix('type', 'Type', Object.entries(TYPES), x.type || 'tech') +
        DJ.choix(
          'meso',
          'Période',
          [['', 'Toute la saison']].concat((r.mesos || []).map(m => [m.id, m.nom])),
          x.meso || ''
        ),
      tournois: () =>
        DJ.champ('nom', 'Tournoi', x.nom || '', { requis: true, max: 80 }) +
        deux(
          DJ.champ('date', 'Date', x.date || auj, { type: 'date', requis: true }),
          DJ.champ('lieu', 'Lieu', x.lieu || '', { max: 60 })
        ) +
        DJ.choix('type', 'Rôle', Object.entries(ROLES), x.type || 'prepa')
    };
    DJ.panneau(
      { mesos: 'Période', objectifs: 'Objectif', tournois: 'Tournoi' }[d.sorte],
      `<form class="dj-feuille" data-saison="${d.sorte}" data-r="${esc(r.id)}" data-id="${esc(x.id || '')}">${champs[d.sorte]()}${valider}${x.id ? retirer('supprimerEtape', r.id, d.sorte, x.id) : ''}</form>`
    );
  };
  DJ.A.supprimerEtape = d => {
    D.modifier('retro', d.r, r => {
      r[d.sorte] = r[d.sorte].filter(x => x.id !== d.id);
      if (d.sorte === 'mesos') (r.objectifs || []).forEach(o => o.meso === d.id && (o.meso = ''));
    });
    DJ.fermerPanneau();
  };
  DJ.A.supprimerSaison = async d => {
    if (
      !(await DJ.confirmer({
        titre: 'Supprimer cette saison ?',
        texte: 'Ton élève ne la verra plus dans /Buvette.',
        oui: 'Supprimer',
        danger: true
      }))
    )
      return;
    D.supprimer('retro', d.r);
    DJ.fermerPanneau();
  };
  DJ.A.proposerSaison = d => {
    D.modifier('retro', d.r, r =>
      Object.assign(r, { pub: copie(r), v: (r.v || 0) + 1, etat: 'propose', coach: D.moi, at: Date.now() })
    );
    dire('reussi', 'Saison proposée', 'Ton élève peut l’accepter ou demander un changement.');
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-saison]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      sorte = f.dataset.saison;
    if (v.debut && v.debut > v.fin) return dire('erreur', 'La fin vient avant le début');
    if (sorte === 'saison')
      D.modifier('retro', f.dataset.r || DJ.nouvelId('r'), r => {
        if (!f.dataset.r)
          Object.assign(r, {
            to: f.dataset.id,
            by: D.moi,
            coach: D.moi,
            at: Date.now(),
            mesos: [],
            objectifs: [],
            tournois: [],
            etat: 'brouillon',
            v: 0
          });
        Object.assign(r, { titre: v.titre, debut: v.debut, fin: v.fin });
      });
    else {
      const r0 = D.get('retro', f.dataset.r),
        hors = d => d && (d < r0.debut || d > r0.fin);
      if (hors(v.debut) || hors(v.fin) || hors(v.date)) return dire('erreur', 'Date hors de la saison', periode(r0));
      D.modifier('retro', f.dataset.r, r => {
        const l = (r[sorte] = r[sorte] || []),
          i = l.findIndex(x => x.id === f.dataset.id);
        if (i >= 0) Object.assign(l[i], v);
        else
          l.push(
            Object.assign(
              { id: DJ.nouvelId('r') },
              v,
              sorte === 'mesos' ? { coul: COUL[l.length % 3] } : sorte === 'tournois' ? { src: '' } : {}
            )
          );
      });
    }
    DJ.fermerPanneau();
    dire('reussi', 'Enregistré');
  });
})();
