/* /Vestiaire — casiers/moi.js : moi, mes trophées, les réglages, les couleurs, mon compte. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE;
  const THEMES = [
    ['peche', 'Pêche et menthe', ['#fcf5f0', '#fbcdb3', '#fde5d8', '#a5e3cf', '#3b2720']],
    ['sauge', 'Sauge et beurre', ['#f4f7f0', '#bcdcc0', '#dcefdb', '#ffdf85', '#1f3327']],
    ['lagon', 'Lagon et dragée', ['#eff7f8', '#b3dfe0', '#d8f0f0', '#ffc1cc', '#17343a']],
    ['vanille', 'Vanille et cerise', ['#f9f7ee', '#f6e7a5', '#fdf6d6', '#ffb5b0', '#342e15']],
    ['ciel', 'Ciel et citron', ['#f1f8ff', '#afd9ff', '#d9f0ff', '#ffe68c', '#1e2f41']],
    ['lilas', 'Lilas et pistache', ['#f8f5fd', '#dfc8fd', '#f3e7ff', '#cfe8a4', '#32293e']]
  ];
  const MODES = [
    ['jour', 'Claire'],
    ['nuit', 'Sombre'],
    ['auto', 'Selon l’appareil']
  ];
  const trophees = () => V.trophees(D.etat, D.auj());
  const prochain = l => l.filter(t => !t.gagne).sort((a, b) => b.v / b.cible - a.v / a.cible || a.cible - b.cible)[0];
  const ligne = (picto, titre, detail, o) => VE.ligne({ avant: VE.case(picto), titre, detail, ...o });
  window.MaFormule.brancher({
    appli: 'vestiaire',
    connecte: () => D.mode === 'live',
    qui: () => D.moi.id,
    connexion: () => D.adresseConnexion(),
    club: () => '',
    page: id => '#/' + id,
    aller: (vue, id) => VE.aller(vue, id),
    redessiner: () => VE.redessiner()
  });
  const admin = () => window.MaFormule.admin();

  VE.ECRANS.moi = {
    parent: 'aujourdhui',
    titre: () => ['Moi', ''],
    corps() {
      const e = D.etat,
        l = trophees(),
        gagnes = l.filter(t => t.gagne).length,
        p = prochain(l),
        s = V.serieGenerale(e, D.auj()).n,
        n = V.servis(e).length,
        pauses = e.casiers.length - n,
        theme = THEMES.find(t => t[0] === VE.theme()) || THEMES[0];
      return (
        `<section class="ve-fonce"><div class="ve-rang">${VE.monVisage()}<div class="ligne__textes"><p class="ve-grand">${esc(D.moi.nom)}</p>${e.depuis ? `<p class="t-petit t-second">Depuis le ${esc(VE.date.court(e.depuis))} ${e.depuis.slice(0, 4)}</p>` : ''}${admin() ? `<span class="etiquette etiquette--neutre fo-admin">${P('cadenas')}Administrateur</span>` : ''}</div></div>${VE.chiffres(
          [
            [s, s > 1 ? 'jours de suite' : 'jour de suite'],
            [n, n > 1 ? 'casiers' : 'casier'],
            [gagnes, gagnes > 1 ? 'trophées' : 'trophée']
          ]
        )}</section>` +
        VE.section(
          'Mon vestiaire',
          VE.liste([
            ligne('cadenas', 'Mes casiers', `${n} en service${pauses ? `, ${pauses} en pause` : ''}`, {
              href: '#/casiers'
            }),
            ligne('trophee', 'Mes trophées', p ? `Prochain : ${p.phrase.toLowerCase()}` : 'Tous gagnés', {
              href: '#/trophees'
            })
          ])
        ) +
        (admin()
          ? VE.section(
              'Administrateur',
              VE.liste(window.Administration.lignes().map(x => ligne(x.picto, x.titre, x.detail, { href: x.href })))
            )
          : '') +
        VE.section(
          'Appli',
          VE.liste([
            ligne('reglages', 'Réglages', `Série, partage, ${theme[1].toLowerCase()}`, { href: '#/reglages' }),
            ligne('etoile', 'Ma formule', 'Tout est inclus', { href: '#/formule' }),
            ligne('joueur', 'Mon compte', 'Le même que tes autres applis', { a: 'compte' })
          ])
        )
      );
    }
  };

  /* ---------- ma formule, et l'administration (socle/) ---------- */
  const page = html => `<div class="reglages reglages__page fo">${html}</div>`;
  Object.entries({ ...window.MaFormule.PAGES('vestiaire'), ...window.Administration.PAGES }).forEach(
    ([id, [nom, corps]]) => (VE.ECRANS[id] = { parent: 'moi', titre: () => [nom, ''], corps: () => page(corps()) })
  );
  VE.ECRANS.acces = window.Administration.ecran('moi', {
    parent: id => (/-retirer$/.test(id) ? 'acces/' + id.replace(/-retirer$/, '') : id ? 'acces' : 'moi')
  });

  /* ---------- trophées ---------- */
  const chiffre = t =>
    t.cible === 1
      ? P({ ami: 'groupe', retour: 'recharger', objectif: 'etoile' }[t.quoi] || 'cocher')
      : VE.nombre(t.cible);
  const plaque = t =>
    `<button class="ve-plaque" type="button" data-a="trophee" data-v="${t.id}"${t.gagne ? ' data-gagne' : ''} aria-label="${esc(t.nom)}, ${t.gagne ? 'gagné' : 'pas encore gagné'}"><b>${chiffre(t)}</b><span>${esc(t.nom)}</span></button>`;
  VE.ECRANS.trophees = {
    parent: 'moi',
    titre: () => {
      const l = trophees();
      return ['Mes trophées', `${VE.pluriel(l.filter(t => t.gagne).length, 'gagné')} sur ${l.length}`];
    },
    corps() {
      const l = trophees(),
        p = prochain(l),
        groupes = [...new Set(l.map(t => t.groupe))];
      return (
        (p
          ? `<section class="ve-fonce"><p class="t-petit-fort t-second">Le prochain</p><p class="ve-grand">${esc(p.phrase.replace(/\.$/, ''))}</p><div class="ve-course" style="--ou:${Math.round((100 * p.v) / p.cible)}%">${VE.ko('je-cours', 56)}${VE.jauge(p.v / p.cible)}</div><p class="t-petit t-second">${p.cible > 1 ? `${VE.nombre(p.v)} ${esc(p.unite)} sur ${VE.nombre(p.cible)}` : esc(p.phrase)}</p></section>`
          : '') +
        groupes
          .map(
            g =>
              `<section class="carte ve-pile"><h2 class="t-section">${esc(g)}</h2><div class="ve-plaques">${l
                .filter(t => t.groupe === g)
                .map(plaque)
                .join('')}</div></section>`
          )
          .join('')
      );
    }
  };
  A.trophee = d => {
    const t = trophees().find(x => x.id === d.v);
    VE.panneau(
      t.nom,
      `<div class="carte ve-pile ve-vide">${t.gagne ? `<div class="ve-plaque--grande" aria-hidden="true">${chiffre(t)}<i></i></div>` : VE.ko('emoji-je-croise-les-doigts', 128)}<p>${esc(t.phrase)}.</p>${t.gagne ? `<p class="t-petit t-second">Gagné le ${esc(VE.date.court(t.gagne))} ${t.gagne.slice(0, 4)}. Il est à toi pour toujours.</p>` : `${VE.jauge(t.v / t.cible)}<p class="t-petit t-second">${VE.nombre(t.v)} sur ${VE.nombre(t.cible)}</p>`}</div>`
    );
  };

  /* ---------- réglages ---------- */
  VE.ECRANS.reglages = {
    parent: 'moi',
    titre: () => ['Réglages', ''],
    corps() {
      const theme = THEMES.find(t => t[0] === VE.theme()) || THEMES[0],
        mode = MODES.find(m => m[0] === VE.mode())[1].toLowerCase();
      return (
        VE.section(
          'Série',
          VE.liste([
            ligne('pause', 'Jours de repos', 'Un oubli par semaine ne casse pas la série', {
              fin: VE.interrupteur('Jours de repos', D.etat.reg.repos !== false, 'repos')
            })
          ])
        ) +
        VE.section('Partage', VE.liste([ligne('oeil', 'Ce que voient mes amis', VE.partageDit(), { a: 'partage' })])) +
        VE.section(
          'Appli',
          VE.liste([
            ligne('etoile', 'Couleurs et apparence', `${theme[1]}, ${mode}`, { href: '#/couleurs' }),
            ligne('telecharger', 'Récupérer mes données', 'Un fichier avec tous tes jours', {
              a: 'donnees',
              chevron: false
            })
          ])
        )
      );
    }
  };
  A.repos = d => {
    VE.tenter({ t: 'reg', r: { repos: d.on } });
    VE.redessiner();
  };
  /* un tableau que tout tableur ouvre : une ligne par jour noté */
  A.donnees = () => {
    const champ = v => {
        const t = String(v == null ? '' : v);
        // jamais une formule dans le tableur
        return `"${(/^[=+@\t-]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`;
      },
      l = [
        ['Jour', 'Casier', 'Coché', 'Quantité', 'Unité', 'Sport', 'Minutes', 'Ressenti', 'Humeur', 'Projet', 'Objectif']
      ];
    D.etat.casiers.forEach(c =>
      Object.entries(D.etat.jours[c.id] || {})
        .sort()
        .forEach(([d, v]) =>
          l.push([
            d,
            c.nom,
            v.f ? 'oui' : 'non',
            v.n ? String(v.n).replace('.', ',') : '',
            v.n && c.obj ? c.obj.u : '',
            v.s,
            v.m,
            V.ressentis(v)
              .map(i => VE.RESSENTIS[i - 1])
              .join(', '),
            (v.h || []).map(k => VE.HUMEURS[k][0]).join(', '),
            '',
            ''
          ])
        )
    );
    D.etat.projets.forEach(p =>
      p.objs.forEach(o =>
        V.notes(D.etat, o).forEach(d =>
          l.push([
            d,
            (V.casierDe(D.etat, p) || {}).nom,
            '',
            String(V.note(D.etat, o, d)).replace('.', ','),
            o.pl,
            '',
            '',
            '',
            '',
            p.nom,
            o.nom
          ])
        )
      )
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\ufeff' + l.map(r => r.map(champ).join(';')).join('\r\n')], { type: 'text/csv' })
    );
    a.download = `vestiaire-${D.auj()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    VE.dire('Fichier prêt', `${VE.pluriel(l.length - 1, 'ligne')}, à ouvrir dans un tableur.`);
  };

  /* ---------- couleurs et apparence ---------- */
  VE.ECRANS.couleurs = {
    parent: 'reglages',
    titre: () => ['Couleurs et apparence', 'Le changement est immédiat'],
    corps: () =>
      VE.section('Apparence', VE.segments('Apparence', MODES, VE.mode(), 'apparence')) +
      VE.section(
        'Thème',
        `<div class="ve-themes" role="radiogroup" aria-label="Thème">${THEMES.map(
          ([id, nom, [fond, menu, clair, bouton, encre]]) => {
            const on = id === VE.theme();
            return `<button class="ve-theme" type="button" role="radio" aria-checked="${on}" data-a="theme" data-v="${id}" data-cle="t-${id}"><span class="ve-theme__apercu" aria-hidden="true" style="background:${fond}"><span style="background:${menu}"><i style="background:${clair}"></i><i style="background:${clair}"></i><i style="background:${bouton}"></i></span><b style="background:${bouton};border-color:${encre}"></b></span><span class="ve-theme__nom">${esc(nom)}${on ? P('cocher') : ''}</span></button>`;
          }
        ).join('')}</div>`
      ) +
      '<p class="t-petit t-second ve-note">Chaque thème a sa version sombre. Les couleurs de tes casiers ne changent pas.</p>'
  };
  A.apparence = d => {
    VE.choisirCouleur('mode', d.v);
    VE.redessiner();
  };
  A.theme = d => {
    VE.choisirCouleur('theme', d.v);
    VE.redessiner();
  };

  /* ---------- compte ---------- */
  A.compte = () => {
    if (D.mode !== 'live')
      return VE.panneau(
        'Mon compte',
        `<p>Un seul compte pour /Buvette, /Dojo, /Pista et /Vestiaire.</p><a class="bouton bouton--principal bouton--plein" href="${esc(D.adresseConnexion())}">Se connecter</a>`
      );
    const n = D.file.length;
    VE.panneau(
      'Mon compte',
      `<div class="carte ve-pile"><div class="ve-rang">${VE.monVisage()}<p class="t-fort">${esc(D.moi.nom)}</p></div><p class="t-petit t-second">C’est le même compte que dans tes autres applis. Ton nom, ta photo et ton mot de passe s’y changent.</p></div>${n ? `<p class="t-petit t-second">${VE.pluriel(n, 'changement attend', 'changements attendent')} encore le réseau. Si tu te déconnectes maintenant, ${n > 1 ? 'ils seront perdus' : 'il sera perdu'}.</p>` : ''}${VE.bouton(n ? 'Se déconnecter quand même' : 'Se déconnecter', 'deconnexion', { genre: 'surface' })}`
    );
  };
  A.deconnexion = async (d, b) => {
    await window.Socle.occupe(b, () => fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })).then(
      () => {
        D.oublier();
        window.Socle.formes.oublier();
        location.href = D.adresseConnexion();
      },
      () => VE.dire('Pas déconnecté', 'Il faut du réseau pour se déconnecter.', 'erreur')
    );
  };
})();
