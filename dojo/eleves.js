/* Nouvelle /Dojo — dojo/eleves.js : les Élèves (maquette Figma 19:943) et ce que dit la fiche d'un élève.
   Sur ordinateur, la liste à gauche et la fiche à droite ; au téléphone et sur iPad debout, la fiche s'ouvre en sous-page.
   La fiche elle-même (ses trois affichages, ses parties) est dans fiches.js.
   Les packs et ce qu'il reste à payer viennent de REGLES.resumeAchats : le même calcul que le serveur et /Buvette. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    R = window.REGLES,
    esc = DJ.esc;
  const S = (DJ.S.eleves = { q: '', filtre: 'tous' });

  /* ---------- données d'un élève ---------- */
  /* mes élèves : ceux de mes cours, et les fiches d'élèves du club */
  M.mesEleves = () => {
    const cles = new Set(D.liste('eleve').map(e => e.id));
    M.mesGroupes().forEach(g => M.eleves(g).forEach(k => cles.add(k)));
    return [...cles]
      .map(k => ({ k, n: M.nom(k), fiche: D.get('eleve', k) || {} }))
      .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
  };
  /* la liste affichée : celle du club ouvert, ou de tous mes clubs réunis (situation calculée dans son club) */
  M.elevesAffiches = () =>
    DJ.classer(
      'eleves',
      D.reunir(() =>
        DJ.mesurer(
          'eleves',
          M.mesEleves().map(e => Object.assign(e, { sit: M.situation(e.k) }))
        )
      )
    );
  M.groupesDe = k => M.groupes().filter(g => !M.termine(g) && M.eleves(g).includes(k));
  /* « Padel loisirs, Adultes compétition » ; les séances posées une à une ne se nomment pas une par une */
  M.sesCours = (k, sans = '') => {
    const l = M.groupesDe(k),
      fixes = l.filter(g => !g.once).map(g => g.name);
    return fixes.join(', ') || (l.length ? 'Cours particuliers' : sans);
  };
  M.achats = k => {
    const r = D.uneFois('achats ' + k, () => resumer(k));
    return Object.assign({}, r, { achats: r.achats.slice() });
  };
  const resumer = k => {
    const f = D.get('eleve', k) || {};
    return R.resumeAchats(k, f.achats || [], D.liste('seance'), M.groupes(), D.offres, DJ.auj());
  };
  /* « 3 séances restantes », « À encaisser », « Abonné », « À jour » */
  M.situation = k => {
    const r = M.achats(k).achats;
    const du = r.reduce((n, a) => n + Math.max(0, a.aPayer || 0), 0);
    if (du) return { txt: 'À encaisser', filtre: 'encaisser', du, faire: `${DJ.euros(du)} à encaisser` };
    const abo = r.find(a => a.t === 'abo');
    if (abo) return { txt: 'Abonné', filtre: 'abonnes' };
    const pack = r.find(a => a.t === 'pack');
    if (pack) {
      const reste = Math.max(0, pack.n - pack.used);
      return {
        txt: reste ? `${DJ.pluriel(reste, 'séance restante', 'séances restantes')}` : 'Pack terminé',
        filtre: 'tous',
        faire: reste ? '' : 'Pack terminé'
      };
    }
    return { txt: 'À jour', filtre: 'tous' };
  };

  /* ---------- la liste ---------- */
  function liste(choisi) {
    const q = DJ.plat(S.q.trim());
    const tous = M.elevesAffiches();
    const l = tous.filter(e => (!q || DJ.plat(e.n).includes(q)) && (S.filtre === 'tous' || e.sit.filtre === S.filtre));
    const combien = v => (v === 'tous' ? tous.length : tous.filter(e => e.sit.filtre === v).length);
    // tous mes clubs réunis : le club ne s'écrit que s'il n'est pas celui de presque tout le monde
    const parClub = {};
    tous.forEach(e => (parClub[e.dans] = (parClub[e.dans] || 0) + 1));
    const habituel = Object.keys(parClub).sort((a, b) => parClub[b] - parClub[a])[0];
    // la ligne ne dit que ce qui est utile : un autre club, et ce qu'il y a à faire
    const ailleurs = e => (D.tous && e.dans !== habituel ? D.nomDe(e.dans) : '');
    const detail = e => {
      const t = ailleurs(e);
      return (
        (t ? `<span class="ligne__detail">${esc(t)}</span>` : '') +
        (e.sit.faire ? `<span class="ligne__detail repertoire__alerte">${esc(e.sit.faire)}</span>` : '')
      );
    };
    const filtres = [
      ['tous', 'Tous'],
      ['abonnes', 'Abonnés'],
      ['encaisser', 'À encaisser']
    ];
    return `<div class="pile dj-eleves__liste">
      <div class="dj-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Rechercher un élève" value="${esc(S.q)}" data-saisie="elevesQ" aria-label="Rechercher un élève"></label>${DJ.boutonTri('eleves')}</div>
      <div class="filtres" data-un-seul role="group" aria-label="Filtrer">${filtres
        .map(
          ([v, n]) =>
            `<button class="filtre" type="button" aria-pressed="${S.filtre === v}" data-a="elevesFiltre" data-id="${v}">${n} <span class="filtre__nombre">${combien(v)}</span></button>`
        )
        .join('')}</div>
      ${DJ.carteDoublons()}
      ${
        l.length
          ? DJ.triPar('eleves') !== 'nom'
            ? DJ.presenter('eleves', l, {
                lien: e => '#/eleve/' + encodeURIComponent(D.ref(e, e.k)),
                choisi: e => e.k === choisi && e.dans === D.club,
                ailleurs
              })
            : window.Repertoire.html(
                l.map(e => ({
                  nom: e.n,
                  html: `<a class="ligne" href="#/eleve/${encodeURIComponent(D.ref(e, e.k))}"${e.k === choisi && e.dans === D.club ? ' aria-selected="true"' : ''}>${DJ.avatar(e.n)}<span class="ligne__textes"><span class="ligne__titre">${esc(e.n)}</span>${detail(e)}</span>${+e.fiche.lvl ? `<span class="repertoire__fin" title="Niveau ${esc(String(e.fiche.lvl))}"><span class="lecteur">Niveau </span>${esc(String(e.fiche.lvl))}</span>` : ''}</a>`
                }))
              )
          : DJ.etat(
              'joueur',
              tous.length ? 'Aucun élève trouvé' : 'Pas encore d’élève',
              tous.length
                ? 'Essaie un autre nom ou un autre filtre.'
                : 'Ajoute tes élèves à un cours : ils apparaîtront ici.'
            )
      }
    </div>`;
  }

  /* ---------- la fiche ---------- */
  /* toutes les séances passées d'un élève, la plus récente d'abord. L'appel fait foi : il y a aussi celles d'un groupe
     qu'il a quitté, où il est venu une seule fois, ou dont le groupe n'existe plus (nom et heure gardés sur la séance).
     S'y ajoutent les séances des 60 derniers jours où l'appel n'est pas fait. */
  M.historique = k => {
    const auj = DJ.auj(),
      vues = new Map();
    const ajouter = (gid, d) => {
      const id = gid + '.' + d;
      if (d >= auj || vues.has(id)) return;
      const x = M.trouver(id),
        s = x ? x.s : D.liste('seance').find(v => v.g === gid && v.d === d);
      if (x && x.annulee) return;
      vues.set(
        id,
        x || { id, d, s, g: { id: gid, name: (s && s.gnom) || 'Séance' }, h: (s && s.gh) || '', seule: true }
      );
    };
    D.liste('seance').forEach(s => s.pres && s.pres[k] && s.g && s.d && ajouter(s.g, s.d));
    M.groupes().forEach(g => Object.keys(g.att || {}).forEach(d => (g.att[d] || {})[k] != null && ajouter(g.id, d)));
    M.seances(DJ.plus(auj, -60), DJ.plus(auj, -1), 'tous').forEach(
      x => M.eleves(x.g).includes(k) && ajouter(x.g.id, x.d)
    );
    return [...vues.values()].sort((a, b) => b.d.localeCompare(a.d) || DJ.minutes(b.h) - DJ.minutes(a.h));
  };

  /* ---------- la partie « Fiche » : coordonnées, objectifs, note privée ---------- */
  const infos = k => {
    const f = D.get('eleve', k) || {};
    return [
      ['groupe', 'Cours', M.sesCours(k, 'Aucun')],
      ['balle', 'Sport', f.sport],
      ['etoile', 'Niveau', f.lvl ? String(f.lvl) : ''],
      ['joueur', 'Main', f.hand === 'G' ? 'Gauche' : f.hand === 'D' ? 'Droite' : ''],
      ['etoile', 'Son avis', DJ.avisDe(k)],
      ['envoyer', 'E-mail', f.mail],
      ['message', 'Téléphone', f.tel],
      ['agenda', 'Fiche créée le', DJ.dateCreation(k)],
      ...(f.parents || []).map(p => ['maison', 'Parent', [p.n, p.tel].filter(Boolean).join(', ')])
    ].filter(x => x[2]);
  };
  const lignesInfos = l =>
    DJ.B.lignes(
      l
        .map(
          ([picto, nom, val]) =>
            `<div class="ligne dj-info-fiche">${P(picto)}<span class="ligne__titre">${esc(nom)}</span><span class="ligne__detail">${esc(val)}</span></div>`
        )
        .join('')
    );
  /* ce qui est écrit et pas encore enregistré survit à une mise à jour de l'écran */
  let brouillon = null;
  DJ.ongletFiche = k => {
    const f = D.get('eleve', k) || {},
      b = brouillon && brouillon.k === k ? brouillon : {},
      champ = (c, nom, lignes, aide) =>
        `<label class="champ champ--long"><span class="champ__boite"><span class="champ__contenu"><textarea class="champ__saisie" rows="${lignes}" placeholder=" " data-fiche="${c}" data-k="${esc(k)}">${esc(c in b ? b[c] : f[c] || '')}</textarea><span class="champ__nom">${nom}</span></span></span>${aide ? `<span class="champ__aide">${aide}</span>` : ''}</label>`;
    return `${lignesInfos(infos(k))}${champ('goals', 'Objectifs', 2)}${champ('note', 'Note privée', 3, 'Visible par toi seulement.')}
      <button class="bouton bouton--discret bouton--plein" type="button" data-a="enregistrerFiche" data-id="${esc(k)}"${'goals' in b || 'note' in b ? '' : ' hidden'}>${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      <div class="dj-pied"><button class="bouton bouton--discret" type="button" data-a="modifierEleve" data-id="${esc(k)}">${P('crayon')}<span class="bouton__nom">Modifier</span></button>${connu(k) ? `<button class="bouton bouton--discret" type="button" data-a="choisirDoublon" data-id="${esc(k)}">${P('groupe')}<span class="bouton__nom">Fusionner</span></button>` : ''}</div>`;
  };
  DJ.resumeFiche = k => {
    const note = (D.get('eleve', k) || {}).note;
    return `${DJ.B.partie('Fiche', { nom: 'Modifier', attrs: `data-a="modifierEleve" data-id="${esc(k)}"` })}${lignesInfos(infos(k).filter(x => ['Main', 'Téléphone', 'Parent'].includes(x[1])))}<button class="dj-note t-petit t-second" type="button" data-a="ficheEntiere" data-id="fiche">${note ? `Note : ${esc(note)}` : 'Coordonnées, objectifs et note privée'}</button>`;
  };

  DJ.ECRANS.eleves = {
    choisir: k => (S.choisi = k),
    titre: () => ['Élèves', DJ.pluriel(D.reunir(M.mesEleves).length, 'élève')],
    sorte: () => (grand() ? DJ.fiches.sorte('eleve', S.choisi) : ''),
    corps: () => {
      if (!grand()) return liste('');
      const l = M.mesEleves(),
        { cle, partie } = DJ.fiches.lire('eleve', S.choisi),
        ici = cle && l.some(e => e.k === cle),
        k = ici ? cle : (l[0] || {}).k;
      return `<div class="colonnes dj-deux">${liste(k)}${k ? DJ.fiches.html('eleve', k, ici ? partie : undefined) : ''}</div>`;
    }
  };
  const grand = () => matchMedia('(min-width: 1100px)').matches;
  const connu = k => !!(D.get('eleve', k) || D.get('member', k));
  DJ.ECRANS.eleve = {
    parent: 'eleves',
    menu: 'eleves',
    retourNomme: 'Élèves',
    sorte: id => DJ.fiches.sorte('eleve', id),
    titre: id => {
      const { cle } = DJ.fiches.lire('eleve', id);
      return connu(cle) ? [M.nom(cle), M.sesCours(cle, 'Sans cours')] : ['Élève', ''];
    },
    corps: id => {
      const { cle, partie } = DJ.fiches.lire('eleve', id);
      return connu(cle)
        ? DJ.fiches.html('eleve', cle, partie)
        : DJ.etat('joueur', 'Élève introuvable', 'Sa fiche a peut-être été supprimée ou réunie avec une autre.');
    }
  };

  /* ---------- gestes ---------- */
  document.addEventListener('input', ev => {
    if (ev.target.dataset.saisie !== 'elevesQ') return;
    S.q = ev.target.value;
    const pos = ev.target.selectionStart;
    DJ.dessiner();
    const champ = document.querySelector('[data-saisie="elevesQ"]');
    if (champ) {
      champ.focus();
      champ.setSelectionRange(pos, pos);
    }
  });
  DJ.A.elevesFiltre = d => {
    S.filtre = d.id;
    DJ.redessiner();
  };
  /* le nom d'un adhérent vient de son compte /Buvette : il ne se change pas ici */
  DJ.A.modifierEleve = d => {
    const f = D.get('eleve', d.id) || {},
      p = (f.parents || [])[0] || {};
    DJ.panneau(
      M.nom(d.id),
      `<form class="dj-feuille" data-form="ficheEleve" data-id="${esc(d.id)}">
        ${M.estMembre(d.id) ? '' : DJ.champ('n', 'Prénom et nom', M.nom(d.id), { requis: true, max: 60 })}
        <div class="dj-champs-2">${DJ.choix(
          'sport',
          'Sport',
          [
            ['Padel', 'Padel'],
            ['Tennis', 'Tennis']
          ],
          f.sport || 'Padel'
        )}${DJ.choix(
          'hand',
          'Main',
          [
            ['', 'Non précisée'],
            ['D', 'Droite'],
            ['G', 'Gauche']
          ],
          f.hand || ''
        )}</div>
        ${DJ.champ('mail', 'E-mail', f.mail || '', { type: 'email', max: 120 })}
        ${DJ.champ('tel', 'Téléphone', f.tel || '', { type: 'tel', max: 20 })}
        <div class="dj-champs-2">${DJ.champ('pn', 'Parent', p.n || '', { max: 60 })}${DJ.champ('pt', 'Téléphone du parent', p.tel || '', { type: 'tel', max: 20 })}</div>
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('cocher')}<span class="bouton__nom">Enregistrer</span></button>
      </form>`
    );
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ficheEleve"]');
    if (!f) return;
    ev.preventDefault();
    const v = DJ.lire(f),
      k = f.dataset.id;
    if ('n' in v && !v.n) return window.Socle.message({ etat: 'erreur', titre: 'Écris le nom de l’élève' });
    D.modifier('eleve', k, e => {
      e.n = v.n || M.nom(k);
      ['sport', 'hand', 'mail', 'tel'].forEach(c => {
        if (v[c]) e[c] = v[c];
        else delete e[c];
      });
      const autres = (e.parents || []).slice(1);
      e.parents = v.pn || v.pt ? [Object.assign({}, (e.parents || [])[0], { n: v.pn, tel: v.pt }), ...autres] : autres;
    });
    DJ.fermerPanneau();
    window.Socle.message({ etat: 'reussi', titre: 'Fiche enregistrée' });
  });
  /* « Enregistrer » n'apparaît que si un texte a changé */
  document.addEventListener('input', ev => {
    const c = ev.target.closest('[data-fiche]');
    if (!c) return;
    const k = c.dataset.k;
    if (!brouillon || brouillon.k !== k) brouillon = { k };
    brouillon[c.dataset.fiche] = c.value;
    c.closest('.dj-partie').querySelector('[data-a="enregistrerFiche"]').hidden = false;
  });
  DJ.A.enregistrerFiche = (d, btn) => {
    const b = brouillon && brouillon.k === d.id ? brouillon : {};
    window.Socle.occupe(btn, async () => {
      D.modifier('eleve', d.id, f => {
        ['goals', 'note'].forEach(c => {
          if (!(c in b)) return;
          if (b[c].trim()) f[c] = b[c].trim();
          else delete f[c];
        });
        if (!f.n) f.n = M.nom(d.id);
      });
      brouillon = null;
    });
  };
})();
