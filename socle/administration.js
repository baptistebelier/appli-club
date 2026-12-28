/* Socle — administration.js : le groupe « Administrateur » des Réglages (Figma, page 258:2, version A), le même dans les
   quatre applis. Comptes et accès : chercher un compte ou un club, voir sa formule, donner ou retirer un accès, rattacher un
   achat à son club. Historique : qui a donné quoi, et quand. Le serveur refuse chaque adresse /api/admin/ aux autres comptes ;
   ici, on ne fait que ne pas la montrer. S'appuie sur formules.js.
   L'écran « acces » : #/acces, #/acces/pista-<compte>, #/acces/pista-<compte>-retirer, #/acces/achat-<achat>. */
(function () {
  const doc = document,
    { C, GESTES, P, esc, date, enJour, demander, lire, LU, oublier, moi, bloc, rangs, rang, lien, bouton, dit } =
      window.MaFormule.socle,
    { note, etat, panne, attente } = window.MaFormule.socle,
    RACINE = '/api/admin/droits',
    APPLIS = { pista: '/Pista', dojo: '/Dojo', buvette: '/Buvette' },
    FORMULES = {
      pista: [['pro', 'Pro', 'Événements illimités']],
      dojo: [['pro', 'Pro', 'Tout illimité, avec la réservation en ligne et le suivi']],
      buvette: [
        ['club', 'Club', 'Adhérents illimités'],
        ['clubplus', 'Club +', 'Club, et /Dojo Pro pour les enseignants']
      ]
    },
    DUREES = [
      ['1', '1 mois'],
      ['3', '3 mois'],
      ['12', '1 an'],
      ['0', 'Sans limite'],
      ['date', 'Une date']
    ];
  const S = { appli: '', q: '', qClub: '', don: {}, club: {}, ancien: '', histo: '', suite: {} };
  const large = () => C().appli !== 'vestiaire' && matchMedia('(min-width: 1100px)').matches;
  const appliDe = () => S.appli || (S.appli = APPLIS[C().appli] ? C().appli : 'pista');
  const nomFormule = (appli, id) =>
    (FORMULES[appli].find(f => f[0] === id) || [])[1] ||
    { gratuit: 'Gratuit', pass: 'Pass', decouverte: 'Découverte' }[id] ||
    '';
  const viser = id => {
    const m = /^(pista|dojo|buvette|achat)-(.+?)(-retirer)?$/.exec(id || '');
    return m && { appli: m[1], cible: m[2], retirer: !!m[3] };
  };
  const adresse = (appli, id, suite = '') => `#/acces/${appli}-${encodeURIComponent(id)}${suite}`;
  const visage = nom =>
    `<span class="avatar">${esc(
      String(nom || '?')
        .split(/[\s-]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(x => x[0].toUpperCase())
        .join('')
    )}</span>`;
  const segments = (geste, valeur) =>
    `<div class="segments" role="radiogroup" aria-label="Appli">${Object.entries(APPLIS)
      .map(
        ([k, n]) =>
          `<button class="segment" type="button" role="radio" aria-checked="${k === valeur}" data-fo="${geste}" data-v="${k}">${n}</button>`
      )
      .join('')}</div>`;
  const champCherche = (quoi, nom, v) =>
    `<label class="recherche"><span class="lecteur">${nom}</span>${P('recherche')}<input type="search" placeholder="${nom}" value="${esc(v)}" data-fo-cherche="${quoi}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="bouton-picto recherche__effacer" type="button" data-fo="effacer" data-quoi="${quoi}" aria-label="Effacer la recherche">${P('fermer')}</button></label>`;
  const erreur = (titre, e) => window.Socle.message({ etat: 'erreur', titre, detail: `${e.message} Rien n’a changé.` });

  /* ---------- la porte ---------- */
  function garde(f) {
    if (!C().connecte())
      return etat(
        'cadenas',
        'Réservé aux administrateurs',
        'Connecte-toi avec ton compte.',
        lien('Se connecter', C().connexion())
      );
    if (window.MaFormule.admin()) return f();
    const m = moi();
    if (m.attend) return attente('', 5);
    return m.d
      ? etat('cadenas', 'Réservé aux administrateurs', 'Ce compte n’a pas ce droit.')
      : panne(m.e || { status: 502 }, window.MaFormule.socle.adresseMoi(), ...PANNE);
  }
  const PANNE = [
    'La liste ne s’affiche pas',
    'Le serveur ne répond pas. Aucun accès n’a changé.',
    'Donner ou retirer un accès demande du réseau.'
  ];

  /* ---------- la liste ---------- */
  const adresseListe = (appli, q) => `${RACINE}?appli=${appli}&q=${encodeURIComponent(q)}`;
  const mots = q => q.trim().replace(/\s+/g, ' ');
  const assez = q => mots(q).replace(/ /g, '').length > 1;
  /* « Pro, payé jusqu'au 9 février », « Administrateur » */
  function statut(r, offerts) {
    if (offerts && r.offert)
      return `${nomFormule(appliDe(), r.offert.formule)}, ${r.offert.fin ? 'jusqu’au ' + date(r.offert.fin) : 'sans limite'}`;
    const fin = r.fin ? 'jusqu’au ' + date(r.fin) : 'sans limite';
    return (
      {
        admin: r.type === 'club' ? r.nomFormule + ', offert au bureau par /RAM' : 'Administrateur',
        offert: `${r.nomFormule}, offert${r.fin ? ' ' : ', '}${fin}`,
        achat: `${r.nomFormule}, payé ${fin}`,
        club: r.nomFormule + ', offert par son club',
        aucune: 'Aucune formule'
      }[r.source] || r.nomFormule
    );
  }
  const peindre = quoi => () => {
    const z = doc.querySelector(`[data-fo-liste="${quoi}"]`);
    if (!z) return C().redessiner();
    z.innerHTML = quoi === 'liste' ? resultats() : clubsTrouves();
    window.Socle.init(z);
  };
  function resultats(ici = S.ici) {
    const appli = appliDe(),
      q = assez(S.q) ? mots(S.q) : '',
      auClub = appli === 'buvette',
      nom = auClub ? 'club' : 'compte';
    if (mots(S.q) && !q) return note('Ajoute une lettre pour chercher.');
    const url = adresseListe(appli, q),
      x = lire(url, peindre('liste')),
      d = x.d && x.d.resultats ? x.d : null;
    if (!d) return x.attend ? attente('', 5) : panne(x.e || { status: 502 }, url, ...PANNE);
    const n = d.resultats.length,
      lignes = rangs(
        d.resultats.map(r =>
          rang({
            avant: visage(r.nom || r.email),
            titre: r.nom || r.email,
            detail: [q && r.nom ? r.email : '', statut(r, !q)].filter(Boolean).join(' · '),
            href: adresse(appli, r.id),
            choisi: ici === r.id
          })
        )
      );
    if (!q)
      return (
        (n
          ? bloc('Accès offerts en cours', lignes)
          : etat('cadenas', 'Aucun accès offert en cours', `Cherche un ${nom} pour lui en donner un.`)) +
        (d.suite ? note('Les 30 premiers. Cherche un nom pour voir les autres.') : '') +
        (n ? note(`Cherche un ${nom} pour lui donner un accès.`) : '')
      );
    if (!n)
      return etat(
        'recherche',
        `Aucun ${nom} pour « ${q} »`,
        auClub ? 'Essaie un autre mot de son nom.' : 'Essaie l’e-mail, ou un autre mot.',
        `<button class="bouton bouton--surface" type="button" data-fo="effacer" data-quoi="liste"><span class="bouton__nom">Effacer la recherche</span></button>`
      );
    return (
      bloc(d.suite ? `Les 30 premiers ${nom}s` : `${n} ${nom}${n > 1 ? 's trouvés' : ' trouvé'}`, lignes) +
      (d.suite ? note('Il y en a d’autres. Ajoute une lettre pour préciser.') : '')
    );
  }
  /* un achat payé dont on ne sait pas pour quel club il est : personne d'autre que l'administrateur ne peut le dire */
  const attendus = () => (lire(RACINE + '/achats').d || {}).achats || [];
  const aRattacher = ici => {
    const l = attendus();
    return l.length
      ? bloc(
          l.length > 1 ? `${l.length} achats à rattacher` : 'Un achat à rattacher',
          rangs(
            l.map(a =>
              rang({
                picto: 'argent',
                titre: `${a.nomFormule}, ${a.mois} mois`,
                detail: `${a.acheteur.nom}, le ${date(a.at)}`,
                href: adresse('achat', a.id),
                choisi: ici === a.id
              })
            )
          )
        )
      : '';
  };
  const liste = v =>
    champCherche('liste', 'Nom, e-mail ou club', S.q) +
    segments('appli', appliDe()) +
    aRattacher(v && v.appli === 'achat' && v.cible) +
    `<div class="fo-liste" data-fo-liste="liste">${resultats()}</div>`;

  /* ---------- la fiche d'un compte ou d'un club ---------- */
  const adresseFiche = v => `${RACINE}/${v.appli === 'buvette' ? 'club' : 'compte'}/${encodeURIComponent(v.cible)}`;
  /* { nom, email, admin, e : sa formule dans cette appli } */
  function ficheDe(v) {
    const x = lire(adresseFiche(v)),
      d = x.d;
    if (!d) return { x };
    if (v.appli === 'buvette') return d.club ? { x, nom: d.club.nom, email: '', e: d } : { x };
    return d.compte && d.applis
      ? { x, nom: d.compte.nom || d.compte.email, email: d.compte.email, admin: d.compte.admin, e: d.applis[v.appli] }
      : { x };
  }
  const identite = f =>
    `<section class="reglages__moi">${visage(f.nom)}<span class="ligne__textes"><span class="ligne__titre">${esc(f.nom)}</span>${f.email ? `<span class="ligne__detail">${esc(f.email)}</span>` : ''}</span></section>`;
  const prenom = nom => String(nom).trim().split(/\s+/)[0];
  const jusquAu = (fin, compris) => (fin ? `Jusqu’au ${date(fin, true)}${compris ? ' compris' : ''}` : 'Sans limite');

  function aujourdhui(v, f) {
    const { e } = f,
      u = (e.usage || [])[0],
      n = id => nomFormule(v.appli, id);
    if (f.admin)
      return rangs([rang({ picto: 'cadenas', titre: 'Administrateur', detail: 'Toutes les formules sont ouvertes' })]);
    const l = [
      e.achat &&
        rang({
          picto: 'argent',
          titre: n(e.achat.formule) + ', acheté',
          detail: `Payé jusqu’au ${date(e.achat.fin, true)}`
        }),
      e.offert &&
        rang({ picto: 'etoile', titre: n(e.offert.formule) + ', offert', detail: jusquAu(e.offert.fin, true) }),
      !e.achat &&
        !e.offert &&
        rang({
          picto: 'etoile',
          titre: e.nom || 'Aucune formule',
          detail:
            e.source === 'club'
              ? 'Offert par ' + (e.club || 'son club')
              : e.source === 'admin'
                ? 'Offert au bureau par /RAM'
                : u && u.permis !== null
                  ? `${u.nom} : ${u.utilise} sur ${u.permis}`
                  : ''
        }),
      e.offert &&
        rang({
          picto: 'fermer',
          titre: 'Retirer cet accès',
          href: adresse(v.appli, v.cible, '-retirer'),
          danger: true
        })
    ];
    return (
      rangs(l) +
      (e.offert && e.offert.ancien ? note('Date posée à la main par l’ancienne administration.') : '') +
      (e.achat
        ? note('Un achat payé ne se retire pas et ne se raccourcit pas ici. Tu peux offrir plus longtemps.')
        : '')
    );
  }

  /* ---------- donner ---------- */
  const iso = d =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /* le même jour, n mois plus loin ; le 31 devient le dernier jour d'un mois plus court */
  const dansMois = n => {
    const d = new Date(),
      j = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(j, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return iso(d);
  };
  const cleDon = v => v.appli + '-' + v.cible;
  const donDe = (v, f) =>
    (S.don[cleDon(v)] ||= {
      ouvert: !f.e.offert,
      formule: f.e.offert ? f.e.offert.formule : FORMULES[v.appli][0][0],
      duree: '3',
      jour: '',
      motif: ''
    });
  const finDe = d => (d.duree === '0' ? '' : d.duree === 'date' ? d.jour : dansMois(+d.duree));
  const lireJour = j => Date.parse(j + 'T12:00:00Z');
  const passe = j => j && j < iso(new Date());
  const phraseFin = d => {
    const j = finDe(d);
    return d.duree === '0'
      ? 'L’accès reste ouvert jusqu’à ce que tu le retires.'
      : j && !passe(j)
        ? `Dernier jour compris : ${date(lireJour(j), true)}.`
        : '';
  };
  function nomBouton(v, f, d) {
    const n = nomFormule(v.appli, d.formule),
      j = finDe(d);
    if (f.e.achat || f.e.offert)
      return d.duree === '0'
        ? `Offrir ${n} sans limite`
        : j && !passe(j)
          ? `Offrir ${n} jusqu’au ${date(lireJour(j))}`
          : 'Offrir ' + n;
    return v.appli === 'buvette' ? `Donner ${n} au club` : `Donner ${n} à ${prenom(f.nom)}`;
  }
  function formulaire(v, f) {
    const d = donDe(v, f),
      cle = ` data-cle="${esc(cleDon(v))}"`,
      l = FORMULES[v.appli],
      err = d.duree === 'date' && (d.erreur || (passe(d.jour) ? 'La date de fin est déjà passée.' : ''));
    return `<div class="fo-don"${cle}><div class="liste rangs" role="radiogroup" aria-label="Formule">${l
      .map(
        ([id, n, r]) =>
          `<button class="ligne" type="button" role="radio" aria-checked="${id === d.formule}" data-fo="donFormule" data-v="${id}"${cle}><span class="ligne__textes"><span class="ligne__titre">${esc(n)}</span><span class="ligne__detail">${esc(r)}</span></span><span class="fo-coche fo-coche--choix">${P('cocher')}</span></button>`
      )
      .join(
        ''
      )}</div><h4 class="reglages__nom">Jusqu’à quand</h4><div class="fo-durees" role="radiogroup" aria-label="Jusqu’à quand">${DUREES.map(
      ([id, n]) =>
        `<button class="filtre" type="button" role="radio" aria-checked="${id === d.duree}" data-fo="donDuree" data-v="${id}"${cle}>${P('cocher')}${n}</button>`
    ).join('')}</div>${
      d.duree === 'date'
        ? `<label class="champ"${err ? ' data-etat="erreur"' : ''}><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" type="date" name="jour" min="${iso(new Date())}" value="${esc(d.jour)}" placeholder=" " data-fo-champ="jour"${cle}><span class="champ__nom">Dernier jour compris</span></span><span class="champ__etat"></span></span><span class="champ__aide" data-fo-err>${esc(err || '')}</span></label>`
        : ''
    }<p class="t-petit t-second" data-fo-fin>${esc(phraseFin(d))}</p><label class="champ"><span class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" name="motif" maxlength="200" value="${esc(d.motif)}" placeholder=" " autocomplete="off" data-fo-champ="motif"${cle}><span class="champ__nom">Pourquoi, si tu veux le noter</span></span></span></label>${bouton(nomBouton(v, f, d), 'donner', 'principal', cle)}</div>`;
  }
  function donner(v, f) {
    if (f.admin) return note('Rien à donner : ce compte a déjà tout.');
    const d = donDe(v, f);
    if (f.e.offert && !d.ouvert)
      return bloc(
        'Changer',
        rangs([
          rang({ picto: 'agenda', titre: 'Changer la date', geste: 'ouvrirDon', data: ` data-cle="${esc(cleDon(v))}"` })
        ])
      );
    return bloc(f.e.offert ? 'Changer la date' : 'Donner un accès', formulaire(v, f));
  }

  /* ---------- l'historique ---------- */
  const heure = ms => {
    const [h, m] = new Date(ms)
      .toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' })
      .split(':');
    return `${+h}\u00a0h\u00a0${m}`;
  };
  function phrase(l) {
    const n = nomFormule(l.appli, l.formule),
      fin = l.fin ? ' jusqu’au ' + date(l.fin) : '';
    if (l.echec)
      return l.action === 'retirer' ? 'Retrait non abouti, rien n’a changé' : 'Don non abouti, rien n’a changé';
    return (
      {
        donner: `${n} donné${fin || ' sans limite'}`,
        retirer: n + ' retiré',
        rattacher: `Achat de ${n} rattaché au club`,
        rembourser: `Achat de ${n} remboursé`,
        date: 'Date de Pro changée' + (fin ? ' :' + fin : ''),
        essai: 'Essai donné',
        formule: 'Formule changée'
      }[l.action] || l.action
    );
  }
  const deQui = l => (l.qui.id === 'boutique' ? 'Par la boutique' : 'Par ' + l.qui.nom);
  const motif = l => (l.motif ? 'Motif : ' + l.motif : '');
  const PICTOS = { donner: 'plus', retirer: 'fermer', rattacher: 'lien', rembourser: 'argent' };
  function histoFiche(v) {
    const url = `${RACINE}/journal?cible=${encodeURIComponent(v.cible)}&appli=${v.appli}`,
      x = lire(url),
      l = x.d && x.d.lignes;
    return bloc(
      'Historique',
      l
        ? l.length
          ? rangs(
              l.slice(0, 10).map(y =>
                rang({
                  picto: y.echec ? 'attention' : PICTOS[y.action] || 'horloge',
                  titre: phrase(y),
                  detail: [`${deQui(y)}, le ${date(y.at)}`, motif(y)].filter(Boolean).join('. ')
                })
              )
            )
          : note('Aucun accès donné pour l’instant.')
        : x.attend
          ? attente('', 1)
          : note('L’historique ne s’affiche pas. Rien n’est perdu.')
    );
  }
  function historique() {
    return garde(() => {
      const appli = S.histo || (S.histo = appliDe()),
        url = `${RACINE}/journal?appli=${appli}`,
        x = lire(url),
        choix = segments('histoAppli', appli);
      if (!x.d || !x.d.lignes)
        return (
          choix +
          (x.attend
            ? attente('', 5)
            : panne(
                x.e || { status: 502 },
                url,
                'L’historique ne s’affiche pas',
                'Le serveur ne répond pas. Rien n’est perdu.',
                'L’historique s’affichera au retour du réseau.'
              ))
        );
      const s = S.suite[appli],
        lignes = x.d.lignes.concat(s ? s.lignes : []),
        encore = s ? s.suite : x.d.suite,
        jours = new Map(),
        jour = ms => enJour(ms, { day: 'numeric', month: 'numeric', year: 'numeric' });
      lignes.forEach(l => jours.set(jour(l.at), (jours.get(jour(l.at)) || []).concat(l)));
      if (!lignes.length)
        return choix + etat('horloge', 'Rien dans l’historique', 'Le premier accès donné ou retiré apparaîtra ici.');
      return (
        choix +
        [...jours]
          .map(([k, l]) =>
            bloc(
              k === jour(Date.now()) ? 'Aujourd’hui' : k === jour(Date.now() - 864e5) ? 'Hier' : date(l[0].at),
              rangs(
                l.map(y =>
                  rang({
                    picto: y.echec ? 'attention' : PICTOS[y.action] || 'horloge',
                    titre: y.cible.nom || 'Sans nom',
                    detail: [`${phrase(y)}. ${deQui(y)}, ${heure(y.at)}`, motif(y)].filter(Boolean).join('. '),
                    href: /supprimé$/.test(y.cible.nom || '') ? '' : adresse(y.appli, y.cible.id)
                  })
                )
              )
            )
          )
          .join('') +
        (encore ? bouton('Voir la suite', 'suite', 'surface', ` data-v="${esc(encore)}"`) : '')
      );
    });
  }

  /* ---------- retirer ---------- */
  const APRES = {
    pista: 'Ses tournois restent, toujours modifiables. Il faudra une formule pour en créer d’autres.',
    dojo: 'Ses élèves et ses groupes restent, à voir et à suivre. La réservation en ligne s’arrête, sauf si son club offre /Dojo Pro.',
    buvette: 'Les adhérents validés le restent. Au-delà de 50, le bureau n’en valide plus de nouveaux.'
  };
  function retirer(v, f) {
    const { e } = f,
      club = v.appli === 'buvette',
      qui = club ? 'Le club' : prenom(f.nom);
    if (!e.offert)
      return etat('cocher', 'Aucun accès offert à retirer', '', lien('Voir la fiche', adresse(v.appli, v.cible)));
    const n = nomFormule(v.appli, e.offert.formule),
      sur = S.ancien === cleDon(v);
    return (
      identite(f) +
      (sur
        ? dit(
            'Date posée à la main',
            'Elle vient de l’ancienne administration. Une fois retirée, elle ne revient pas toute seule.'
          )
        : dit(
            'Tout de suite',
            e.achat
              ? `${qui} garde ${nomFormule(v.appli, e.achat.formule)}, payé jusqu’au ${date(e.achat.fin)}.`
              : `${qui} repasse à ${club ? 'Découverte' : 'Gratuit'}.`
          ) + (e.achat ? '' : dit('Ce qui reste', APRES[v.appli]))) +
      bouton(
        sur ? 'Retirer quand même' : `Retirer ${club ? '' : APPLIS[v.appli] + ' '}${n}`,
        'retirer',
        'danger',
        ` data-cle="${esc(cleDon(v))}"${sur ? ' data-ancien' : ''}`
      ) +
      lien('Garder l’accès', adresse(v.appli, v.cible)) +
      note('Un achat payé ne se retire pas ici.')
    );
  }

  /* ---------- rattacher un achat à son club ---------- */
  function clubsTrouves() {
    if (!assez(S.qClub)) return mots(S.qClub) ? note('Ajoute une lettre pour chercher.') : '';
    const v = viser(S.idIci),
      url = adresseListe('buvette', mots(S.qClub)),
      x = lire(url, peindre('club')),
      l = x.d && x.d.resultats;
    if (!l) return x.attend ? attente('', 2) : panne(x.e || { status: 502 }, url, ...PANNE);
    return l.length
      ? choixClubs(
          v.cible,
          l.map(c => ({ id: c.id, nom: c.nom, detail: c.nomFormule }))
        )
      : note(`Aucun club pour « ${mots(S.qClub)} ».`);
  }
  const choixClubs = (achat, l) =>
    `<div class="liste rangs" role="radiogroup" aria-label="Club">${l
      .map(
        c =>
          `<button class="ligne" type="button" role="radio" aria-checked="${(S.club[achat] || {}).id === c.id}" data-fo="choisirClub" data-achat="${esc(achat)}" data-id="${esc(c.id)}" data-nom="${esc(c.nom)}">${visage(c.nom)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.nom)}</span><span class="ligne__detail">${esc(c.detail)}</span></span><span class="fo-coche fo-coche--choix">${P('cocher')}</span></button>`
      )
      .join('')}</div>`;
  function achat(v) {
    const x = lire(RACINE + '/achats'),
      a = x.d && x.d.achats && x.d.achats.find(y => y.id === v.cible);
    if (!x.d) return x.attend ? attente('8.5rem') : panne(x.e || { status: 502 }, RACINE + '/achats', ...PANNE);
    if (!a)
      return etat(
        'cocher',
        'Cet achat n’attend plus',
        'Il a déjà son club, ou il a été remboursé.',
        lien('Comptes et accès', '#/acces')
      );
    const c = S.club[a.id];
    return (
      `<section class="fo-tete"><p class="t-petit-fort">Achat à rattacher</p><p class="fo-tete__nom">${esc(a.nomFormule)}</p><p>${a.mois} mois, payé le ${esc(date(a.at, true))}</p></section>` +
      rangs([
        rang({ picto: 'joueur', titre: a.acheteur.nom, detail: a.acheteur.email }),
        a.commande && rang({ picto: 'document', titre: 'Commande', valeur: a.commande })
      ]) +
      bloc(
        'Pour quel club ?',
        (a.clubs.length
          ? choixClubs(
              a.id,
              a.clubs
                .slice()
                .sort((x1, y) => y.bureau - x1.bureau)
                .map(y => ({ id: y.id, nom: y.nom, detail: y.bureau ? 'Au bureau de ce club' : 'Adhérent' }))
            )
          : note('Cette personne n’est dans aucun club.')) +
          champCherche('club', 'Un autre club', S.qClub) +
          `<div class="fo-liste" data-fo-liste="club">${clubsTrouves()}</div>`
      ) +
      (c
        ? bouton('Rattacher à ' + c.nom, 'rattacher', 'principal', ` data-achat="${esc(a.id)}"`) +
          note(
            `${a.mois > 1 ? `Les ${a.mois} mois partent` : 'Le mois part'} d’aujourd’hui. Un achat rattaché ne change plus de club.`
          )
        : note('Choisis le club : ses mois partiront de ce moment-là.'))
    );
  }

  /* ---------- l'écran ---------- */
  function fiche(v) {
    if (v.appli === 'achat') return achat(v);
    const f = ficheDe(v);
    if (!f.e)
      return f.x.attend
        ? attente('4.75rem')
        : f.x.e && f.x.e.status === 404
          ? etat('recherche', f.x.e.message, 'Il a peut-être été supprimé.', lien('Comptes et accès', '#/acces'))
          : panne(f.x.e || { status: 502 }, adresseFiche(v), 'La fiche ne s’affiche pas', PANNE[1], PANNE[2]);
    if (v.retirer) return retirer(v, f);
    return identite(f) + bloc(`${APPLIS[v.appli]} aujourd’hui`, aujourdhui(v, f)) + donner(v, f) + histoFiche(v);
  }
  const titreFiche = v =>
    v.appli === 'achat' ? 'Achat à rattacher' : v.retirer ? 'Retirer l’accès' : ficheDe(v).nom || 'Fiche';
  /* la liste et la fiche : côte à côte quand la place le permet, sinon l'une puis l'autre (formules.css) */
  const page = id =>
    garde(() => {
      garderLaMain();
      const v = viser(id),
        retour = (href, nom, quoi) =>
          `<a class="bouton bouton--discret reglages__retour fo-paire__retour" data-vers="${quoi}" href="${href}">${P('gauche')}<span class="bouton__nom">${nom}</span></a>`;
      S.idIci = id;
      if (v && v.appli !== 'achat') S.appli = v.appli;
      S.ici = v ? v.cible : '';
      return `<div class="fo-paires"><div class="fo-paire"${v ? ' data-ouverte' : ''}><div class="reglages fo">${liste(v)}</div><div class="reglages fo">${
        v
          ? (v.retirer
              ? retour(adresse(v.appli, v.cible), 'La fiche', 'fiche')
              : retour('#/acces', 'Tous les comptes', 'liste')) + fiche(v)
          : etat('groupe', 'Choisis un compte', 'Sa formule et ses accès s’ouvrent ici.')
      }</div></div></div>`;
    });
  /* parent : l'écran des Réglages de l'appli. Sur grand écran, la page s'ouvre à côté du menu des Réglages, qui reste là */
  const ecran = (parent, plus = {}) => ({
    parent,
    menu: parent,
    adosse: id => {
      S.idIci = id;
      return 'acces';
    },
    retour: id => {
      const v = viser(id);
      return v && v.retirer ? ['acces', `${v.appli}-${v.cible}`] : v ? ['acces'] : [parent];
    },
    titre: id => {
      const v = C().connecte() && window.MaFormule.admin() && viser(id);
      if (!v) return ['Comptes et accès', 'Administrateur'];
      return [titreFiche(v), v.retirer ? ficheDe(v).nom || '' : 'Comptes et accès'];
    },
    corps: id => `<div class="reglages reglages__page fo">${page(id)}</div>`,
    ...plus
  });

  /* ---------- gestes ---------- */
  const ici = () => viser(S.idIci);
  const allerFiche = v => C().aller('acces', `${v.appli}-${v.cible}`);
  const maj = d => {
    const v = viser(d.cle),
      f = ficheDe(v);
    return { v, f, don: donDe(v, f) };
  };
  /* l'écran se redessine pendant qu'on écrit (une lecture arrive, le club bouge) : le champ garde la main et le curseur */
  function garderLaMain() {
    const a = doc.activeElement,
      cle = a && ['foChamp', 'foCherche'].find(k => a.dataset[k]);
    if (!cle) return;
    const sel = `[data-${cle === 'foChamp' ? 'fo-champ' : 'fo-cherche'}="${a.dataset[cle]}"]`,
      pos = a.type === 'date' ? null : a.selectionStart;
    setTimeout(() => {
      const n = doc.querySelector(sel);
      if (!n || a.isConnected || (doc.activeElement && doc.activeElement !== doc.body)) return;
      n.focus({ preventScroll: true });
      if (pos !== null) n.setSelectionRange(pos, pos);
    });
  }
  let minuteur = 0;
  doc.addEventListener('input', ev => {
    const c = ev.target.closest('[data-fo-cherche]');
    if (c) {
      const quoi = c.dataset.foCherche;
      S[quoi === 'liste' ? 'q' : 'qClub'] = c.value;
      clearTimeout(minuteur);
      minuteur = setTimeout(peindre(quoi), 250);
      return;
    }
    const x = ev.target.closest('[data-fo-champ]');
    if (!x) return;
    const { v, f, don } = maj(x.dataset),
      z = x.closest('.fo-don');
    don[x.dataset.foChamp] = x.value;
    if (x.dataset.foChamp !== 'jour') return;
    // la phrase et le bouton suivent la date, sans redessiner : le champ garde la main
    don.erreur = '';
    const err = passe(don.jour) ? 'La date de fin est déjà passée.' : '';
    z.querySelector('[data-fo-err]').textContent = err;
    x.closest('.champ').toggleAttribute('data-etat', false);
    if (err) x.closest('.champ').dataset.etat = 'erreur';
    z.querySelector('[data-fo-fin]').textContent = phraseFin(don);
    z.querySelector('[data-fo="donner"] .bouton__nom').textContent = nomBouton(v, f, don);
  });
  Object.assign(GESTES, {
    appli(d) {
      const v = ici();
      S.appli = d.v;
      // le même compte dans l'autre appli ; un club n'est pas un compte : on revient à la liste
      if (v && v.appli !== 'achat' && v.appli !== 'buvette' && d.v !== 'buvette')
        return C().aller('acces', `${d.v}-${v.cible}`);
      if (v) return C().aller('acces');
      C().redessiner();
    },
    effacer(d) {
      S[d.quoi === 'liste' ? 'q' : 'qClub'] = '';
      const c = doc.querySelector(`[data-fo-cherche="${d.quoi}"]`);
      if (c) {
        c.value = '';
        c.focus({ preventScroll: true });
      }
      peindre(d.quoi)();
    },
    histoAppli(d) {
      S.histo = d.v;
      C().redessiner();
    },
    suite(d) {
      const appli = S.histo;
      return demander(`${RACINE}/journal?appli=${appli}&avant=${encodeURIComponent(d.v)}`).then(
        r => {
          const s = S.suite[appli] || { lignes: [] };
          S.suite[appli] = { lignes: s.lignes.concat(r.lignes), suite: r.suite };
          C().redessiner();
        },
        e => window.Socle.message({ etat: 'erreur', titre: 'La suite ne s’affiche pas', detail: e.message })
      );
    },
    ouvrirDon(d) {
      maj(d).don.ouvert = true;
      C().redessiner();
    },
    donFormule(d) {
      maj(d).don.formule = d.v;
      C().redessiner();
    },
    donDuree(d) {
      const { don } = maj(d);
      don.duree = d.v;
      don.erreur = '';
      C().redessiner();
    },
    async donner(d) {
      const { v, f, don } = maj(d),
        fin = finDe(don),
        n = nomFormule(v.appli, don.formule);
      if (don.duree === 'date' && (!fin || passe(fin))) {
        don.erreur = fin ? 'La date de fin est déjà passée.' : 'Choisis le dernier jour.';
        return C().redessiner();
      }
      let r;
      try {
        r = await demander(RACINE + '/donner', {
          appli: v.appli,
          cible: v.cible,
          formule: don.formule,
          motif: don.motif,
          ...(fin ? { fin } : { illimite: true })
        });
      } catch (e) {
        return erreur('Accès non donné', e);
      }
      change(v, r.etat);
      window.Socle.message({
        etat: 'reussi',
        titre: v.appli === 'buvette' ? `${n} donné à ${f.nom}` : `${n} donné à ${prenom(f.nom)}`,
        detail: fin ? 'Jusqu’au ' + date(lireJour(fin), true) : 'Sans limite'
      });
      C().redessiner();
    },
    async retirer(d) {
      const { v, f } = maj(d),
        n = nomFormule(v.appli, f.e.offert.formule);
      let r;
      try {
        r = await demander(RACINE + '/retirer', {
          appli: v.appli,
          cible: v.cible,
          ...('ancien' in d ? { ancien: true } : {})
        });
      } catch (e) {
        if (!e.ancien) return erreur('Accès non retiré', e);
        S.ancien = d.cle;
        return C().redessiner();
      }
      S.ancien = '';
      change(v, r.etat);
      window.Socle.message({ etat: 'reussi', titre: n + ' retiré', detail: f.nom });
      allerFiche(v);
    },
    choisirClub(d) {
      S.club[d.achat] = { id: d.id, nom: d.nom };
      C().redessiner();
    },
    async rattacher(d) {
      const c = S.club[d.achat];
      let r;
      try {
        r = await demander(RACINE + '/rattacher', { achat: d.achat, club: c.id });
      } catch (e) {
        if (e.status === 409) LU.delete(RACINE + '/achats');
        erreur('Achat non rattaché', e);
        return C().redessiner();
      }
      S.qClub = '';
      delete S.club[d.achat];
      oublier(RACINE);
      S.suite = {};
      window.Socle.message({
        etat: 'reussi',
        titre: `${nomFormule('buvette', r.formule)} ouvert pour ${r.club.nom}`,
        detail: 'Jusqu’au ' + date(r.fin, true)
      });
      allerFiche({ appli: 'buvette', cible: r.club.id });
    }
  });
  /* un accès vient de changer : la fiche prend la réponse du serveur, le reste sera relu */
  function change(v, e) {
    const url = adresseFiche(v),
      x = LU.get(url);
    oublier(RACINE);
    delete S.don[cleDon(v)];
    S.suite = {};
    if (!x || !x.d) return;
    if (v.appli === 'buvette') x.d = e;
    else x.d = { ...x.d, applis: { ...x.d.applis, [v.appli]: e } };
    LU.set(url, x);
  }
  /* d'une fiche à l'autre, l'écran est le même pour l'appli : au téléphone, chaque page commence en haut */
  addEventListener('hashchange', () => {
    S.ancien = '';
    if (!large() && /^#\/(acces|reglage\/(formule|comparer|passer-|annee|annuler|historique))/.test(location.hash))
      requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, 0)));
  });

  window.Administration = {
    ecran,
    PAGES: { acces: ['Comptes et accès', () => page(S.idIci || '')], historique: ['Historique', historique] },
    /* les lignes du groupe, et combien d'achats attendent leur club */
    lignes: () => {
      const n = attendus().length;
      return [
        {
          id: 'acces',
          href: '#/acces',
          picto: 'groupe',
          titre: 'Comptes et accès',
          detail: n ? (n > 1 ? `${n} achats à rattacher` : 'Un achat à rattacher') : 'Donner ou retirer un accès'
        },
        {
          id: 'historique',
          href: C().page('historique'),
          picto: 'horloge',
          titre: 'Historique',
          detail: 'Qui a donné quoi, et quand'
        }
      ];
    }
  };
})();
