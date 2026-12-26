/* Nouvelle /Buvette — buvette/discussions.js : la liste des discussions (Figma 156:2223), en trois affichages, et ce
   qui n'existe qu'ici dans une discussion : une publication partagée, le prochain rendez-vous avec ma réponse.
   La discussion elle-même vient du socle (socle/discussion.js). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    B = BV.B,
    V = BV.VUES,
    esc = BV.esc,
    Disc = window.Discussion;

  /* ================= La liste ================= */
  const lien = c => '#/conversation/' + encodeURIComponent(c.cid);
  const nombre = c =>
    c.neufs ? `<span class="nombre"${c.muet ? ' data-muet' : ''}>${Math.min(c.neufs, 99)}</span>` : '';
  const muet = c =>
    c.muet ? `<span class="bv-muet">${P('interdit')}<span class="lecteur">Notifications coupées</span></span>` : '';
  const rang = (c, choisi) =>
    `<a class="ligne bv-conv" href="${esc(lien(c))}"${c.cid === choisi && BV.grand() ? ' aria-selected="true"' : ''}${c.neufs ? ' data-neuf' : ''}>${BV.visageConv(c)}<span class="ligne__textes"><span class="bv-conv__haut"><span class="ligne__titre">${esc(c.nom)}</span><time>${esc(c.der ? BV.moment(c.at) : '')}</time></span><span class="bv-conv__bas"><span class="ligne__detail">${c.der && M.estMien(c.der.by) ? Disc.coches(Disc.statut(c.cid, c.der)) : ''}${esc(c.txt)}</span>${muet(c)}${nombre(c)}</span></span></a>`;
  const boite = html => `<div class="tri repertoire bv-aff__col bv-messages">${html}</div>`;
  const rangs = (titre, l, choisi) =>
    B.bloc(
      titre,
      l.map(c => rang(c, choisi))
    );
  const PICTOS = { club: 'club', cours: 'cours', equipe: 'groupe' };
  /* qui m'a écrit ces derniers temps : une personne, sa discussion la plus récente */
  const recents = l => {
    const vus = new Map();
    l.forEach(c =>
      (c.prive ? [c.der] : M.fil(c.cid).slice(-12).reverse())
        .filter(m => m && m.by && m.by !== 'club' && !M.estMien(m.by) && D.get('member', m.by))
        .forEach(m => {
          const x = vus.get(m.by);
          if (!x || x.at < m.at) vus.set(m.by, { k: m.by, at: m.at, c });
        })
    );
    return [...vus.values()].sort((a, b) => b.at - a.at).slice(0, 10);
  };
  V.messages = {
    a: (l, choisi) => boite(`<div class="liste repertoire__bloc">${l.map(c => rang(c, choisi)).join('')}</div>`),
    b: (l, choisi) => {
      const r = recents(l);
      return boite(
        `${r.length ? B.groupe('Ils t’ont écrit', `<div class="bv-ronds">${r.map(x => `<a href="${esc(lien(x.c))}"${x.c.neufs ? ' data-neuf' : ''}>${BV.visage(x.k)}<span>${esc(BV.prenom(M.nom(x.k)))}</span></a>`).join('')}</div>`) : ''}${rangs(
          'Mes groupes',
          l.filter(c => !c.prive),
          choisi
        )}${rangs(
          'En privé',
          l.filter(c => c.prive),
          choisi
        )}`
      );
    },
    c: (l, choisi) => {
      const g = l.filter(c => !c.prive);
      return boite(
        `${B.groupe('Mes groupes', B.tuiles(g.map(c => `<a class="bv-tuile bv-tuile--conv" href="${esc(lien(c))}"${c.neufs ? ' data-fonce' : ''}${c.cid === choisi && BV.grand() ? ' aria-current="true"' : ''}><span class="bv-tuile__haut">${P(PICTOS[c.sorte])}${muet(c)}${nombre(c)}</span><b class="bv-tuile__nom">${esc(c.nom)}</b><span class="bv-tuile__dit">${esc(c.txt)}</span></a>`)))}${rangs(
          'En privé',
          l.filter(c => c.prive),
          choisi
        )}`
      );
    }
  };

  /* ================= Dans une discussion ================= */
  const LIEN = /\S*#\/(?:post|publication|evenement|tournoi)\/([\w%-]+)\S*/;
  /* une publication partagée dans un message : sa carte, à toucher */
  BV.cartePartagee = txt => {
    const x = String(txt || '').match(LIEN),
      p = x && D.get('post', decodeURIComponent(x[1]));
    if (!p) return null;
    const g = BV.MUR.geste(p),
      reste = p.play ? M.reste(p) : null;
    return {
      reste: txt.replace(LIEN, '').trim(),
      html: `<span class="di-carte"><a href="${BV.lienPub(p)}">${P(M.sorte(p)[0])}<span><b>${esc(M.titre(p))}</b><span>${esc(reste == null ? M.sorte(p)[1] : reste ? `Il manque ${BV.pluriel(reste, 'joueur')}` : 'Partie complète')}</span></span></a>${g && g.oui ? B.surFonce(g.nom, g.a, g.donnees, g) : ''}</span>`
    };
  };
  /* le prochain rendez-vous de la discussion, avec ma réponse */
  BV.carteRendezVous = r => {
    if (!r) return '';
    const v = r.reponse;
    return `<article class="bv-fonce bv-epingle"><a class="bv-resume__textes" href="${esc(r.href)}"><b>${esc(B.jourHeure(r.d, r.h))}</b><span>${esc([r.titre, r.oui ? BV.pluriel(r.oui, 'présent') : ''].filter(Boolean).join(' · '))}</span></a>${
      r.a
        ? B.actions(
            [
              ['ok', 'Je viens'],
              ['no', 'Absent']
            ]
              .map(([x, nom]) =>
                B.surFonce(nom, r.a, `${r.donnees} data-v="${v === x ? '' : x}"`, {
                  oui: v === x || (x === 'ok' && !['ok', 'no'].includes(v)),
                  picto: v === x ? 'cocher' : '',
                  presse: v === x
                })
              )
              .join('')
          )
        : ''
    }</article>`;
  };
  /* ---------- le bouton « + » : partager une partie, un événement ---------- */
  BV.A.partagerDans = d => {
    const cid = d.id,
      l = M.publications()
        .filter(p => (p.kind === 'play' || p.kind === 'event' || M.estTournoi(p)) && M.finDe(p) >= BV.auj())
        .sort((a, b) => M.finDe(a).localeCompare(M.finDe(b)))
        .slice(0, 20);
    BV.panneau(
      'Partager',
      (cid[0] === 's'
        ? BV.liste([BV.ligne({ a: 'envoyerVideo', id: cid.slice(2), picto: 'jouer', titre: 'Une vidéo' })])
        : '') +
        (l.length
          ? BV.section(
              'Une partie, un événement',
              BV.liste(
                l.map(p =>
                  BV.ligne({
                    a: 'partagerPub',
                    id: cid,
                    picto: M.sorte(p)[0],
                    titre: M.titre(p),
                    detail: M.sorte(p)[1],
                    chevron: false,
                    attr: ` data-pub="${esc(p.id)}" data-fermer`
                  })
                )
              )
            )
          : '<p class="t-corps t-second">Rien de prévu à partager pour l’instant.</p>')
    );
  };
  BV.A.partagerPub = d => {
    const x = `${location.origin}${location.pathname}#/post/${encodeURIComponent(d.pub)}`;
    Disc.envoyer(d.id, { txt: x });
    BV.dire('Partagé dans la discussion');
  };
})();
