/* Nouvelle /Dojo — dojo/messages.js : les Messages et une conversation (maquettes Figma 156:2223 et 124:2).
   Trois affichages : la plus récente en haut avec ses filtres, les groupes en haut, ou dans l'ordre des prochains cours.
   La discussion ouverte est celle du socle (socle/discussion.js), la même que dans /Buvette :
   - e:<élève> : le suivi (collection suivi, { to, by, k, txt, at }) ;
   - c:<groupe> : sa discussion (collection chan, messages msg { ref: 'c:id', by, x, at }).
   Ce qui est lu est gardé dans les préférences du compte, comme dans /Buvette. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    esc = DJ.esc,
    Disc = window.Discussion;
  const S = (DJ.S.messages = { q: '', filtre: 'tout' });

  /* ce que cet appareil avait déjà lu, avant que les préférences du compte ne le retiennent (janvier 2027) */
  const luAvant = (() => {
    try {
      return JSON.parse(localStorage.getItem('dojo-lu') || '{}');
    } catch (e) {
      return {};
    }
  })();

  /* ---------- les conversations ---------- */
  M.fil = cid => {
    const id = cid.slice(2);
    return (cid[0] === 'e' ? parEleve().get(id) || [] : parGroupe().get(cid) || []).slice();
  };
  const ranger = (coll, cle) => {
    const m = new Map();
    D.liste(coll).forEach(x => (m.has(x[cle]) ? m.get(x[cle]).push(x) : m.set(x[cle], [x])));
    m.forEach(l => l.sort((a, b) => (a.at || 0) - (b.at || 0)));
    return m;
  };
  const parEleve = () => D.uneFois('suivi par élève', () => ranger('suivi', 'to')),
    parGroupe = () => D.uneFois('messages par discussion', () => ranger('msg', 'ref'));
  /* un message en une ligne, pour les listes */
  const dit = m => DJ.net(m.txt || m.x) || (m.k === 'video' ? 'Vidéo' : 'Photo');
  M.conversations = () => {
    const l = [];
    const eleves = new Set(D.liste('suivi').map(s => s.to));
    eleves.forEach(k => k && l.push({ cid: 'e:' + k, sorte: 'eleve', nom: M.nom(k) }));
    D.liste('chan').forEach(c => l.push({ cid: 'c:' + c.id, sorte: 'groupe', nom: c.name || 'Discussion' }));
    return l
      .map(c => {
        const f = M.fil(c.cid),
          der = f[f.length - 1],
          vu = Disc.luAt(c.cid);
        return Object.assign(c, {
          der,
          at: der ? der.at || 0 : 0,
          muet: c.sorte === 'groupe' && Disc.estMuet(c.cid.slice(2)),
          nonLu: !!der && der.by !== D.moi && der.at > vu,
          neufs: f.filter(x => x.by !== D.moi && x.at > vu).length
        });
      })
      .filter(c => c.der || c.sorte === 'groupe')
      .sort((a, b) => b.at - a.at);
  };
  /* les discussions épinglées sur cet appareil : en haut de la liste */
  const epingles = (() => {
    try {
      return new Set(JSON.parse(localStorage.getItem('dojo-epingles') || '[]'));
    } catch (e) {
      return new Set();
    }
  })();
  const epinglee = c => epingles.has((c.dans || D.club) + ' ' + c.cid);
  DJ.epingler = (cid, dans = D.club) => {
    const n = dans + ' ' + cid;
    if (!epingles.delete(n)) epingles.add(n);
    try {
      localStorage.setItem('dojo-epingles', JSON.stringify([...epingles]));
    } catch (e) {
      /* mémoire de l'appareil fermée : l'épingle tient jusqu'à la prochaine ouverture */
    }
    DJ.redessiner();
  };
  M.conversationsAffichees = () => D.reunir(M.conversations).sort((a, b) => epinglee(b) - epinglee(a) || b.at - a.at);
  DJ.nonLus = () => M.conversationsAffichees().filter(c => c.nonLu && !c.muet).length;
  const titreConv = cid => {
    const id = cid.slice(2);
    return cid[0] === 'e' ? M.nom(id) : (D.get('chan', id) || {}).name || 'Discussion';
  };
  const sousTitreConv = cid => {
    const id = cid.slice(2);
    if (cid[0] === 'e') return M.situation ? M.situation(id).txt : '';
    const g = M.groupe(id);
    return g ? DJ.pluriel(M.eleves(g).length, 'élève') : 'Discussion du club';
  };

  /* ---------- la liste ---------- */
  const lien = c => '#/conversation/' + encodeURIComponent(D.ref(c, c.cid));
  const compte = c =>
    c.nonLu
      ? `<span class="nombre" aria-label="${DJ.pluriel(c.neufs, 'message à lire', 'messages à lire')}">${Math.min(c.neufs, 99)}</span>`
      : '';
  /* quand : le moment du dernier message, ou celui du prochain cours */
  const coches = c => (c.der.by === D.moi && c.dans === D.club ? Disc.coches(Disc.statut(c.cid, c.der)) : '');
  const ligne = (c, choisi, quand) =>
    B.ligne({
      href: lien(c),
      classe: c.nonLu ? 'dj-non-lu' : '',
      choisie: c.cid === choisi && c.dans === D.club,
      gauche: c.sorte === 'eleve' ? DJ.avatar(c.nom) : B.vignette('groupe'),
      titre: c.nom,
      detail: c.der ? (c.der.by === D.moi ? 'Toi : ' : '') + dit(c.der).slice(0, 80) : 'Pas encore de message',
      sans: true,
      fin: `<span class="dj-fin"><span>${esc(quand == null ? (c.der ? DJ.moment(c.der.at) : '') : quand)}</span>${compte(c)}</span>`
    });
  const bloc = (titre, detail, l, choisi, quand) =>
    l.length ? B.bloc(titre, detail, l.map(c => ligne(c, choisi, quand && quand(c))).join('')) : '';
  /* la liste façon messagerie : la plus récente en haut, l'heure et le nombre à droite */
  const rang = (c, choisi) =>
    `<a class="ligne dj-conv${c.nonLu ? ' dj-non-lu' : ''}" href="${esc(lien(c))}"${c.dans === D.club ? ` data-conv="${esc(c.cid)}" data-at="${c.at || ''}"` : ''}${epinglee(c) ? ' data-epingle' : ''}${c.cid === choisi && c.dans === D.club ? ' aria-selected="true"' : ''}>${c.sorte === 'eleve' ? DJ.avatar(c.nom) : `<span class="avatar">${P('groupe')}</span>`}<span class="ligne__textes"><span class="dj-conv__haut"><span class="ligne__titre">${esc(c.nom)}</span><time>${esc(c.der ? DJ.moment(c.der.at) : '')}</time></span><span class="dj-conv__bas"><span class="ligne__detail">${c.der ? coches(c) + esc((c.der.by === D.moi ? 'Toi : ' : c.sorte === 'groupe' ? DJ.prenom(M.nom(c.der.by)) + ' : ' : '') + dit(c.der).slice(0, 90)) : 'Pas encore de message'}</span>${c.muet ? `<span class="dj-muet">${P('interdit')}<span class="lecteur">Notifications coupées</span></span>` : ''}${epinglee(c) ? `<span class="dj-epingle">${P('epingle')}<span class="lecteur">Épinglée</span></span>` : ''}${compte(c)}</span></span></a>`;
  const FILTRES = [
    ['tout', 'Tout', () => true],
    ['nonlus', 'Non lus', c => c.nonLu],
    ['groupes', 'Groupes', c => c.sorte === 'groupe'],
    ['eleves', 'Élèves', c => c.sorte === 'eleve']
  ];
  const filtres = l =>
    `<div data-un-seul class="filtres" role="group" aria-label="Quelles conversations">${FILTRES.map(([v, nom, garde]) => `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="messagesFiltre" data-id="${v}">${nom} <span class="filtre__nombre">${l.filter(garde).length}</span></button>`).join('')}</div>`;
  DJ.A.messagesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
  function parDate(l, choisi) {
    const f = l.filter(FILTRES.find(x => x[0] === S.filtre)[2]);
    return (
      filtres(l) +
      (f.length
        ? `<div class="liste rangs">${f.map(c => rang(c, choisi)).join('')}</div>`
        : DJ.etat('message', S.filtre === 'nonlus' ? 'Tout est lu' : 'Personne ici', ''))
    );
  }
  function groupesEnHaut(l, choisi) {
    const g = l.filter(c => c.sorte === 'groupe'),
      e = l.filter(c => c.sorte === 'eleve'),
      n = e.filter(c => c.nonLu).length;
    return (
      (g.length
        ? `<section class="tri-bloc"><div class="tri-bloc__tete"><h2 class="repertoire__titre">Groupes</h2><span>${g.length}</span></div><div class="dj-ronds">${g
            .map(
              c =>
                `<a href="${esc(lien(c))}"${c.nonLu ? ' data-neuf' : ''}${c.cid === choisi && c.dans === D.club ? ' aria-current="true"' : ''}><span class="dj-rond">${esc(B.sigle(c.nom))}${compte(c)}</span><span>${esc(c.nom)}</span></a>`
            )
            .join('')}</div></section>`
        : '') + bloc('Élèves', n ? `${n} à lire` : String(e.length), e, choisi)
    );
  }
  /* le prochain cours de chaque conversation, dans les trois semaines */
  const avecCours = () =>
    D.reunir(() => {
      const auj = DJ.auj(),
        l = M.seances(auj, DJ.plus(auj, 21)).filter(x => !x.annulee);
      return M.conversations().map(c => {
        const id = c.cid.slice(2);
        return Object.assign(c, {
          cours: l.find(x => (c.sorte === 'eleve' ? M.eleves(x.g).includes(id) : x.g.id === id))
        });
      });
    });
  function parCours(l, choisi) {
    const avec = l
        .filter(c => c.cours)
        .sort((a, b) => a.cours.d.localeCompare(b.cours.d) || DJ.minutes(a.cours.h) - DJ.minutes(b.cours.h)),
      sans = l.filter(c => !c.cours),
      jours = [...new Set(avec.map(c => c.cours.d))],
      premier = jours[0],
      dans = premier ? B.dans(premier) : 9,
      tot =
        premier &&
        (dans === 0 ? 'Tu les vois aujourd’hui' : dans === 1 ? 'Tu les vois demain' : `Tu les vois ${B.jour(premier)}`),
      suite = jours.slice(1, 3),
      nomSuite = suite.map((d, i) => (i ? B.jour(d) : DJ.maj(B.jour(d)))).join(' et '),
      loin = c =>
        (B.dans(c.cours.d) < 7
          ? B.jourCourt(c.cours.d)
          : `${DJ.date(c.cours.d).getDate()} ${DJ.moisCourt(DJ.date(c.cours.d).getMonth())}`) +
        ' ' +
        B.heure(c.cours.h);
    return (
      (premier
        ? bloc(
            tot,
            DJ.jourLong(premier).split(' ').slice(1).join(' '),
            avec.filter(c => c.cours.d === premier),
            choisi,
            c => B.heure(c.cours.h)
          )
        : '') +
      bloc(
        nomSuite,
        '',
        avec.filter(c => suite.includes(c.cours.d)),
        choisi,
        loin
      ) +
      bloc(
        'Ensuite',
        '',
        avec.filter(c => jours.indexOf(c.cours.d) > 2),
        choisi,
        loin
      ) +
      bloc('Pas de cours prévu', '', sans, choisi)
    );
  }
  function liste(choisi) {
    const q = DJ.plat(S.q.trim()),
      v = DJ.affichage('messages'),
      tous = v === 'c' ? avecCours().sort((a, b) => b.at - a.at) : M.conversationsAffichees(),
      // celle qui est ouverte est lue : la liste et le titre disent le même nombre
      l = tous
        .map(c => (c.cid === choisi && c.dans === D.club ? Object.assign(c, { nonLu: false }) : c))
        .filter(c => !q || DJ.plat(c.nom).includes(q));
    return `<div class="pile dj-messages__liste">
      <div class="dj-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Élève ou groupe" value="${esc(S.q)}" data-saisie="messagesQ" aria-label="Rechercher une conversation"></label>${DJ.boutonAffichage('messages', true)}</div>
      ${
        l.length
          ? B.page((v === 'b' ? groupesEnHaut : v === 'c' ? parCours : parDate)(l, choisi))
          : DJ.etat(
              'message',
              tous.length ? 'Aucune conversation trouvée' : 'Pas encore de message',
              tous.length ? 'Essaie un autre nom.' : 'Écris à un élève ou à un groupe : il te répond dans /Buvette.',
              tous.length
                ? ''
                : `<button class="bouton bouton--principal" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Nouveau message</span></button>`
            )
      }
    </div>`;
  }

  /* ---------- une conversation ---------- */
  Disc.brancher({
    A: DJ.A,
    D,
    prive: 'e',
    redessiner: () => DJ.redessiner(),
    dessiner: () => DJ.dessiner(),
    panneau: DJ.panneau,
    fermer: DJ.fermerPanneau,
    confirmer: DJ.confirmer,
    dire: (titre, detail, etat = 'reussi') => window.Socle.message({ etat, titre, detail }),
    etat: DJ.etat,
    nouvelId: DJ.nouvelId,
    plat: DJ.plat,
    depuis: DJ.depuis,
    quand: DJ.quand,
    iso: DJ.iso,
    nom: M.nom,
    visage: (k, taille) => window.Reglages.visage(M.nom(k), sure((D.get('member', k) || {}).photo), taille),
    fiche: k => (M.mesEleves().some(e => e.k === k) ? '#/eleve/' + encodeURIComponent(k) : ''),
    estMien: k => k === D.moi,
    equipe: () => D.role === 'coach' || D.role === 'bureau',
    membres: cid => {
      const g = M.groupe(cid.slice(2));
      return g
        ? [...new Set([g.coach, ...M.eleves(g)].filter(Boolean))].map(k => ({
            k,
            detail: k === g.coach ? 'Enseignant' : ''
          }))
        : [];
    },
    fil: M.fil,
    image: sure,
    video: u => DJ.lienSur(u),
    carte: txt => DJ.carteCours(txt),
    titres: { bilan: 'Bilan de séance', contenu: 'Contenu envoyé' },
    partage: true,
    aRecevoir: () => M.conversations().map(c => c.cid),
    luAilleurs: cid => +luAvant[cid] || 0
  });
  DJ.apresDessin.push(Disc.apresDessin);
  /* une photo du club ou choisie sur l'appareil, et rien d'autre */
  function sure(u) {
    return /^(https?:\/\/|\/medias\/|data:image\/)/.test(String(u || '')) ? String(u) : '';
  }

  /* ---------- partager un cours collectif ou un stage : dans la discussion, sa carte ---------- */
  const LIEN = /\S*#\/(?:post|publication|evenement)\/([\w%-]+)\S*/;
  const nomCours = p => DJ.net(p.nv.theme) || (p.nv.mode === 'partie' ? 'Partie dirigée' : 'Cours collectif');
  const prochain = p => (p.nv.dates || []).filter(d => d >= DJ.auj()).sort()[0] || '';
  DJ.carteCours = txt => {
    const x = String(txt || '').match(LIEN),
      p = x && D.get('post', decodeURIComponent(x[1]));
    if (!p || !p.nv) return null;
    const d = prochain(p);
    return {
      reste: txt.replace(LIEN, '').trim(),
      html: `<span class="di-carte"><a href="#/collectif/${encodeURIComponent(p.id)}">${P('cours')}<span><b>${esc(nomCours(p))}</b><span>${esc(d ? DJ.jourLong(d) : 'Terminé')}</span></span></a></span>`
    };
  };
  DJ.A.partagerDans = d => {
    const l = M.collectifs();
    DJ.panneau(
      'Partager',
      l.length
        ? `<section class="di-bloc"><h3>Un cours ouvert</h3><div class="liste">${l.map(p => Disc.ligne('cours', nomCours(p), `data-a="partagerCours" data-id="${esc(d.id)}" data-cours="${esc(p.id)}" data-fermer`, DJ.jourLong(prochain(p)))).join('')}</div></section>`
        : DJ.etat('cours', 'Aucun cours ouvert', 'Ouvre un cours collectif ou un stage : tu pourras le partager ici.')
    );
  };
  DJ.A.partagerCours = d =>
    Disc.envoyer(d.id, {
      txt: `${location.origin.replace('//dojo.', '//buvette.')}/#/post/${encodeURIComponent(d.cours)}`
    });

  /* ---------- la conversation ---------- */
  DJ.discussion = cid => {
    const v = DJ.affichage('conversation');
    return Disc.dessin(cid, {
      haut: v === 'b' ? prochainCours(cid) : '',
      style: v === 'c' ? 'accent' : '',
      vide:
        cid[0] === 'c' ? 'Le premier message lance la discussion du groupe.' : 'Écris-lui : il te répond dans /Buvette.'
    });
  };
  const prochainCours = cid => {
    const id = cid.slice(2),
      x = M.seances(DJ.auj(), DJ.plus(DJ.auj(), 21)).find(
        s => !s.annulee && (cid[0] === 'e' ? M.eleves(s.g).includes(id) : s.g.id === id)
      );
    return x
      ? `<a class="dj-epingle" href="#/seance/${encodeURIComponent(x.id)}">${P('agenda')}<span><b>${esc(DJ.quand(x.d))}, ${esc(B.heure(x.h))}</b><span>${esc([x.g.name, x.lieu].filter(Boolean).join(' · '))}</span></span>${P('droite')}</a>`
      : '';
  };
  /* tout ce qui sert à une discussion ouverte : l'affichage et les infos */
  const outilsConv = cid =>
    DJ.boutonAffichage('conversation', true) +
    `<button class="bouton-picto" type="button" data-a="infosConv" data-id="${esc(cid)}" aria-label="Infos de la discussion">${P('info')}</button>`;
  DJ.A.infosConv = d => {
    const id = d.id.slice(2),
      vers = (href, picto, titre) =>
        `<a class="ligne" href="${href}" data-fermer><span class="di-case">${P(picto)}</span><span class="ligne__textes"><span class="ligne__titre">${titre}</span></span></a>`;
    Disc.infos(d.id, {
      nom: titreConv(d.id),
      desc: sousTitreConv(d.id),
      plus:
        d.id[0] === 'e'
          ? vers('#/eleve/' + encodeURIComponent(id), 'joueur', 'La fiche de l’élève')
          : M.groupe(id)
            ? vers('#/groupe/' + encodeURIComponent(id), 'groupe', 'Le groupe')
            : ''
    });
  };
  function conversation(cid, enPage) {
    const tete = enPage
      ? ''
      : `<div class="dj-fiche__tete">${DJ.avatar(titreConv(cid))}<div class="entete__titres"><h2 class="entete__titre">${esc(titreConv(cid))}</h2><span class="entete__sous">${esc(sousTitreConv(cid))}</span></div>${outilsConv(cid)}</div>`;
    return enPage ? DJ.discussion(cid) : `<div class="dj-conversation">${tete}${DJ.discussion(cid)}</div>`;
  }

  const grand = () => matchMedia('(min-width: 1100px)').matches;
  DJ.ECRANS.messages = {
    choisir: cid => (S.choisi = cid),
    titre: () => {
      const n = DJ.nonLus();
      return ['Messages', n ? `${n} à lire` : 'Tout est lu'];
    },
    outilsTel: true,
    outils: () =>
      DJ.large()
        ? `<button class="bouton bouton--principal" type="button" data-a="nouveauMessage">${P('plus')}<span class="bouton__nom">Message</span></button>`
        : `<button class="bouton-picto" type="button" data-a="nouveauMessage" aria-label="Nouveau message">${P('plus')}</button>`,
    corps: () => {
      if (!grand()) return liste('');
      const l = M.conversations(),
        cid = S.choisi && l.some(c => c.cid === S.choisi) ? S.choisi : (l[0] || {}).cid;
      return `<div class="colonnes dj-deux">${liste(cid)}${cid ? conversation(cid) : ''}</div>`;
    }
  };
  DJ.ECRANS.conversation = {
    parent: 'messages',
    menu: 'messages',
    titre: cid => [titreConv(cid), sousTitreConv(cid)],
    outils: outilsConv,
    outilsTel: true,
    corps: cid => conversation(cid, true)
  };

  /* ---------- gestes ---------- */
  DJ.envoyerMessage = (cid, txt, plus) => Disc.envoyer(cid, { txt, ...plus });
  /* les autocollants Kō : ceux de /Buvette, avec les mêmes récents et les mêmes catégories (préférences du compte) */
  window.Autocollants.brancher({
    A: DJ.A,
    P,
    plat: DJ.plat,
    pluriel: DJ.pluriel,
    panneau: DJ.panneau,
    id: 'dj-panneau',
    prefs: () => D.get('prefs', D.moi) || {},
    garderPref: change => D.modifier('prefs', D.moi, change),
    envoyer: (cid, ko, dit) => DJ.envoyerMessage(cid, dit, { ko })
  });
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'messagesQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const c = document.querySelector('[data-saisie="messagesQ"]');
    if (c) {
      c.focus();
      c.setSelectionRange(pos, pos);
    }
  });
  DJ.ouvrirConversation = cid => {
    S.choisi = cid;
    DJ.aller(grand() ? 'messages' : 'conversation', grand() ? '' : cid);
  };
  DJ.A.nouveauMessage = () => {
    const eleves = M.mesEleves(),
      groupes = M.mesGroupes().filter(g => !M.termine(g) && D.get('chan', g.id)),
      recents = M.conversations()
        .filter(c => c.sorte === 'eleve' && c.der)
        .slice(0, 3);
    const ligne = (cid, nom, fin) =>
      `<button class="ligne" type="button" data-fermer data-a="ouvrirConv" data-id="${esc(cid)}" data-nom="${esc(DJ.plat(nom))}">${DJ.avatar(nom)}<span class="ligne__textes"><span class="ligne__titre">${esc(nom)}</span></span>${fin ? `<span class="ligne__fin">${esc(fin)}</span>` : ''}</button>`;
    const bloc = (titre, l, doublon) =>
      l.length
        ? `<section class="dj-destinataires"${doublon ? ' data-doublon' : ''}><h3 class="dj-sous-titre">${titre}</h3><div class="liste">${l.join('')}</div></section>`
        : '';
    DJ.panneau(
      'Nouveau message',
      DJ.ouCreer('nouveauMessage') +
        (eleves.length || groupes.length
          ? `<label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher un nom" data-destinataire aria-label="Rechercher un nom"></label>`
          : '') +
        bloc(
          'Groupes',
          groupes.map(g => ligne('c:' + g.id, g.name, DJ.pluriel(M.eleves(g).length, 'élève')))
        ) +
        bloc(
          'Écrits récemment',
          recents.map(c => ligne(c.cid, c.nom, DJ.moment(c.der.at))),
          true
        ) +
        bloc(
          'Tous les élèves',
          eleves.map(e => ligne('e:' + e.k, e.n))
        ) +
        `<p class="t-corps t-second" data-personne hidden>Personne à ce nom.</p>` +
        (eleves.length
          ? ''
          : DJ.etat('joueur', 'Pas encore d’élève', 'Ajoute des élèves à tes cours pour leur écrire.')),
      '',
      { sous: 'À un groupe ou à un élève' }
    );
  };
  document.addEventListener('input', ev => {
    if (!ev.target.matches('[data-destinataire]')) return;
    const q = DJ.plat(ev.target.value.trim()),
      p = ev.target.closest('dialog');
    let n = 0;
    p.querySelectorAll('.dj-destinataires').forEach(b => {
      let ici = 0;
      b.querySelectorAll('.ligne').forEach(l => {
        // en cherchant, un élève déjà écrit n'apparaît qu'une fois
        l.hidden = !!q && ('doublon' in b.dataset || !l.dataset.nom.includes(q));
        if (!l.hidden) ici++;
      });
      b.hidden = !ici;
      n += ici;
    });
    p.querySelector('[data-personne]').hidden = !!n;
  });
  DJ.A.ouvrirConv = d => DJ.ouvrirConversation(d.id);
  /* « Écrire » sur une séance : la discussion du groupe, sinon l'élève d'un cours individuel */
  DJ.A.ecrire = d => {
    const x = M.trouver(d.id);
    if (!x) return DJ.aller('messages');
    if (D.get('chan', x.g.id)) return DJ.ouvrirConversation('c:' + x.g.id);
    const l = M.eleves(x.g);
    if (l.length === 1) return DJ.ouvrirConversation('e:' + l[0]);
    DJ.aller('messages');
  };
  DJ.A.eleveEcrire = d => DJ.ouvrirConversation('e:' + d.id);
})();
