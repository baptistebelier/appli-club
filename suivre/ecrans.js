/* Page publique d'un tournoi — suivre/ecrans.js : ce que montre chaque écran (en-tête du club et du tournoi, direct, programme,
   tableau, poules, résultats, fiche d'une paire, signature). Maquette : voir suivre/suivre.js. */
(function () {
  const PI = window.PI,
    D = PI.D,
    M = PI.M,
    E = window.Engine,
    esc = PI.esc,
    P = PI.P,
    SV = window.SV;
  const T = SV.T;

  /* ---------- mots ---------- */
  /* « 9 h 14 » ne se coupe jamais en fin de ligne */
  const heure = t => PI.heure(t).replace(/ /g, '\u00a0');
  const reels = () => T().matches.filter(M.reel);
  SV.tour = m =>
    E.matchLabel(m)
      .replace(/^1\/2 finale$/, 'Demi-finale')
      .replace(/^1\/4 de finale$/, 'Quart de finale');
  SV.heureDe = m => {
    const tl = M.horaires();
    return tl[m.id] ? heure(tl[m.id].start) : '';
  };
  SV.prevu = m =>
    [SV.heureDe(m), m.court ? M.nomTerrain(m.court) : ''].filter(Boolean).join(' · ') || 'Horaire à venir';
  const etatTournoi = () => {
    const t = T().tournament,
      c = M.compte();
    if (t.closed || (c.total && c.faits === c.total)) return 'Terminé';
    if (reels().some(m => M.etat(m) === 'live')) return 'En direct';
    if (t.dateStart && t.dateStart > PI.auj()) return 'À venir';
    return c.faits ? 'En cours' : 'À venir';
  };
  const jour = (d, o) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', o);
  const dates = t => {
    if (!t.dateStart) return '';
    const o = { day: 'numeric', month: 'long', year: 'numeric' };
    if (!t.dateEnd || t.dateEnd <= t.dateStart) return jour(t.dateStart, o);
    const meme = t.dateStart.slice(0, 7) === t.dateEnd.slice(0, 7),
      suit = Date.parse(t.dateEnd) - Date.parse(t.dateStart) < 1.5 * 864e5,
      a = jour(t.dateStart, meme ? { day: 'numeric' } : { day: 'numeric', month: 'long' });
    return suit && meme ? `${a} et ${jour(t.dateEnd, o)}` : `Du ${a} au ${jour(t.dateEnd, o)}`;
  };
  const place = n => n + (n === 1 ? 'er' : 'e');
  SV.vide = (picto, titre, texte) =>
    `<div class="sv-vide" data-entre>${P(picto)}<p class="sv-titre">${esc(titre)}</p><p class="sv-second">${esc(texte)}</p></div>`;

  /* ---------- en-tête, bandeaux, signature ---------- */
  const NOMS = {
    programme: 'Programme',
    tableau: 'Tableau',
    poules: 'Poules',
    resultats: 'Résultats',
    paires: 'Paires'
  };
  SV.entete = v => {
    const t = T().tournament,
      clair = SV.image(t.logoLight),
      logo = clair || SV.image(t.logo) || SV.image(t.logoDark),
      petit = v !== 'direct',
      etat = etatTournoi();
    return `<div class="sv-marques">${logo ? `<img class="sv-club${clair ? ' sv-club--clair' : ''}" src="${esc(logo)}" alt="">` : ''}<span class="sv-club__nom">${esc(t.club || '')}</span><span class="sv-pista">${window.SocleLogos.svg('pista', 34)}/Pista</span></div>
      <div class="sv-identite${petit ? ' sv-identite--petite' : ''}"><div><h1 class="sv-nom-tournoi">${esc(t.name || 'Tournoi')}</h1><p class="sv-sous">${esc([[t.category, t.gender].filter(Boolean).join(' '), dates(t)].filter(Boolean).join(' · '))}</p></div>
      <span class="sv-etat${etat === 'En direct' ? ' sv-etat--vif' : ''}">${esc(etat)}</span></div>
      <div class="sv-outils">${v === 'paire' ? `<a class="sv-bouton" href="#/direct">${P('gauche')}Le tournoi</a>` : NOMS[v] ? `<h2 class="sv-titre sv-titre--ecran">${NOMS[v]}</h2>` : ''}<button class="sv-bouton sv-bouton--lecture" type="button" data-lecture aria-pressed="${SV.V.lecture}"><i aria-hidden="true"></i>${SV.V.lecture ? 'Arrêter' : 'Lecture'}</button><button class="sv-bouton" type="button" data-partager>${P('partager')}Partager</button></div>`;
  };
  const bandeau = (picto, titre, texte) => `<div class="sv-bandeau">${P(picto)}<p><b>${titre}</b> ${texte}</p></div>`;
  SV.bandeaux = () =>
    (SV.V.demo
      ? bandeau('info', 'Tournoi de démonstration.', 'La vraie page s’ouvre avec le lien donné par le juge-arbitre.')
      : '') +
    (SV.V.horsLigne
      ? bandeau('horsligne', 'Connexion perdue.', 'Les scores reprennent dès que le réseau revient.')
      : '');
  SV.pied = () => {
    const l = (T().tournament.sponsors || []).filter(s => s.name || SV.image(s.logo));
    return `${l.length ? `<section class="sv-partenaires" aria-label="Partenaires">${l.map(s => (SV.image(s.logo) ? `<img src="${esc(SV.image(s.logo))}" alt="${esc(s.name || 'Partenaire')}" loading="lazy">` : `<span>${esc(s.name)}</span>`)).join('')}</section>` : ''}
      <div class="sv-signature"><a href="https://riseandmove.fr" rel="noopener"><img src="/img/ram-logo-blanc.png" width="118" height="40" alt="Rise and Move" loading="lazy"></a><p><b><a href="https://pista.riseandmove.fr/presentation">/Pista</a>, un logiciel de Rise and Move</b><br>Créé par Baptiste Bélier</p></div>`;
  };

  /* ---------- un match ---------- */
  const lien = (id, nom) =>
    E.isPair(id)
      ? `<a class="sv-nom" href="#/paire/${esc(id)}">${esc(nom)}</a>`
      : `<span class="sv-nom">${esc(nom)}</span>`;
  const equipes = m => {
    const sc = M.score(m),
      r = D.R[m.id];
    return ['A', 'B']
      .map(
        s =>
          `<div class="sv-equipe${r.winner && r.winner !== r[s] ? ' sv-equipe--perd' : ''}${r[s] && r[s] === SV.suivie() ? ' sv-equipe--suivie' : ''}">${lien(r[s], M.cote(m, s))}${
            r.woTeam
              ? r.woTeam === s
                ? '<span class="sv-forfait">Forfait</span>'
                : ''
              : sc
                ? sc.sets
                    .map(x => `<span class="sv-jeu${x.enCours ? ' sv-jeu--vif' : ''}"><i>${x[s]}</i></span>`)
                    .join('')
                : ''
          }</div>`
      )
      .join('');
  };
  const direct = m =>
    `<article class="sv-match" data-direct="${esc(m.id)}" data-entre><header><span class="sv-terrain">${esc(M.nomTerrain(m.court))}</span><span class="sv-second">${esc(SV.tour(m))}</span><span class="sv-vif">En direct${m.startedAt ? `, ${PI.minutes(Date.now() - m.startedAt)} min` : ''}</span></header>${equipes(m)}</article>`;
  const fini = m =>
    `<article class="sv-match sv-match--fini" data-entre><header><span class="sv-second">${esc([SV.tour(m), m.court ? M.nomTerrain(m.court) : '', m.endedAt ? heure(m.endedAt) : ''].filter(Boolean).join(' · '))}</span></header>${equipes(m)}</article>`;
  const rencontre = m => {
    const vif = M.etat(m) === 'live',
      r = D.R[m.id];
    return `<article class="sv-rencontre${vif ? ' sv-rencontre--vif' : ''}${[r.A, r.B].includes(SV.suivie()) && SV.suivie() ? ' sv-rencontre--suivie' : ''}" data-entre><p>${esc([m.court ? M.nomTerrain(m.court) : '', SV.tour(m)].filter(Boolean).join(' · '))}${vif ? ' · en direct' : ''}</p>${lien(r.A, M.cote(m, 'A'))}<span class="sv-contre">contre</span>${lien(r.B, M.cote(m, 'B'))}</article>`;
  };
  const debut = m => (M.horaires()[m.id] || {}).start || 0;
  /* une ligne par heure, et le nom du jour dès qu'il y en a plusieurs */
  const parHeure = ms => {
    const l = [];
    ms.forEach(m => {
      const t = M.etat(m) === 'live' ? m.startedAt || debut(m) : debut(m),
        d = t ? new Date(t).toLocaleDateString('sv-SE') : '',
        h = t ? heure(t) : 'Bientôt',
        x = l.find(y => y.h === h && y.d === d);
      x ? x.ms.push(m) : l.push({ d, h, ms: [m] });
    });
    const jours = new Set(l.map(x => x.d).filter(Boolean)).size > 1;
    let avant = '';
    return l
      .map(x => {
        const j = jours && x.d && x.d !== avant ? `<h3 class="sv-titre">${esc(PI.maj(PI.jourLong(x.d)))}</h3>` : '';
        avant = x.d;
        return `${j}<section class="sv-heure"><h3 class="sv-heure__h">${esc(x.h)}</h3><div>${x.ms.map(rencontre).join('')}</div></section>`;
      })
      .join('');
  };

  /* ---------- classement et poules ---------- */
  const classement = n => {
    const l = (E.finalResults(T(), D.R) || []).filter(x => x.exact).slice(0, n);
    return l.length
      ? `<ol class="sv-classement">${l.map(x => `<li class="sv-place${x.place <= 3 ? ' sv-place--' + x.place : ''}" data-entre><b>${place(x.place)}</b>${lien(x.pair, M.nomPaire(x.pair))}</li>`).join('')}</ol>`
      : '';
  };
  const poule = p => {
    const st = E.pouleStandings(T(), D.R, p.id),
      ms = reels().filter(m => m.poule === p.id);
    return `<section class="sv-poule" data-entre><h3 class="sv-titre">Poule ${esc(p.id)}</h3><table><thead><tr><th scope="col"><span class="lecteur">Rang</span></th><th scope="col">Paire</th><th scope="col">Joués</th><th scope="col">Gagnés</th></tr></thead><tbody>${st.rows
      .map(
        x =>
          `<tr${x.pair === SV.suivie() ? ' class="sv-suivie"' : ''}><td><b class="sv-rang">${x.rank}</b></td><td>${lien(x.pair, M.nomPaire(x.pair))}</td><td>${x.played}</td><td><b>${x.won}</b></td></tr>`
      )
      .join(
        ''
      )}</tbody></table>${ms.length ? `<div class="sv-poule__matchs">${ms.map(m => (M.etat(m) === 'live' ? direct(m) : M.etat(m) === 'done' ? fini(m) : rencontre(m))).join('')}</div>` : ''}</section>`;
  };
  const termines = () =>
    reels()
      .filter(m => M.etat(m) === 'done')
      .sort((a, b) => (b.endedAt || 0) - (a.endedAt || 0));

  /* ---------- les écrans ---------- */
  const maPaire = () => {
    const id = SV.suivie(),
      p = id && M.paire(id);
    if (!p) return '';
    const m = reels()
      .filter(x => [D.R[x.id].A, D.R[x.id].B].includes(id) && M.etat(x) !== 'done')
      .sort((a, b) => debut(a) - debut(b))[0];
    return `<a class="sv-mienne" href="#/paire/${esc(id)}" data-entre><span class="sv-second">Ta paire</span><b>${esc(M.nomPaire(id))}</b><span>${esc(m ? (M.etat(m) === 'live' ? 'Joue en ce moment' : `Prochain match : ${SV.prevu(m)}`) : 'Plus de match prévu')}</span></a>`;
  };
  SV.ecrans = {
    direct() {
      const vifs = M.parTerrain()
          .map(x => x.live)
          .filter(Boolean),
        suite = M.aSuivre().slice(0, 4),
        c = M.compte(),
        fin = etatTournoi() === 'Terminé',
        gagnants = fin && classement(8);
      const gauche = vifs.length
        ? vifs.map(direct).join('')
        : gagnants
          ? `<h2 class="sv-titre">Le classement</h2>${gagnants}`
          : SV.vide(
              'terrain',
              fin ? 'Le tournoi est terminé' : 'Aucun match en ce moment',
              fin ? 'Merci à toutes les paires.' : 'Les scores s’affichent ici dès qu’un match commence.'
            );
      const l = termines().slice(0, 3);
      return `${maPaire()}<div class="sv-duo"><div class="sv-pile">${gauche}</div><div class="sv-pile">${
        c.total
          ? `<div class="sv-avance" data-entre><span>${c.faits} match${c.faits > 1 ? 's' : ''} joué${c.faits > 1 ? 's' : ''} sur ${c.total}</span><div class="sv-barre"><i style="width:${Math.round((c.faits / c.total) * 100)}%"></i></div></div>`
          : ''
      }${suite.length ? `<h2 class="sv-titre">À suivre</h2>${parHeure(suite)}` : ''}${l.length ? `<h2 class="sv-titre">Derniers résultats</h2>${l.map(fini).join('')}` : ''}</div></div>`;
    },
    programme() {
      const l = reels()
        .filter(m => m.court && M.etat(m) !== 'done')
        .sort((a, b) => (M.etat(b) === 'live') - (M.etat(a) === 'live') || (debut(a) || 9e15) - (debut(b) || 9e15));
      return l.length
        ? `<div class="sv-programme">${parHeure(l)}</div>`
        : SV.vide(
            'agenda',
            'Aucun match prévu',
            T().tournament.closed ? 'Le tournoi est terminé.' : 'Le programme se remplit au fil du tournoi.'
          );
    },
    tableau: () =>
      `<a class="sv-bouton sv-bouton--plein" href="#/paires" data-entre>${P('cloche')}Suivre une paire</a>${SV.arbres() || SV.vide('tableau', 'Le tableau n’est pas encore tiré', 'Il s’affiche ici dès le tirage fait.')}`,
    poules: () => `<div class="sv-grille">${(T().poules || []).map(poule).join('')}</div>`,
    resultats() {
      const l = termines(),
        c = classement(64);
      return c || l.length
        ? `<div class="sv-duo">${c ? `<div class="sv-pile"><h2 class="sv-titre">Classement</h2>${c}</div>` : ''}<div class="sv-pile">${l.length ? `<h2 class="sv-titre">Matchs joués</h2>${l.map(fini).join('')}` : ''}</div></div>`
        : SV.vide('trophee', 'Pas encore de résultat', 'Les matchs terminés s’affichent ici, le dernier en premier.');
    },
    paires() {
      const l = T()
        .pairs.map(p => ({ id: p.id, n: M.nomPaire(p.id) }))
        .filter(x => x.n)
        .sort((a, b) => a.n.localeCompare(b.n, 'fr'));
      return `<p class="sv-second">Choisis une paire pour voir ses matchs et la mettre en avant.</p><div class="sv-grille sv-grille--paires">${l.map(x => `<a class="sv-paire${x.id === SV.suivie() ? ' sv-suivie' : ''}" href="#/paire/${esc(x.id)}" data-entre>${esc(x.n)}${P('droite')}</a>`).join('')}</div>`;
    }
  };

  /* ---------- fiche d'une paire ---------- */
  SV.fiche = id => {
    const p = M.paire(id);
    if (!p) return SV.vide('groupe', 'Paire introuvable', 'Elle a peut-être été retirée du tournoi.');
    const ses = reels()
        .filter(m => [D.R[m.id].A, D.R[m.id].B].includes(p.id))
        .sort((a, b) => (a.startedAt || debut(a) || 9e15) - (b.startedAt || debut(b) || 9e15)),
      vifs = ses.filter(m => M.etat(m) === 'live'),
      suite = ses.filter(m => ['ready', 'waiting'].includes(M.etat(m))),
      faits = ses.filter(m => M.etat(m) === 'done').reverse(),
      f = (E.finalResults(T(), D.R) || []).find(x => x.pair === p.id && x.exact),
      sienne = SV.suivie() === p.id;
    return `<h2 class="sv-nom-paire" data-entre>${esc(M.nomPaire(p.id))}</h2>${f && !vifs.length && !suite.length ? `<p class="sv-place sv-place--${f.place}" data-entre><b>${place(f.place)}</b><span class="sv-nom">Classement final</span></p>` : ''}
      <button class="sv-bouton sv-bouton--plein" type="button" data-suivre="${esc(p.id)}" aria-pressed="${sienne}" data-entre>${P(sienne ? 'cocher' : 'cloche')}${sienne ? 'Paire suivie' : 'Suivre cette paire'}</button><p class="sv-second">${sienne ? 'Ses matchs sont mis en avant sur cet appareil.' : 'Ses matchs seront mis en avant sur cet appareil, sans compte.'}</p>
      ${vifs.map(direct).join('')}${suite.length ? `<h2 class="sv-titre">À venir</h2>${parHeure(suite)}` : ''}<h2 class="sv-titre">Matchs joués</h2>${faits.length ? faits.map(fini).join('') : '<p class="sv-second">Pas encore de match joué.</p>'}`;
  };
  SV.relier = () => {};
})();
