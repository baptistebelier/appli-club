/* Nouvelle /Buvette — buvette/messages.js : les discussions (club, cours, équipes) et mes échanges avec mes enseignants.
   cid = c:<discussion> ou s:<élève>. Les messages se lisent dans « msg » (ref c:…) et dans « suivi » (to = l'élève). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    esc = BV.esc,
    Disc = window.Discussion;
  let choisi = '';
  BV.nonLus = () =>
    M.conversations()
      .filter(c => !c.muet)
      .reduce((s, c) => s + c.neufs, 0);

  const SORTES = { club: 'club', cours: 'cours', equipe: 'groupe' };
  const visageConv = (BV.visageConv = c =>
    c.prive ? BV.visage(c.qui) : `<span class="avatar">${P(SORTES[c.sorte])}</span>`);
  const FILTRES = [
    ['tout', 'Tout'],
    ['nonlus', 'Non lus'],
    ['cours', 'Cours'],
    ['equipe', 'Équipes'],
    ['club', 'Club']
  ];
  const liste = () => {
    const f = BV.F.messages || 'tout',
      q = BV.plat(BV.F.chercherMsg),
      l = M.conversations().filter(
        c =>
          (f === 'tout' || (f === 'nonlus' ? c.neufs || c.cid === choisi : c.sorte === f)) &&
          (!q || BV.plat(c.nom + ' ' + c.txt).includes(q))
      ),
      n = M.conversations().filter(c => c.neufs).length;
    return `<div class="bv-aff__col bv-discussions">${BV.recherche('chercherMsg', 'Personne ou groupe')}${BV.filtres(
      'messages',
      FILTRES.map(([v, nom]) => [v, v === 'nonlus' && n ? `${nom} ${n}` : nom]),
      f
    )}${
      l.length
        ? BV.vue('messages', l, choisi)
        : BV.etat(
            q ? 'recherche' : 'message',
            q ? 'Rien trouvé' : f === 'nonlus' ? 'Tout est lu' : 'Pas encore de discussion',
            q
              ? 'Essaie un autre mot.'
              : f === 'nonlus'
                ? ''
                : 'Les discussions du club, de tes cours et de ton équipe s’afficheront ici.'
          )
    }</div>`;
  };

  /* ---------- une discussion : celle du socle (socle/discussion.js), branchée sur les données du club ---------- */
  const enseigneA = k => M.suivi(k).some(s => !M.estMien(s.by));
  Disc.brancher({
    A: BV.A,
    D,
    prive: 's',
    redessiner: () => BV.redessiner(),
    dessiner: () => BV.dessiner(),
    panneau: BV.panneau,
    fermer: BV.fermerPanneau,
    confirmer: BV.confirmer,
    dire: BV.dire,
    etat: BV.etat,
    nouvelId: BV.nouvelId,
    plat: BV.plat,
    depuis: BV.depuis,
    quand: BV.quand,
    iso: BV.iso,
    nom: M.nom,
    visage: BV.visage,
    fiche: k => (D.get('member', k) ? '#/adherent/' + encodeURIComponent(k) : ''),
    estMien: M.estMien,
    equipe: M.equipe,
    membres: cid => {
      const g = M.groupe(cid.slice(2));
      return g
        ? [...new Set([g.coach, g.cap, ...M.membres(g)].filter(k => k && D.get('member', k)))].map(k => ({
            k,
            detail: k === g.coach ? 'Enseignant' : k === g.cap ? 'Capitaine' : M.niveau(k)
          }))
        : [];
    },
    fil: cid => (cid[0] === 's' ? M.suivi(cid.slice(2)) : M.fil(cid)),
    image: BV.image,
    video: u => BV.video(u),
    carte: txt => BV.cartePartagee(txt),
    titres: { bilan: 'Bilan de séance', contenu: 'De ton enseignant' },
    partage: true,
    ferme: cid => {
      if (cid[0] === 's') return enseigneA(cid.slice(2)) ? '' : 'Ton enseignant doit t’écrire en premier.';
      const chan = D.get('chan', cid.slice(2));
      return chan && chan.ro && !M.equipe() && !M.auNomDuClub() ? 'Seule l’équipe du club écrit ici.' : '';
    },
    aRecevoir: () =>
      D.liste('chan')
        .filter(M.canalOuvert)
        .map(c => 'c:' + c.id)
        .concat(M.mes().map(k => 's:' + k)),
    luAilleurs: cid => BV.luAilleurs(cid),
    lu: (cid, at) => BV.quandLu(cid, at),
    signaler: id =>
      BV.feuille('Signaler au bureau', {
        nom: 'signaler',
        id: 'msg|' + id,
        bouton: 'Envoyer',
        corps: `<p class="t-corps t-second">Le bureau du club regarde ce message. Personne d’autre ne sait que tu l’as signalé.</p>${BV.champ('motif', 'Ce qui ne va pas', '', { long: true, max: 400 })}`
      }),
    commenter: cid => BV.A.commenter({ id: cid.slice(2) })
  });
  BV.apresDessin.push(Disc.apresDessin);
  const conversation = cid => {
    const id = cid.slice(2),
      chan = cid[0] === 's' ? null : D.get('chan', id);
    if (cid[0] === 's' ? !M.estMien(id) : !chan || !M.canalOuvert(chan))
      return BV.etat(
        'message',
        'Discussion introuvable',
        'Tu n’y as peut-être plus accès.',
        `<a class="bouton bouton--surface" href="#/messages">Mes messages</a>`
      );
    const v = BV.affichage('conversation');
    return Disc.dessin(cid, {
      haut: v === 'b' ? BV.carteRendezVous(BV.rendezVous({ cid, qui: infoDe(cid).qui })) : '',
      style: v === 'c' ? 'accent' : ''
    });
  };
  const infoDe = cid => M.conversations().find(c => c.cid === cid) || {};
  const outilsConv = cid =>
    BV.boutonAffichage('conversation', true) +
    `<button class="bouton-picto" type="button" data-a="infosConv" data-id="${esc(cid)}" aria-label="Infos de la discussion">${P('info')}</button>`;
  BV.ECRANS.messages = {
    titre: () => ['Messages', BV.nonLus() ? `${BV.nonLus()} à lire` : M.nomClub()],
    outils: () => BV.boutonAffichage('messages') + BV.bouton('Nouveau message', 'nouvelleConv', { picto: 'plus' }),
    outilsTel: true,
    choisir: id => (choisi = id),
    corps: () => {
      if (!BV.grand()) return liste();
      const l = M.conversations();
      if (!l.some(c => c.cid === choisi)) choisi = (l[0] || {}).cid || '';
      const c = infoDe(choisi);
      return `<div class="colonnes bv-deux bv-deux--liste"><div class="bv-colonne">${liste()}</div>${choisi ? `<section class="bv-conversation carte"><header class="bv-conversation__tete">${visageConv(c)}<span class="ligne__textes"><span class="ligne__titre">${esc(c.nom)}</span><span class="ligne__detail">${esc(c.sous || '')}</span></span>${outilsConv(choisi)}</header>${conversation(choisi)}</section>` : BV.etat('message', 'Choisis une discussion', '')}</div>`;
    }
  };
  BV.ECRANS.conversation = {
    parent: 'messages',
    menu: 'messages',
    titre: cid => {
      const c = infoDe(cid),
        g = cid[0] === 'c' && M.groupe(cid.slice(2));
      return [c.nom || 'Discussion', c.sous || (g ? BV.pluriel(M.membres(g).length, 'membre') : M.nomClub())];
    },
    outils: outilsConv,
    outilsTel: true,
    corps: conversation
  };

  /* ---------- écrire à un enseignant, depuis une autre page ---------- */
  BV.ecrireSuivi = (to, txt, img, plus = {}) => Disc.envoyer('s:' + to, { txt, img, ...plus });

  /* ---------- infos d'une discussion ---------- */
  BV.A.infosConv = d => {
    const id = d.id.slice(2),
      nom = infoDe(d.id).nom || 'Discussion';
    if (d.id[0] === 's')
      return Disc.infos(d.id, {
        nom,
        plus:
          BV.ligne({ href: '#/suivi/' + id, picto: 'cours', titre: 'Mon suivi', attr: ' data-fermer' }) +
          BV.ligne({ a: 'envoyerVideo', id, picto: 'jouer', titre: 'Envoyer une vidéo' })
      });
    Disc.infos(d.id, { nom, desc: BV.net((D.get('chan', id) || {}).desc) });
  };

  /* ---------- nouveau message : une discussion existante, ou une nouvelle (équipe du club) ---------- */
  BV.A.nouvelleConv = () => {
    const l = M.conversations();
    BV.panneau(
      'À qui veux-tu écrire ?',
      (M.enseigne() ? BV.bouton('Créer une discussion', 'creerConv', { picto: 'plus', plein: true }) : '') +
        BV.liste(
          l.map(c =>
            BV.ligne({
              href: '#/conversation/' + encodeURIComponent(c.cid),
              attr: ' data-fermer',
              avant: visageConv(c),
              titre: c.nom,
              detail: c.sous || { club: 'Tout le club', cours: 'Ton cours', equipe: 'Ton équipe' }[c.sorte]
            })
          )
        )
    );
  };
  BV.A.creerConv = () =>
    BV.feuille('Créer une discussion', {
      nom: 'conv',
      bouton: 'Créer',
      corps: `${BV.champ('name', 'Nom', '', { requis: true, max: 60 })}${BV.champ('desc', 'De quoi on y parle', '', { max: 120 })}${BV.inter('ro', 'Seule l’équipe du club écrit', false, 'cadenas')}`
    });
  BV.envoi('conv', v => {
    const id = BV.nouvelId('ch');
    D.modifier('chan', id, c =>
      Object.assign(c, { g: 'club', name: BV.sur(v.name), desc: BV.sur(v.desc), ro: v.ro, at: Date.now() })
    );
    BV.dire('Discussion créée', 'Tout le club la voit.');
    BV.aller('conversation', 'c:' + id);
  });
})();
