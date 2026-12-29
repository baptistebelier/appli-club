/* Nouvelle /Dojo — dojo/fiches.js : la fiche d'un élève et celle d'un groupe (Figma 271:2, 27/12/2026).
   Une seule description de la fiche (sa formule, ses gestes, ses parties), et trois façons de la montrer :
   A « Le dossier » : la carte violette, puis un intercalaire par partie ; B « Tout sur une page » : une carte par partie ;
   C « Le sommaire à côté » : la carte violette porte le menu. Au téléphone, toujours A.
   L'adresse garde la partie ouverte : « #/eleve/clé/paiements ». Changer de partie se fait sur place. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    R = window.REGLES,
    esc = DJ.esc;
  const F = (DJ.fiches = {});
  /* toutes : la fiche dont la liste entière est ouverte ; vues : combien de séances y sont déjà arrivées */
  const S = (DJ.S.fiches = { toutes: '', vues: 0 });
  const LOT = 14;
  const id = k => `data-id="${esc(k)}"`;

  /* ---------- l'adresse : « clé » ou « clé/partie » ---------- */
  const PAGES = {
    eleve: {
      affichage: 'ficheEleve',
      liste: 'eleves',
      retour: 'Élèves',
      parties: [
        ['seances', 'Séances', 'agenda'],
        ['paiements', 'Paiements', 'argent'],
        ['progression', 'Progression', 'statistiques'],
        ['echanges', 'Échanges', 'message'],
        ['saison', 'Saison', 'trophee'],
        ['fiche', 'Fiche', 'joueur']
      ]
    },
    groupe: {
      affichage: 'ficheGroupe',
      liste: 'groupes',
      retour: 'Groupes',
      parties: [
        ['seances', 'Séances', 'agenda'],
        ['eleves', 'Élèves', 'groupe'],
        ['discussion', 'Discussion', 'message']
      ]
    }
  };
  F.lire = (page, adresse) => {
    const t = String(adresse || ''),
      i = t.lastIndexOf('/'),
      v = i > 0 ? t.slice(i + 1) : '';
    return PAGES[page].parties.some(p => p[0] === v)
      ? { cle: t.slice(0, i), partie: v, dite: true }
      : { cle: t, partie: 'seances', dite: false };
  };
  /* l'écran, pour les squelettes : l'affichage, et la partie ouverte si ce n'est pas la première */
  F.sorte = (page, adresse) => {
    const { partie } = F.lire(page, adresse),
      a = DJ.affichage(PAGES[page].affichage);
    return a + (partie === 'seances' || a === 'b' ? '' : '-' + partie);
  };
  /* ce qui est ouvert en ce moment : dans la fiche seule, ou à côté de la liste */
  const ouverte = page => (DJ.S.vue === page ? DJ.S.id : DJ.S[PAGES[page].liste].choisi);

  /* ---------- les séances ---------- */
  const seance = x => '#/seance/' + encodeURIComponent(x.id);
  const annee = d => (d.slice(0, 4) === DJ.auj().slice(0, 4) ? '' : ' ' + d.slice(0, 4));
  const themeDe = x => (x.s && x.s.theme) || '';
  /* k : celle d'un élève (ce qui lui manque et ce qu'il reste à régler) ; sinon, celle d'un groupe */
  const ligneSeance = (x, k) => {
    const passe = x.d < DJ.auj(),
      pr = x.seule ? (x.s && x.s.pres) || {} : M.presences(x),
      r = k ? M.reglement(x, k) : null,
      presents = Object.values(pr).filter(p => p === 'P').length;
    return B.ligne({
      ...(x.seule ? {} : { href: seance(x) }),
      classe: x.annulee ? 'dj-ligne-annulee' : '',
      gauche: B.date(x.d),
      titre: themeDe(x) || (k ? x.g.name || 'Séance' : passe ? 'Sans thème' : 'Thème à choisir'),
      detail: [
        B.jourHeure(x) + (passe ? annee(x.d) : ''),
        k && themeDe(x) && !x.g.once && x.g.name,
        x.annulee
          ? 'annulée'
          : k
            ? { A: 'absence', E: 'absence excusée' }[passe && pr[k]]
            : passe && presents && DJ.pluriel(presents, 'présent'),
        !passe && M.rang(x).replace(/ sur .*/, '')
      ]
        .filter(Boolean)
        .join(', '),
      alerte: [
        M.manque(x, k),
        passe && r && !r.ok && (r.t === 'du' || r.t === 'seance') ? r.txt.replace(' · ', ' ') : ''
      ]
        .filter(Boolean)
        .join(', '),
      signe: true
    });
  };
  const aVenir = test => M.seances(DJ.auj(), DJ.plus(DJ.auj(), 60), 'tous').filter(test).slice(0, 4);
  /* toutes les séances passées d'un groupe, la plus récente d'abord */
  const passeesDe = g =>
    D.uneFois('passées ' + g.id, () => {
      const dates = [g.from, g.at && DJ.iso(new Date(g.at))].filter(Boolean).concat(g.extra || []),
        l = [];
      let debut = dates.sort()[0] || DJ.plus(DJ.auj(), -120);
      debut = [debut, DJ.plus(DJ.auj(), -1100)].sort()[1];
      for (let d = DJ.plus(DJ.auj(), -1); d >= debut; d = DJ.plus(d, -1))
        if (R.trainOn(g, d)) l.push(M.trouver(M.idSeance(g, d)));
      return l;
    });
  const liste = (l, k) => B.lignes(l.map(x => ligneSeance(x, k)).join(''));
  /* la liste entière, mois par mois ; la suite arrive quand on descend */
  function toutes(l, k) {
    const vues = l.slice(0, S.vues || LOT),
      reste = l.length - vues.length,
      mois = [];
    vues.forEach(x => {
      const m = x.d.slice(0, 7);
      if (!mois.length || mois[mois.length - 1].m !== m) mois.push({ m, l: [] });
      mois[mois.length - 1].l.push(x);
    });
    return (
      mois
        .map(
          ({ m, l }) => `<h4 class="dj-mois">${DJ.maj(DJ.MOIS[+m.slice(5) - 1])}${annee(m + '-01')}</h4>${liste(l, k)}`
        )
        .join('') +
      (reste
        ? `<p class="t-petit t-second" data-suite>${reste > 1 ? `Les ${reste} plus anciennes arrivent` : 'La plus ancienne arrive'} quand tu descends.</p>`
        : '')
    );
  }
  /* o : { avenir, passees, k, nom, attrs, vide } ; n : combien de séances passées avant « Voir les… » */
  const corpsSeances = (cle, o, n) => {
    if (!o.avenir.length && !o.passees.length) return o.vide;
    const total = o.passees.length,
      entiere = S.toutes === cle && total > n;
    return (
      B.partie('À venir', { nom: o.nom, attrs: o.attrs }) +
      (o.avenir.length ? liste(o.avenir, o.k) : B.dit('Rien de posé pour l’instant.')) +
      (total
        ? B.partie('Passées', { nombre: entiere ? `${total} séances` : total }) +
          (entiere ? toutes(o.passees, o.k) : liste(o.passees.slice(0, n), o.k)) +
          (total > n && !entiere
            ? `<button class="bouton bouton--discret bouton--plein" type="button" data-a="ficheToutes">${P('horloge')}<span class="bouton__nom">Voir les ${total} séances</span></button>`
            : '')
        : '')
    );
  };

  /* ---------- le geste principal : poser, écrire le bilan, ou un nouvel achat ; un seul à la fois ---------- */
  /* data-long : la fin du nom, cachée quand la place manque */
  const long = t => `<span data-long>${esc(t)}</span>`;
  const gestePoser = (n, attrs) => ({
    picto: 'agenda',
    nom: n > 1 ? `Poser ${long('les ')}${n} séances` : 'Poser la séance',
    attrs
  });
  const gesteBilan = x => ({
    picto: 'crayon',
    nom: `Écrire le bilan${long(` du ${DJ.date(x.d).getDate()}`)}`,
    dit: `Écrire le bilan du ${DJ.jourLong(x.d).toLowerCase()}`,
    href: seance(x)
  });
  const geste = (g, picto) => {
    if (!g) return '';
    const dedans = `${picto ? P(g.picto) : ''}<span class="bouton__nom">${g.nom}</span>`,
      classe = `class="bouton bouton--principal bouton--plein"${g.dit ? ` aria-label="${esc(g.dit)}"` : ''}`;
    return g.href
      ? `<a ${classe} href="${esc(g.href)}">${dedans}</a>`
      : `<button ${classe} type="button" ${g.attrs}>${dedans}</button>`;
  };

  /* ---------- le dernier mot d'une discussion ---------- */
  const mot = m => DJ.net(m.txt || m.x) || (m.ko ? 'Autocollant' : m.k === 'video' ? 'Vidéo' : 'Photo');
  const quandDit = m => {
    const t = new Date(m.at || 0),
      j = DJ.iso(t);
    return j === DJ.auj()
      ? `${t.getHours()} h ${String(t.getMinutes()).padStart(2, '0')}`
      : j === DJ.plus(DJ.auj(), -1)
        ? 'Hier'
        : DJ.jourCourt(j) + annee(j);
  };
  const derniers = (l, n) =>
    l
      .slice(-n)
      .map(
        m =>
          `<div class="dj-mot"${m.by === D.moi ? ' data-moi' : ''}><p class="dj-bulle">${esc(mot(m).slice(0, 280))}</p><span class="t-petit t-second">${esc(`${m.by === D.moi ? 'Toi' : DJ.prenom(M.nom(m.by))} · ${quandDit(m)}`)}</span></div>`
      )
      .join('');

  const ditAttente = x =>
    `${DJ.pluriel(x.l.length, 'séance posée', 'séances posées')}, ${x.deja ? 'à relier à son achat' : 'pas encore dans ses achats'}`;

  /* ================= la description d'un élève ================= */
  function eleve(k) {
    const f = DJ.formuleDe(k),
      fiche = D.get('eleve', k) || {},
      passees = M.historique(k),
      bilans = passees.filter(x => M.manque(x, k) === 'Bilan à écrire'),
      fil = M.fil('e:' + k),
      achat = f ? `${id(k)} data-achat="${esc(f.a.id)}"` : '',
      finie = f && !f.abo && f.n && f.faites >= f.n,
      [attente] = DJ.formulesEnAttente(k); // prise en ligne, pas encore dans ses achats : une à la fois
    const ses = {
      avenir: M.posees(k),
      passees,
      k,
      nom: 'Nouvelle séance',
      attrs: `data-a="nouvelleSeance" ${id(k)}`,
      vide: DJ.etat(
        'agenda',
        'Pas encore de séance',
        'Pose une séance ou ajoute cet élève à un groupe.',
        `<button class="bouton bouton--discret" type="button" data-a="nouvelleSeance" ${id(k)}>${P('plus')}<span class="bouton__nom">Nouvelle séance</span></button>`
      )
    };
    const saison = DJ.etatSaison(k),
      parties = {
        seances: {
          alerte: bilans.length,
          detail: bilans.length
            ? DJ.pluriel(bilans.length, 'bilan à écrire', 'bilans à écrire')
            : passees.length
              ? DJ.pluriel(passees.length, 'passée')
              : ses.avenir.length
                ? `${ses.avenir.length} à venir`
                : 'Pas encore de séance',
          corps: n => corpsSeances('eleve ' + k, ses, n)
        },
        paiements: {
          detail: f ? DJ.maj(f.paiement) : M.situation(k).faire || 'Aucun achat en cours',
          corps: () => DJ.ongletPaiements(k),
          resume: () => DJ.resumePaiements(k)
        },
        progression: {
          detail: fiche.lvl ? `Niveau ${fiche.lvl}` : 'Pas encore évalué',
          corps: () => DJ.ongletProgression(k),
          resume: () => DJ.resumeProgression(k)
        },
        echanges: {
          detail: fil.length ? quandDit(fil[fil.length - 1]) : 'Pas encore de message',
          corps: () => DJ.discussion('e:' + k),
          resume: () =>
            B.partie('Échanges', { nom: fil.length ? 'Répondre' : 'Écrire', attrs: `data-a="eleveEcrire" ${id(k)}` }) +
            (derniers(fil, 1) || B.dit('Écris-lui : il te répond dans /Buvette.'))
        },
        saison: {
          detail: saison ? saison[1] : 'Rien de prévu',
          corps: () => DJ.ongletSaison(k),
          resume: () => DJ.resumeSaison(k)
        },
        fiche: {
          detail: 'Coordonnées, note',
          corps: () => DJ.ongletFiche(k),
          resume: () => DJ.resumeFiche(k)
        }
      };
    return {
      page: 'eleve',
      cle: k,
      nom: M.nom(k),
      sous: M.sesCours(k, 'Sans cours'),
      parties,
      formule: f
        ? {
            attente: attente && `${attente.nom}, prise en ligne : ${ditAttente(attente)}`,
            nom: f.abo ? `${f.nom}, en ${DJ.MOIS[DJ.date(DJ.auj()).getMonth()]}` : f.nom,
            faites: f.faites,
            n: f.n,
            posees: f.posees.length,
            detail: [
              f.posees.length ? `${f.posees.length} à venir` : '',
              f.reste ? `${f.reste} à poser` : '',
              f.paiement
            ]
          }
        : attente
          ? {
              nom: `${attente.nom}, prise en ligne`,
              faites: attente.jours.filter(d => d < DJ.auj()).length,
              n: attente.t === 'pack' ? +attente.o.seances || 0 : 0,
              posees: attente.jours.filter(d => d >= DJ.auj()).length,
              detail: [ditAttente(attente)]
            }
          : { nom: 'Pas de formule en cours', faites: passees.length },
      principal: attente
        ? {
            picto: 'plus',
            nom: attente.deja ? `Relier${long(' les séances')}` : `Ajouter${long(' à ses achats')}`,
            dit: attente.deja ? 'Relier les séances' : 'Ajouter à ses achats',
            attrs: `data-a="noterFormule" ${id(k)} data-lot="${esc(attente.id)}"`
          }
        : f && f.reste
          ? gestePoser(f.reste, `data-a="poserSeances" ${achat}`)
          : bilans.length
            ? gesteBilan(bilans[0])
            : !f || finie
              ? { picto: 'plus', nom: 'Nouvel achat', attrs: `data-a="nouvelAchat" ${id(k)}` }
              : null,
      gestes: [
        ['message', 'Écrire', `data-a="eleveEcrire" ${id(k)}`],
        ['argent', 'Paiement', `data-a="notePaiement" ${id(k)}`]
      ],
      menu: f ? ['Actions sur cet achat', `data-a="achatMenu" ${achat}`] : null,
      inviter: DJ.invitation(k),
      avis: DJ.avisADemander(k)
    };
  }

  /* ================= la description d'un groupe ================= */
  const etatCycle = g => {
    const c = R.cycleCourant(g, DJ.auj());
    return c
      ? Object.assign(
          { c },
          R.cycleEtat(g, c, d => M.seance(g, d), DJ.auj())
        )
      : null;
  };
  function groupe(g) {
    const e = etatCycle(g),
      passees = passeesDe(g),
      bilans = passees.filter(x => M.manque(x) === 'Bilan à écrire'),
      n = M.eleves(g).length,
      places = g.max ? `${n} sur ${g.max}` : DJ.pluriel(n, 'élève'),
      chan = D.get('chan', g.id),
      fil = chan ? M.fil('c:' + g.id) : [],
      poser = `data-a="poserGroupe" ${id(g.id)}`,
      ses = {
        avenir: aVenir(x => x.g.id === g.id),
        passees,
        nom: 'Ajouter des séances',
        attrs: poser,
        vide: DJ.etat(
          'agenda',
          'Pas de séance',
          'Ce groupe n’a pas de séance dans les semaines qui viennent.',
          `<button class="bouton bouton--discret" type="button" ${poser}>${P('plus')}<span class="bouton__nom">Ajouter des séances</span></button>`
        )
      };
    return {
      page: 'groupe',
      cle: g.id,
      nom: g.name,
      sous: M.sousTitreGroupe(g),
      parties: {
        seances: {
          alerte: bilans.length,
          detail: bilans.length
            ? DJ.pluriel(bilans.length, 'bilan à écrire', 'bilans à écrire')
            : passees.length
              ? DJ.pluriel(passees.length, 'passée')
              : 'Rien de passé',
          corps: n => corpsSeances('groupe ' + g.id, ses, n)
        },
        eleves: { detail: places, corps: () => DJ.ongletEleves(g) },
        discussion: {
          detail: !chan ? 'À créer' : fil.length ? DJ.pluriel(fil.length, 'message') : 'Pas encore de message',
          corps: () => DJ.ongletDiscussion(g),
          resume: () =>
            chan
              ? B.partie('Discussion', { nom: 'Écrire', attrs: `data-a="ecrireGroupe" ${id(g.id)}` }) +
                (derniers(fil, 2) || B.dit('Le premier message lance la discussion du groupe.'))
              : B.partie('Discussion', { nom: 'Créer', attrs: `data-a="creerDiscussion" ${id(g.id)}` }) +
                B.dit('Ce groupe n’a pas encore de discussion /Buvette.')
        }
      },
      formule: e
        ? {
            nom: e.c.nom || 'Formule',
            faites: e.faites,
            n: e.prevues,
            posees: e.aVenir + e.aVerifier,
            detail: [
              e.aVenir ? `${e.aVenir} à venir` : '',
              e.aVerifier ? DJ.pluriel(e.aVerifier, 'appel à faire', 'appels à faire') : '',
              e.sansDate ? `${e.sansDate} sans date` : ''
            ]
          }
        : { nom: 'Pas de formule en cours', faites: passees.filter(x => !x.annulee).length },
      principal: e && e.sansDate ? gestePoser(e.sansDate, poser) : bilans.length ? gesteBilan(bilans[0]) : null,
      gestes: [
        ['message', 'Écrire', `data-a="ecrireGroupe" ${id(g.id)}`],
        ['crayon', 'Modifier', `data-a="groupeMenu" ${id(g.id)}`]
      ],
      menu: e ? ['Modifier la formule', `data-a="formuleGroupe" ${id(g.id)} data-cycle="${esc(e.c.id)}"`] : null,
      inviter: null
    };
  }
  DJ.A.ecrireGroupe = async d => {
    if (!D.get('chan', d.id)) {
      const oui = await DJ.confirmer({
        titre: 'Créer la discussion ?',
        texte: 'Les élèves du groupe la verront dans /Buvette.',
        oui: 'Créer',
        non: 'Pas maintenant'
      });
      if (!oui) return;
      DJ.A.creerDiscussion(d);
    }
    DJ.ouvrirConversation('c:' + d.id);
  };
  const decrire = (page, cle) => {
    if (page === 'eleve') return eleve(cle);
    const g = M.groupe(cle);
    return g ? groupe(g) : null;
  };

  /* ================= les morceaux communs ================= */
  const compte = o =>
    `<b>${o.faites}${o.n ? '/' + o.n : ''}</b> ${o.faites > 1 || o.n > 1 ? 'séances faites' : 'séance faite'}`;
  const formule = o => {
    const f = o.formule,
      detail = (f.detail || []).filter(Boolean).join(', ');
    return `<p class="dj-formule__nom">${esc(f.nom)}</p><p class="dj-formule__compte">${compte(f)}</p>${B.tirets(f.n, f.faites, f.posees)}${detail ? `<p class="dj-formule__etat">${esc(DJ.maj(detail))}</p>` : ''}${f.attente ? `<p class="dj-formule__attente">${esc(f.attente)}</p>` : ''}`;
  };
  const menu = o => (o.menu ? B.surFoncePicto('plusdoptions', ...o.menu) : '');
  const carte = o =>
    `<section class="dj-fonce dj-formule" aria-label="${esc(o.formule.nom)}"><div class="dj-formule__textes">${formule(o)}</div><div class="dj-formule__gestes">${geste(o.principal, true)}<div class="dj-formule__rang">${o.gestes.map(([, nom, attrs]) => B.surFonce(nom, attrs)).join('')}${menu(o)}</div></div></section>`;
  const inviter = (o, c = '') =>
    o.inviter
      ? `<section class="dj-inviter${c}">${P('envoyer')}<div class="ligne__textes"><p class="t-corps-fort">Pas encore de compte</p><p class="t-petit">${esc(o.inviter.detail)}</p></div><button class="bouton bouton--discret" type="button" ${o.inviter.attrs}><span class="bouton__nom">${esc(c ? o.inviter.court : o.inviter.nom)}</span></button></section>`
      : '';
  const avis = (o, c = '') =>
    o.avis
      ? `<section class="dj-inviter${c}">${P('etoile')}<div class="ligne__textes"><p class="t-corps-fort">Son avis</p><p class="t-petit">${esc(o.avis)} n’a pas encore donné son avis.</p></div><button class="bouton bouton--discret" type="button" data-a="demanderSonAvis" data-k="${esc(o.cle)}"><span class="bouton__nom">${c ? 'Demander' : 'Demander son avis'}</span></button></section>`
      : '';
  const tete = o =>
    DJ.large()
      ? `<div class="dj-fiche__tete">${DJ.avatar(o.nom)}<div class="entete__titres"><h2 class="entete__titre">${esc(o.nom)}</h2><span class="entete__sous">${esc(o.sous)}</span></div>${DJ.boutonAffichage(PAGES[o.page].affichage, true)}</div>`
      : '';
  /* les parties, dans l'ordre : { v, nom, picto, alerte, detail, corps, resume } */
  const parties = o => PAGES[o.page].parties.map(([v, nom, picto]) => ({ v, nom, picto, ...o.parties[v] }));
  const onglet = (p, partie) =>
    `type="button" role="tab" aria-selected="${p.v === partie}" data-a="fichePartie" data-id="${p.v}"`;
  const panneau = (o, p, n, classe = '') =>
    `<div class="dossier__panneau dj-partie${classe}" role="tabpanel" aria-label="${p.nom}" data-partie="${p.v}">${p.corps(n)}</div>`;
  /* combien de séances passées avant « Voir les… » */
  const COMBIEN = { a: 6, b: 5, c: 8 };

  /* ================= les trois affichages ================= */
  const A = (o, partie) => {
    const l = parties(o);
    return `${tete(o)}${carte(o)}${inviter(o)}${avis(o)}<div class="dossier"><div class="dossier__onglets" role="tablist" data-n="${l.length}">${l
      .map(
        p =>
          `<button class="dossier__onglet" ${onglet(p, partie)} aria-label="${esc(p.nom + (p.alerte ? ', ' + p.detail : ''))}" title="${p.nom}">${P(p.picto)}<span class="dossier__nom">${p.nom}</span>${p.alerte ? `<span class="dj-alerte">${p.alerte}</span>` : ''}</button>`
      )
      .join('')}</div>${panneau(
      o,
      l.find(p => p.v === partie),
      COMBIEN.a
    )}</div>`;
  };
  /* deux colonnes sur grand écran ; sur une seule, « order » remet les parties dans l'ordre du dossier */
  const COLONNES = {
    eleve: [
      ['seances', 'echanges', 'fiche'],
      ['paiements', 'progression', 'saison']
    ],
    groupe: [['seances'], ['eleves', 'discussion']]
  };
  const Bb = o => {
    const l = parties(o);
    return `${tete(o)}${carte(o)}${inviter(o)}${avis(o)}<div class="dj-resumes">${COLONNES[o.page]
      .map(
        c =>
          `<div class="dj-resumes__col">${c
            .map(v => {
              const i = l.findIndex(p => p.v === v),
                p = l[i];
              return `<section class="carte dj-partie" style="order:${i}" aria-label="${p.nom}" data-partie="${v}">${p.resume ? p.resume() : p.corps(COMBIEN.b)}</section>`;
            })
            .join('')}</div>`
      )
      .join('')}</div>`;
  };
  const C = (o, partie) => {
    const l = parties(o);
    return `<div class="dossier dj-sommaire"><aside class="dj-fonce dj-sommaire__cote"><div class="dj-sommaire__haut">${DJ.avatar(o.nom)}${DJ.boutonAffichage(PAGES[o.page].affichage, true)}</div><div><h2 class="t-section">${esc(o.nom)}</h2><p class="t-petit">${esc(o.sous)}</p></div><div class="dj-formule__textes">${formule(o)}</div>${geste(o.principal)}<div class="dj-formule__rang">${o.gestes.map(([picto, nom, attrs]) => B.surFoncePicto(picto, nom, attrs)).join('')}${menu(o)}</div><div class="dj-sommaire__menu" role="tablist" aria-orientation="vertical">${l
      .map(
        p =>
          `<button class="dj-sommaire__partie" ${onglet(p, partie)}>${P(p.picto)}<span><b>${p.nom}</b><span>${esc(p.detail)}</span></span></button>`
      )
      .join('')}</div>${inviter(o, ' dj-inviter--cote')}${avis(o, ' dj-inviter--cote')}</aside>${panneau(
      o,
      l.find(p => p.v === partie),
      COMBIEN.c
    )}</div>`;
  };
  const RENDUS = { a: A, b: Bb, c: C };
  F.html = (page, cle, partie = 'seances') => {
    const o = decrire(page, cle),
      v = DJ.affichage(PAGES[page].affichage);
    return `<div class="pile dj-fiche dj-fiche--${v}" data-cle="fiche" data-page="${page}" data-de="${esc(cle)}">${RENDUS[v](o, partie)}</div>`;
  };

  /* ---------- le squelette : les mêmes boîtes, aux mêmes places ---------- */
  F.squelette = (page, adresse) => {
    const { partie } = F.lire(page, adresse),
      v = DJ.affichage(PAGES[page].affichage),
      l = PAGES[page].parties,
      os = (largeur, h = '0.875rem') => `<span class="os" style="--l:${largeur};--h:${h}"></span>`,
      rond = h => `<span class="os os--rond" style="--h:${h}"></span>`,
      carre = '<span class="dj-sur-fonce dj-sur-fonce--picto"></span>',
      ligne = `<div class="ligne"><span class="tri-date"></span><span class="ligne__textes">${os('45%')}${os('30%')}</span></div>`,
      seances = n =>
        `<div class="dj-partie__tete">${os('6rem', '1.125rem')}<span class="bouton bouton--discret">${os('8rem')}</span></div>${B.lignes(ligne.repeat(n))}`,
      textes = `${os('8rem')}${os('11rem', v === 'c' ? '1rem' : '3rem')}${os('100%', '0.5rem')}${os('6rem')}`,
      haut = DJ.large()
        ? `<div class="dj-fiche__tete">${rond('4rem')}<div class="entete__titres dj-os-textes">${os('10rem', '1.5rem')}${os('7rem')}</div><span class="bouton-picto"></span></div>`
        : '',
      violet = `<div class="dj-fonce dj-formule"><div class="dj-formule__textes dj-os-textes">${textes}</div><div class="dj-formule__gestes"><span class="dj-sur-fonce"></span><div class="dj-formule__rang"><span class="dj-sur-fonce"></span><span class="dj-sur-fonce"></span>${carre}</div></div></div>`;
    const dedans = {
      a: () =>
        `${haut}${violet}<div class="dossier"><div class="dossier__onglets" data-n="${l.length}">${l.map(([p, nom]) => `<span class="dossier__onglet" aria-selected="${p === partie}">${os(DJ.large() ? nom.length / 2 + 'rem' : p === partie ? '5rem' : '1.25rem')}</span>`).join('')}</div><div class="dossier__panneau dj-partie">${seances(6)}</div></div>`,
      b: () =>
        `${haut}${violet}<div class="dj-resumes">${COLONNES[page].map(c => `<div class="dj-resumes__col">${c.map(p => `<div class="carte dj-partie" style="order:${l.findIndex(x => x[0] === p)}">${seances(p === 'seances' ? 5 : 2)}</div>`).join('')}</div>`).join('')}</div>`,
      c: () =>
        `<div class="dossier dj-sommaire"><div class="dj-fonce dj-sommaire__cote"><div class="dj-sommaire__haut">${rond('3.5rem')}${carre}</div><div class="dj-os-textes">${os('70%', '1.25rem')}${os('50%')}</div><div class="dj-formule__textes dj-os-textes">${textes}</div><span class="dj-sur-fonce"></span><div class="dj-formule__rang">${carre.repeat(3)}</div><div class="dj-sommaire__menu">${l.map(([p]) => `<span class="dj-sommaire__partie" aria-selected="${p === partie}"><span class="dj-os-textes">${os('5rem')}${os('6rem')}</span></span>`).join('')}</div></div><div class="dossier__panneau dj-partie">${seances(8)}</div></div>`
    }[v]();
    return `<div class="pile dj-fiche dj-fiche--${v}" aria-hidden="true">${dedans}</div>`;
  };

  /* ================= les gestes ================= */
  const laFiche = () => document.querySelector('#dj-page .dj-fiche[data-page]');
  /* remplit de nouveau une partie, sans toucher au reste de la page : l'élève, la liste et les défilements ne bougent pas */
  function remplir(v) {
    const r = laFiche(),
      z = r && r.querySelector(v ? `[data-partie="${v}"]` : '.dossier__panneau');
    if (!z) return;
    D.pendantDessin(() => {
      const { page, de } = r.dataset,
        o = decrire(page, de),
        aff = DJ.affichage(PAGES[page].affichage),
        p = o && parties(o).find(x => x.v === (v || F.lire(page, ouverte(page)).partie));
      if (!p) return;
      const placer = window.Colonnes.avant(document.getElementById('dj'), document.getElementById('dj-page'));
      if (v) {
        // la même partie, plus longue : les lignes déjà là ne sont pas refaites, le clavier y reste
        const neuf = z.cloneNode(false);
        neuf.innerHTML = p.corps(COMBIEN[aff]);
        window.Socle.accorder(z, neuf.outerHTML);
      } else {
        z.innerHTML = p.corps(COMBIEN[aff]);
        z.dataset.partie = p.v;
        z.setAttribute('aria-label', p.nom);
        DJ.nommerEcran();
      }
      window.Socle.init(z);
      placer(false);
      DJ.apresDessin.forEach(f => f());
    });
  }
  DJ.A.fichePartie = (d, b) => {
    const r = b.closest('.dj-fiche'),
      { page, de } = r.dataset,
      adresse = de + '/' + d.id;
    r.querySelectorAll('[role="tab"]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    if (DJ.S.vue === page) DJ.S.id = adresse;
    else DJ.S[PAGES[page].liste].choisi = adresse;
    DJ.garderAdresse(page, adresse);
    window.Socle.dessinerApres(() => remplir(), { cle: page + ' ' + d.id });
  };
  /* le sommaire se parcourt aussi au clavier, de haut en bas */
  document.addEventListener('keydown', ev => {
    const m = ev.target.closest && ev.target.closest('.dj-sommaire__menu'),
      pas = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!m || !pas) return;
    ev.preventDefault();
    const l = [...m.children],
      b = l[(l.indexOf(ev.target) + pas + l.length) % l.length];
    b.focus();
    b.click();
  });
  DJ.A.ficheToutes = (d, b) => {
    const r = b.closest('.dj-fiche'),
      v = b.closest('[data-partie]').dataset.partie;
    S.toutes = r.dataset.page + ' ' + r.dataset.de;
    S.vues = LOT;
    remplir(v);
    // le bouton touché n'est plus là : la lecture reprend au premier mois
    const m = r.querySelector('.dj-mois');
    if (m) {
      m.tabIndex = -1;
      m.focus({ preventScroll: true });
    }
  };
  /* les plus anciennes arrivent avant qu'on touche le bas de la liste */
  const guetteur =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          l => {
            if (!l.some(x => x.isIntersecting && x.target.isConnected)) return;
            guetteur.disconnect();
            S.vues += LOT;
            remplir('seances');
          },
          { rootMargin: '0px 0px 240px' }
        )
      : null;

  /* depuis un résumé (affichage B), la partie entière s'ouvre dans un panneau */
  const entiere = d => {
    const o = decrire(d.page, d.de),
      p = o && parties(o).find(x => x.v === d.partie);
    return p ? { o, p } : null;
  };
  DJ.A.ficheEntiere = (d, b) => {
    const r = laFiche(),
      e = r && entiere({ page: r.dataset.page, de: r.dataset.de, partie: d.id });
    if (!e) return;
    DJ.panneau(
      e.p.nom,
      `<div class="dj-partie" data-entiere data-page="${e.o.page}" data-de="${esc(e.o.cle)}" data-partie="${e.p.v}">${e.p.corps(COMBIEN.b)}</div>`,
      '',
      { sous: e.o.nom }
    );
  };

  let vise = '';
  DJ.apresDessin.push(() => {
    const suite = document.querySelector('#dj-page [data-suite]');
    if (suite && guetteur) {
      guetteur.disconnect();
      guetteur.observe(suite);
    }
    const p = document.querySelector('#dj-panneau[open] [data-entiere]'),
      e = p && entiere(p.dataset);
    if (e) {
      p.innerHTML = e.p.corps(COMBIEN.b);
      window.Socle.init(p);
    }
    // « Tout sur une page » n'a pas d'intercalaire : une adresse qui dit la partie y amène, une seule fois
    const r = laFiche();
    if (!r || location.hash === vise) return;
    vise = location.hash;
    const ici = F.lire(r.dataset.page, ouverte(r.dataset.page));
    if (!r.matches('.dj-fiche--b') || !ici.dite || ici.partie === 'seances') return;
    const c = r.querySelector(`[data-partie="${ici.partie}"]`);
    if (c) c.scrollIntoView({ block: 'start' });
  });
})();
