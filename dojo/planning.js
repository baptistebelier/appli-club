/* Nouvelle /Dojo — dojo/planning.js : le Planning (maquettes Figma 124:2).
   Jour : la bande des 7 jours puis les séances du jour choisi. Semaine, trois affichages : la grille (une colonne par
   jour ; au téléphone les initiales, et le jour touché en entier dessous), la liste, ou trois jours larges qui glissent. */
(function () {
  const DJ = window.DJ,
    M = DJ.M,
    P = DJ.P,
    B = DJ.B,
    esc = DJ.esc;
  const S = (DJ.S.plan = { vue: '', jour: '', touche: '', tous: false });
  const vue = () => S.vue || 'semaine';
  const jour = () => S.jour || DJ.auj();
  const lundi = () => DJ.lundi(jour());
  /* le jour qui ressort dans la semaine : celui qu'on vient de toucher, sinon aujourd'hui. Une autre semaine n'en a pas */
  const marque = () => S.touche || (lundi() === DJ.lundi(DJ.auj()) ? DJ.auj() : '');
  const qui = () => (S.tous ? 'tous' : 'moi');

  function titre() {
    const l = lundi(),
      fin = DJ.plus(l, 6),
      dl = DJ.date(l),
      df = DJ.date(fin),
      mois = DJ.large() ? m => DJ.MOIS[m] : DJ.moisCourt,
      semaine =
        dl.getMonth() === df.getMonth()
          ? `${dl.getDate()} au ${df.getDate()} ${DJ.MOIS[df.getMonth()]}`
          : `${dl.getDate()} ${mois(dl.getMonth())} au ${df.getDate()} ${mois(df.getMonth())}`;
    if (!DJ.large()) return ['Planning', vue() === 'jour' ? DJ.jourLong(jour()) : semaine];
    const l7 = M.partout(l, fin, qui()).filter(x => !x.annulee),
      min = l7.reduce((t, x) => t + window.REGLES.durMin(x.dur), 0);
    return [
      vue() === 'jour' ? DJ.jourLong(jour()) : semaine,
      `${DJ.pluriel(l7.length, 'séance')} · ${DJ.duree(min)} cette semaine`
    ];
  }

  const boutonTous = () =>
    `<button class="filtre" type="button" aria-pressed="${S.tous}" data-a="planTous">${P('cocher')}Tout le club</button>`;
  /* au téléphone, « Tout le club » se règle dans le panneau « Affichage » */
  DJ.affichagePlus.planning = () =>
    DJ.large()
      ? ''
      : `<h3 class="dj-sous-titre">Les cours affichés</h3><div class="filtres" role="group" aria-label="Les cours affichés">${[
          [false, 'Les miens'],
          [true, 'Tout le club']
        ]
          .map(
            ([v, nom]) =>
              `<button class="filtre" type="button" aria-pressed="${S.tous === v}" data-a="planTous" data-v="${v ? 1 : 0}">${P('cocher')}${nom}</button>`
          )
          .join('')}</div>`;
  function barre() {
    const v = vue(),
      semaine = v !== 'jour',
      pas = (n, mot, picto) =>
        `<button class="bouton-picto" type="button" data-a="planPas" data-n="${n}" data-pas="${n}" aria-label="${semaine ? 'Semaine ' + mot + 'e' : 'Jour ' + mot}">${P(picto)}</button>`,
      auj = jour() !== DJ.auj(),
      retour = `<button class="bouton bouton--surface bouton--petit" type="button" data-a="planAuj">Aujourd’hui</button>`;
    return `<div class="dj-plan-barre">
      ${pas(-1, 'précédent', 'gauche')}
      <div class="segments" role="radiogroup" aria-label="Jour ou semaine" data-choix="plan-vue">
        <button class="segment" type="button" role="radio" aria-checked="${!semaine}" data-valeur="jour">Jour</button>
        <button class="segment" type="button" role="radio" aria-checked="${semaine}" data-valeur="semaine">Semaine</button>
      </div>
      ${pas(1, 'suivant', 'droite')}
      ${DJ.large() ? boutonTous() + (auj ? retour : '') : DJ.boutonAffichage('planning')}
    </div>${!DJ.large() && (auj || S.tous) ? `<div class="dj-plan-suite">${S.tous ? '<span class="t-petit-fort t-second">Tout le club</span>' : ''}${auj ? retour : ''}</div>` : ''}`;
  }

  function vueJour() {
    const l = lundi(),
      j = jour();
    const bande = `<div class="dj-jours" role="group" aria-label="Jours de la semaine">${[0, 1, 2, 3, 4, 5, 6]
      .map(i => {
        const d = DJ.plus(l, i),
          a = M.partout(d, d, qui()).some(x => !x.annulee) || !!M.tournois(d).length;
        return `<button class="jour-sem" type="button" data-a="planJour" data-id="${d}" aria-pressed="${d === j}"${a ? ' data-seance' : ''}${d === DJ.auj() ? ' aria-current="date"' : ''}><span class="jour-sem__nom">${DJ.JOURS[DJ.date(d).getDay()].slice(0, 3)}</span><span class="jour-sem__num">${DJ.date(d).getDate()}</span></button>`;
      })
      .join('')}</div>`;
    const l1 = M.partout(j, j, qui());
    const conge = DJ.congeDu(j),
      bloques = DJ.creneauxDu(j),
      tournois = M.tournois(j);
    return (
      bande +
      `<div data-periode="${j}" data-genre="jour"><div data-rang="${j}" data-choisi>` +
      (conge ? `<p class="carte dj-conge">${P('agenda')}${esc(conge.nom || 'Vacances')}</p>` : '') +
      (bloques.length
        ? `<div class="liste dj-bloques">${bloques.map(b => `<button class="ligne" type="button" data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${j}"><span class="dj-heure">${DJ.heure(b.du)}</span><span class="ligne__textes"><span class="ligne__titre">${esc(DJ.nomCreneau(b.c))}</span><span class="ligne__detail">Jusqu’à ${DJ.heure(b.au)}</span></span>${P('interdit')}</button>`).join('')}</div>`
        : '') +
      (l1.length
        ? `<div class="liste">${l1.map(x => DJ.ligneSeance(x)).join('')}</div>`
        : tournois.length
          ? ''
          : DJ.etat('agenda', 'Pas de séance ce jour-là', 'Choisis un autre jour ou pose un nouveau cours.')) +
      (tournois.length
        ? `<h2 class="dj-section">Au club</h2><div class="liste">${tournois.map(DJ.ligneTournoi).join('')}</div>`
        : '') +
      '</div></div>'
    );
  }

  /* deux séances au même moment se partagent la largeur du jour : renvoie, pour chacune, son rang et le nombre de rangs */
  const partage = l => {
    const pos = new Map();
    let paquet = [],
      fin = -1;
    const clore = () => {
      const n = Math.max(1, ...paquet.map(x => x.rang + 1));
      paquet.forEach(x =>
        pos.set(x.id, `left:calc(${(x.rang * 100) / n}% + 2px);width:calc(${100 / n}% - 4px);right:auto;`)
      );
      paquet = [];
    };
    l.slice()
      .sort((a, b) => a.m - b.m)
      .forEach(x => {
        if (x.m >= fin) clore();
        const pris = new Set(paquet.filter(y => y.f > x.m).map(y => y.rang));
        let rang = 0;
        while (pris.has(rang)) rang++;
        paquet.push({ id: x.id, f: x.f, rang });
        fin = Math.max(fin, x.f);
      });
    clore();
    return pos;
  };
  /* la grille ; trois : des colonnes d'un tiers de la largeur, qui glissent */
  function grille(trois) {
    const tel = !DJ.large(),
      toucher = tel || trois;
    const l = lundi(),
      jours = [0, 1, 2, 3, 4, 5, 6].map(i => DJ.plus(l, i)),
      tout = M.partout(l, DJ.plus(l, 6), qui());
    // les heures affichées : de la première à la dernière séance de la semaine (au moins 9 h – 21 h)
    let h0 = 9,
      h1 = 21;
    tout.forEach(x => {
      const m = DJ.minutes(x.h);
      h0 = Math.min(h0, Math.floor(m / 60));
      h1 = Math.max(h1, Math.ceil((m + window.REGLES.durMin(x.dur)) / 60));
    });
    jours.forEach(d =>
      [...DJ.creneauxDu(d), ...M.tournois(d).filter(b => b.fixe)].forEach(b => {
        h0 = Math.min(h0, Math.floor(b.du / 60));
        h1 = Math.max(h1, Math.ceil(b.au / 60));
      })
    );
    const haut = `calc(${h1 - h0} * var(--pas))`,
      y = m => `calc(${(m - h0 * 60) / 60} * var(--pas))`;
    const maintenant = new Date(),
      minNow = maintenant.getHours() * 60 + maintenant.getMinutes();
    const tetes =
      '<span class="dj-semaine__coin"></span>' +
      jours
        .map(d => {
          const n = DJ.date(d).getDate(),
            c = DJ.congeDu(d),
            nom = trois ? DJ.maj(B.jour(d)) : tel ? DJ.maj(B.jour(d))[0] : B.jour(d).slice(0, 3),
            attrs = `class="dj-semaine__jour" data-rang="${d}"${d === marque() ? ' data-choisi' : ''}${c ? ` data-conge title="${esc(c.nom || 'Vacances')}"` : ''}${d === DJ.auj() ? ' aria-current="date"' : ''}`;
          return toucher
            ? `<button type="button" ${attrs} data-a="planTouche" data-id="${d}" aria-pressed="${d === marque()}" aria-label="${esc(DJ.jourLong(d))}"><span>${nom}</span><b>${n}</b></button>`
            : `<span ${attrs}>${nom} ${n}</span>`;
        })
        .join('');
    const heures = [];
    for (let h = h0; h <= h1; h++)
      heures.push(`<span class="dj-semaine__heure" style="top:${y(h * 60)}">${h} h</span>`);
    const traits = [];
    for (let h = h0; h <= h1; h++) traits.push(`<span class="dj-semaine__trait" style="top:${y(h * 60)}"></span>`);
    // sept colonnes au téléphone : les initiales, jamais un mot coupé
    const nomme = n =>
      tel && !trois
        ? `<b aria-hidden="true">${esc(B.sigle(n))}</b><span class="lecteur">${esc(n)}</span>`
        : `<b>${esc(n)}</b>`;
    const cols = jours
      .map(d => {
        const tournois = M.tournois(d).filter(b => b.fixe);
        const pos = partage(
          tout
            .filter(x => x.d === d)
            .map(x => {
              const m = DJ.minutes(x.h);
              return { id: x.id, m, f: m + (window.REGLES.durMin(x.dur) || 60) };
            })
            .concat(DJ.creneauxDu(d).map(b => ({ id: 'c:' + b.c.id, m: b.du, f: b.au })))
            .concat(tournois.map(b => ({ id: 't:' + b.id, m: b.du, f: b.au })))
        );
        const blocs = tout
          .filter(x => x.d === d)
          .map(x => {
            const m = DJ.minutes(x.h),
              dur = window.REGLES.durMin(x.dur) || 60,
              enCours = d === DJ.auj() && minNow >= m && minNow < m + dur;
            const genre = x.annulee
              ? ' dj-bloc--annule'
              : enCours
                ? ' dj-bloc--maintenant'
                : x.coach !== DJ.D.moi
                  ? ' dj-bloc--autre'
                  : '';
            return `<a class="dj-bloc${genre}" draggable="false"${x.annulee || x.club ? '' : ` data-glisse="${esc(x.id)}"${toucher ? '' : ' data-etire'}`} href="#/seance/${encodeURIComponent(x.id)}" style="${pos.get(x.id)}top:${y(m)};height:calc(${dur / 60} * var(--pas) - 3px)" title="${esc([x.g.name, x.h, DJ.quiVient(x)].filter(Boolean).join(' · '))}">${nomme(x.g.name)}<span>${esc(x.h)}${x.club ? ' · ' + esc(x.club.name) : ''}${x.annulee ? ' · annulée' : ''}</span>${DJ.quiVient(x) ? `<span>${esc(DJ.quiVient(x))}</span>` : ''}</a>`;
          })
          .join('');
        const bloques = DJ.creneauxDu(d)
          .map(
            b =>
              `<button class="dj-bloc dj-bloc--bloque" type="button" data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${d}" style="${pos.get('c:' + b.c.id)}top:${y(b.du)};height:calc(${(b.au - b.du) / 60} * var(--pas) - 3px)">${nomme(DJ.nomCreneau(b.c))}<span>${DJ.heure(b.du)}</span></button>`
          )
          .join('');
        const blocsT = tournois
          .map(
            b =>
              `<button class="dj-bloc dj-bloc--tournoi" type="button" data-a="tournoi" data-id="${esc(b.id)}" data-dans="${esc(b.dans || '')}" style="${pos.get('t:' + b.id)}top:${y(b.du)};height:calc(${(b.au - b.du) / 60} * var(--pas) - 3px)" title="${esc(b.nom)}">${nomme(b.nom)}<span>${DJ.heure(b.du)} · /Pista${DJ.D.tous ? ' · ' + esc(DJ.D.nomDe(b.dans)) : ''}</span></button>`
          )
          .join('');
        const ligneHeure =
          d === DJ.auj() && minNow >= h0 * 60 && minNow <= h1 * 60
            ? `<i class="dj-maintenant" style="top:${y(minNow)}" aria-hidden="true"></i>`
            : '';
        return `<div class="dj-semaine__col" data-rang="${d}" data-jour="${d}"${toucher && d === marque() ? ' data-ici' : ''} data-h0="${h0}" data-h1="${h1}"${DJ.congeDu(d) ? ' data-conge' : ''} style="height:${haut}">${traits.join('')}${blocsT}${bloques}${blocs}${ligneHeure}</div>`;
      })
      .join('');
    // tournois sans heure de début (tournois internes sur plusieurs semaines) : au-dessus de la grille
    const longs = jours.map(d => M.tournois(d).filter(b => !b.fixe)),
      bande = longs.some(l => l.length)
        ? '<span></span>' +
          longs
            .map(
              l =>
                `<div class="dj-semaine__longs">${l.map(b => `<button class="dj-long" type="button" data-a="tournoi" data-id="${esc(b.id)}" data-dans="${esc(b.dans || '')}" title="${esc(b.nom)}">${esc(b.nom)}</button>`).join('')}</div>`
            )
            .join('')
        : '';
    const html = `<div class="dj-semaine${trois ? ' dj-semaine--trois' : tel ? ' dj-semaine--sigles' : ''}"${toucher ? ' data-touche' : ''} role="group" aria-label="Semaine">${tetes}${bande}<div class="dj-semaine__heures" style="height:${haut}">${heures.join('')}</div>${cols}</div>`;
    if (!trois) return html;
    queueMicrotask(placerTrois);
    return `${html}<div class="dj-points" aria-hidden="true">${jours.map(() => '<i></i>').join('')}</div>`;
  }
  /* trois jours : la grille s'ouvre sur le jour choisi, garde sa place aux mises à jour, et les points suivent le doigt */
  let glisse = { cle: '', x: 0 };
  const marquerPoints = g => {
    const pas = (g.scrollWidth - g.clientWidth) / 4,
      i = pas > 0 ? Math.round(g.scrollLeft / pas) : 0;
    document.querySelectorAll('.dj-points > i').forEach((p, n) => p.toggleAttribute('data-vu', n >= i && n < i + 3));
  };
  function placerTrois() {
    const g = document.querySelector('.dj-semaine--trois');
    if (!g) return;
    const cle = lundi() + jour(),
      pas = (g.scrollWidth - g.clientWidth) / 4,
      rang = Math.min(4, (DJ.date(jour()).getDay() + 6) % 7);
    // toucher un jour déjà à l'écran ne déplace rien
    const vu = Math.round(glisse.x / (pas || 1)),
      visible = glisse.cle.slice(0, 10) === lundi() && rang >= vu && (DJ.date(jour()).getDay() + 6) % 7 <= vu + 2;
    g.scrollLeft = glisse.cle === cle || visible ? glisse.x : rang * pas;
    glisse = { cle, x: g.scrollLeft };
    marquerPoints(g);
    g.addEventListener(
      'scroll',
      () => {
        glisse.x = g.scrollLeft;
        marquerPoints(g);
      },
      { passive: true }
    );
  }
  /* sous la grille du téléphone : le jour touché, en entier */
  function jourEntier() {
    const j = marque();
    if (!j) return B.page('<p class="dj-libre">Touche un jour pour le voir en entier.</p>');
    const l = M.partout(j, j, qui()),
      n = l.filter(x => !x.annulee).length,
      conge = DJ.congeDu(j),
      tournois = M.tournois(j),
      bloques = DJ.creneauxDu(j);
    const lignes =
      bloques
        .map(b =>
          B.ligne({
            attrs: `data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${j}"`,
            gauche: `<span class="tri-heure"><b>${esc(B.heure(DJ.heure(b.du)))}</b></span>`,
            titre: DJ.nomCreneau(b.c),
            detail: `Jusqu’à ${DJ.heure(b.au)}`
          })
        )
        .join('') + l.map(x => B.seance(x, x.dur)).join('');
    return B.page(
      (lignes
        ? B.bloc(DJ.jourLong(j), n ? DJ.pluriel(n, 'cours', 'cours') : '', lignes)
        : `<p class="dj-libre">${esc(DJ.jourLong(j))} : ${esc(conge ? conge.nom || 'Vacances' : 'pas de cours')}.</p>`) +
        (tournois.length ? `<div class="liste">${tournois.map(DJ.ligneTournoi).join('')}</div>` : '')
    );
  }
  /* la semaine en liste : un jour par ligne, les noms en entier ; un jour vide prend peu de place */
  function liste() {
    const l = lundi(),
      tout = M.partout(l, DJ.plus(l, 6), qui());
    return `<div class="dj-semliste">${[0, 1, 2, 3, 4, 5, 6]
      .map(i => {
        const d = DJ.plus(l, i),
          conge = DJ.congeDu(d);
        const lignes = tout
          .filter(x => x.d === d)
          .map(x => ({
            m: DJ.minutes(x.h),
            html: `<a class="dj-cours${x.annulee ? ' dj-ligne-annulee' : ''}" href="#/seance/${encodeURIComponent(x.id)}"><b>${esc(B.heure(x.h))}</b><span class="ligne__titre">${esc(x.g.name || 'Cours')}</span>${
              x.annulee
                ? '<small>Annulée</small>'
                : [DJ.quiVient(x), x.club && x.club.name]
                    .filter(Boolean)
                    .map(t => `<small>${esc(t)}</small>`)
                    .join('')
            }</a>`
          }))
          .concat(
            DJ.creneauxDu(d).map(b => ({
              m: b.du,
              html: `<button class="dj-cours" type="button" data-a="creneau" data-id="${esc(b.c.id)}" data-jour="${d}"><b>${esc(B.heure(DJ.heure(b.du)))}</b><span class="ligne__titre">${esc(DJ.nomCreneau(b.c))}</span>${P('interdit')}</button>`
            })),
            M.tournois(d).map(b => ({
              m: b.fixe ? b.du : -1,
              html: `<button class="dj-cours dj-cours--tournoi" type="button" data-a="tournoi" data-id="${esc(b.id)}" data-dans="${esc(b.dans || '')}"><b>${b.fixe ? esc(B.heure(DJ.heure(b.du))) : P('trophee')}</b><span class="ligne__titre">${esc(b.nom)}</span></button>`
            }))
          )
          .sort((a, b) => a.m - b.m);
        return `<section class="dj-semliste__jour" data-rang="${d}"${d === jour() ? ' data-choisi' : ''}${d === DJ.auj() ? ' aria-current="date"' : ''} aria-label="${esc(DJ.jourLong(d))}"><span class="tri-heure"><b>${DJ.date(d).getDate()}</b>${B.jourCourt(d)}</span><div>${conge ? `<p>${esc(conge.nom || 'Vacances')}${lignes.length ? '' : ', pas de cours'}</p>` : ''}${lignes.length ? lignes.map(x => x.html).join('') : conge ? '' : '<p>Pas de cours</p>'}</div></section>`;
      })
      .join('')}</div>`;
  }
  const vueSemaine = () => {
    const v = DJ.affichage('planning');
    return `<div data-periode="${lundi()}" data-genre="semaine">${v === 'b' ? liste() : grille(v === 'c')}</div>${
      v !== 'b' && v !== 'c' && !DJ.large() ? jourEntier() : ''
    }`;
  };

  DJ.ECRANS.planning = {
    titre,
    outilsTel: true,
    outils: () =>
      DJ.large()
        ? DJ.boutonAffichage('planning')
        : `<button class="bouton-picto" type="button" data-a="nouveau" aria-label="Nouveau">${P('plus')}</button>`,
    corps: () => barre() + (vue() === 'jour' ? vueJour() : vueSemaine())
  };

  /* la semaine (ou le jour) d'à côté, prête derrière le bord */
  window.Socle.transitions.voisines(n => {
    if (DJ.S.vue !== 'planning') return '';
    const garde = { jour: S.jour, touche: S.touche };
    S.jour = DJ.plus(jour(), (vue() === 'jour' ? 1 : 7) * n);
    S.touche = '';
    try {
      return vue() === 'jour' ? vueJour() : vueSemaine();
    } finally {
      Object.assign(S, garde);
    }
  });

  document.addEventListener('choix', ev => {
    if (!ev.target.closest('[data-choix="plan-vue"]')) return;
    S.vue = ev.detail.valeur;
    DJ.redessiner();
  });
  /* ---------- la grille : toucher une case vide, glisser une séance ---------- */
  /* minutes à la hauteur du doigt, au quart d'heure (ou à la demi-heure pour une case vide) */
  const minutesA = (col, yy, pas) => {
    const r = col.getBoundingClientRect(),
      h0 = +col.dataset.h0,
      h1 = +col.dataset.h1;
    const m = h0 * 60 + ((yy - r.top) / r.height) * (h1 - h0) * 60;
    return Math.max(h0 * 60, Math.min(h1 * 60 - pas, Math.round(m / pas) * pas));
  };
  let vientDeGlisser = false;
  document.addEventListener(
    'click',
    ev => {
      if (!vientDeGlisser) return;
      vientDeGlisser = false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
    },
    true
  );
  document.addEventListener('click', ev => {
    const col = ev.target.closest('.dj-semaine__col');
    if (!col || ev.target.closest('.dj-bloc')) return;
    const m = minutesA(col, ev.clientY - 14, 30);
    DJ.A.nouveau({ jour: col.dataset.jour, h: DJ.heure(m) });
  });
  /* à la souris ou au stylet, la séance se prend tout de suite, et s'étire par son bord du bas ; au doigt, on la tient un
     instant : elle se soulève (sinon la page défile). « Déplacer » se trouve aussi dans la séance. */
  document.addEventListener('pointerdown', ev => {
    const bloc = ev.target.closest('.dj-bloc[data-glisse]');
    if (!bloc || ev.button || DJ.enGlisse || !ev.isPrimary) return;
    if (ev.pointerType === 'touch') return tenir(bloc, ev);
    const r = bloc.getBoundingClientRect();
    if (bloc.matches('[data-etire]') && r.bottom - ev.clientY < 10 && r.height > 26) return etirer(bloc, ev);
    prendre(bloc, ev);
  });
  const TENUE = 380; // ms, le doigt posé sans bouger
  function tenir(bloc, ev) {
    const garder = e => DJ.enGlisse && e.cancelable && e.preventDefault(), // la séance suit le doigt, pas la page
      menu = e => DJ.enGlisse && e.preventDefault(),
      finir = () => {
        clearTimeout(attente);
        removeEventListener('pointermove', bouge);
        removeEventListener('pointerup', fin);
        removeEventListener('pointercancel', fin);
      },
      bouge = e => Math.hypot(e.clientX - ev.clientX, e.clientY - ev.clientY) > 8 && fin(),
      fin = () => {
        finir();
        setTimeout(() => {
          document.removeEventListener('touchmove', garder);
          document.removeEventListener('contextmenu', menu);
        });
      };
    document.addEventListener('touchmove', garder, { passive: false });
    document.addEventListener('contextmenu', menu);
    const attente = setTimeout(() => {
      finir();
      if (!bloc.isConnected) return fin();
      if (navigator.vibrate) navigator.vibrate(12);
      prendre(bloc, ev, true);
      addEventListener('pointerup', fin, { once: true });
      addEventListener('pointercancel', fin, { once: true });
    }, TENUE);
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', fin);
    addEventListener('pointercancel', fin);
  }
  function prendre(bloc, ev, soulevee) {
    const x0 = ev.clientX,
      y0 = ev.clientY,
      haut0 = scrollY,
      prise = y0 - bloc.getBoundingClientRect().top;
    let cible = null,
      vise = null;
    const semaine = bloc.closest('.dj-semaine');
    const soulever = () => {
      DJ.enGlisse = true;
      bloc.classList.add('dj-bloc--glisse');
      vise = document.createElement('span');
      vise.className = 'dj-vise';
      vise.style.height = bloc.offsetHeight + 'px';
      if (!soulevee) return;
      // les jours où la séance peut aller s'éclairent
      const x = M.trouver(bloc.dataset.glisse);
      semaine.setAttribute('data-souleve', '');
      semaine.querySelectorAll('.dj-semaine__col').forEach(c => {
        const d = c.dataset.jour;
        c.toggleAttribute('data-prise', !!x && d !== x.d && M.seances(d, d, 'tous').some(s => s.g.id === x.g.id));
      });
      bloc.style.transition = 'transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      bloc.style.transform = 'scale(1.08) rotate(-2deg)';
      setTimeout(() => (bloc.style.transition = ''), 160);
    };
    const bouge = e => {
      if (!DJ.enGlisse) {
        if (Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
        soulever();
      }
      e.preventDefault();
      bloc.style.transform = `translate(${e.clientX - x0}px, ${e.clientY - y0 + scrollY - haut0}px)${soulevee ? ' scale(1.08) rotate(-2deg)' : ''}`;
      const cols = [...document.querySelectorAll('.dj-semaine__col')],
        col = cols.find(c => {
          const r = c.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX < r.right;
        });
      if (!col) return;
      const m = minutesA(col, e.clientY - prise, 15);
      cible = { jour: col.dataset.jour, m };
      if (vise.parentElement !== col) col.appendChild(vise);
      vise.style.top = `calc(${(m - col.dataset.h0 * 60) / 60} * var(--pas))`;
      bloc.querySelector('span:not(.lecteur)').textContent = DJ.heure(m);
    };
    const fin = annule => {
      removeEventListener('pointermove', bouge);
      removeEventListener('pointerup', lache);
      removeEventListener('pointercancel', stop);
      removeEventListener('keydown', echap);
      if (!DJ.enGlisse) return;
      DJ.enGlisse = false;
      vientDeGlisser = true;
      setTimeout(() => (vientDeGlisser = false), 50);
      if (vise) vise.remove();
      semaine.removeAttribute('data-souleve');
      const x = M.trouver(bloc.dataset.glisse);
      // du curseur jusqu'à sa case, ou retour à sa place si rien ne change
      const r = bloc.getBoundingClientRect(),
        vers = id => window.Socle.transitions.deplacer([{ sel: selBloc(id), r }]);
      vers(bloc.dataset.glisse);
      if (!annule && x && cible && (cible.jour !== x.d || cible.m !== DJ.minutes(x.h))) {
        vers(idAu(x, cible.jour));
        if (!poser(x, cible.jour, DJ.heure(cible.m))) {
          vers(x.id);
          document.dispatchEvent(new CustomEvent('seance-refusee', { detail: { id: x.id } }));
        }
      }
      DJ.dessiner();
    };
    const lache = () => fin(false),
      stop = () => fin(true),
      echap = e => e.key === 'Escape' && fin(true);
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', lache);
    addEventListener('pointercancel', stop);
    addEventListener('keydown', echap);
    if (soulevee) soulever();
  }
  const selBloc = id => `.dj-bloc[data-glisse="${CSS.escape(id)}"]`;
  /* le nom d'une séance finit par son jour */
  const idAu = (x, d) => (x.id.endsWith(x.d) ? x.id.slice(0, -10) + d : x.id);
  function poser(x, jour2, h) {
    if (M.inscriptionsFigees(x.id)) return;
    const refus = t => void window.Socle.message({ etat: 'erreur', titre: t });
    if (jour2 !== x.d && M.seances(jour2, jour2, 'tous').some(s => s.g.id === x.g.id))
      return refus('Ce groupe a déjà une séance ce jour-là');
    const m = DJ.minutes(h),
      fin = m + window.REGLES.durMin(x.dur);
    const autre = M.partout(jour2, jour2, 'moi', true).find(
      s => s.id !== x.id && !s.annulee && DJ.minutes(s.h) < fin && DJ.minutes(s.h) + window.REGLES.durMin(s.dur) > m
    );
    // « Annuler » remet le groupe et la séance exactement comme avant
    const coll = M.coll(x.g),
      avant = DJ.copie(DJ.D.get(coll, x.g.id)),
      seance = x.s ? DJ.copie(x.s) : null;
    M.deplacer(x, jour2, h, x.lieu);
    if (autre) document.dispatchEvent(new CustomEvent('seance-refusee', { detail: { id: autre.id } }));
    window.Socle.message({
      etat: autre ? 'attention' : 'reussi',
      titre: `${DJ.jourCourt(jour2)}, ${h}`,
      detail: autre ? `En même temps que ${autre.g.name}` : 'Séance déplacée. Tes élèves ne sont pas prévenus.',
      action: {
        nom: 'Annuler',
        faire: msg => {
          window.Socle.transitions.deplacer([{ sel: selBloc(x.id), de: selBloc(idAu(x, jour2)) }]);
          DJ.D.modifier(coll, x.g.id, g => {
            Object.keys(g).forEach(k => k in avant || delete g[k]);
            Object.assign(g, avant);
          });
          if (seance && jour2 !== x.d) {
            const s = M.seance(M.groupe(x.g.id), jour2) || DJ.D.get('seance', M.idSeance(x.g, jour2));
            if (s) DJ.D.supprimer('seance', s.id);
            DJ.D.modifier('seance', seance.id, n => Object.assign(n, seance));
          }
          msg.fermer();
        }
      }
    });
    return true;
  }

  /* ---------- étirer une séance par son bord du bas (souris, stylet) ---------- */
  function etirer(bloc, ev) {
    const x = M.trouver(bloc.dataset.glisse);
    if (!x || M.inscriptionsFigees(x.id)) return;
    ev.preventDefault();
    const col = bloc.closest('.dj-semaine__col'),
      debut = DJ.minutes(x.h),
      avant = window.REGLES.durMin(x.dur) || 60,
      fin0 = +col.dataset.h1 * 60,
      dit = bloc.querySelector('span:not(.lecteur)'),
      texte = dit.textContent;
    let dur = avant;
    DJ.enGlisse = true;
    bloc.classList.add('dj-bloc--etire');
    const bouge = e => {
      const heure = col.offsetHeight / (col.dataset.h1 - col.dataset.h0),
        tire = avant + ((e.clientY - ev.clientY) / heure) * 60;
      dur = Math.max(30, Math.min(fin0 - debut, Math.round(tire / 15) * 15));
      bloc.style.height = `calc(${dur / 60} * var(--pas) - 3px)`;
      dit.textContent = DJ.duree(dur);
    };
    const finir = garde => {
      removeEventListener('pointermove', bouge);
      removeEventListener('pointerup', oui);
      removeEventListener('pointercancel', non);
      removeEventListener('keydown', echap);
      DJ.enGlisse = false;
      vientDeGlisser = true;
      setTimeout(() => (vientDeGlisser = false), 50);
      bloc.classList.remove('dj-bloc--etire');
      dit.textContent = texte;
      if (garde && dur !== avant) durer(x, dur);
      DJ.dessiner();
    };
    const oui = () => finir(true),
      non = () => finir(false),
      echap = e => e.key === 'Escape' && finir(false);
    addEventListener('pointermove', bouge);
    addEventListener('pointerup', oui);
    addEventListener('pointercancel', non);
    addEventListener('keydown', echap);
  }
  /* la durée de cette séance seule ; « Annuler » remet le groupe comme avant */
  function durer(x, min) {
    const coll = M.coll(x.g),
      avant = DJ.copie(DJ.D.get(coll, x.g.id)),
      dur = DJ.duree(min);
    DJ.D.modifier(coll, x.g.id, g => {
      if (g.once) {
        g.dur = dur;
        g.sub = `${x.d.split('-').reverse().join('/')} ${x.h} · ${dur}`;
      } else g.du = Object.assign({}, g.du, { [x.d]: dur });
    });
    window.Socle.message({
      etat: 'reussi',
      titre: `${x.g.name || 'Cours'} : ${dur}`,
      detail: DJ.plage(x.h, dur),
      action: {
        nom: 'Annuler',
        faire: msg => {
          DJ.D.modifier(coll, x.g.id, g => {
            Object.keys(g).forEach(k => k in avant || delete g[k]);
            Object.assign(g, avant);
          });
          msg.fermer();
        }
      }
    });
  }

  /* ---------- à la souris, le créneau libre suit et dit son heure ---------- */
  let libre = null;
  const cacher = () => {
    if (libre) libre.remove();
    libre = null;
  };
  document.addEventListener('pointermove', ev => {
    const col = ev.pointerType === 'mouse' && !ev.buttons && !DJ.enGlisse && ev.target.closest('.dj-semaine__col');
    if (!col || ev.target.closest('.dj-bloc')) return cacher();
    const m = minutesA(col, ev.clientY - 14, 30);
    if (!libre || !libre.isConnected) {
      libre = document.createElement('span');
      libre.className = 'dj-creneau-souris';
      libre.setAttribute('aria-hidden', 'true');
      libre.style.height = 'calc(var(--pas) / 2)';
    }
    if (libre.parentElement !== col) col.append(libre);
    libre.style.top = `calc(${(m - col.dataset.h0 * 60) / 60} * var(--pas))`;
    libre.textContent = '+ ' + DJ.heure(m);
  });

  DJ.A.planJour = d => {
    S.jour = S.touche = d.id;
    DJ.redessiner();
  };
  DJ.A.planPas = d => {
    S.touche = '';
    S.jour = DJ.plus(jour(), (vue() === 'jour' ? 1 : 7) * +d.n);
    DJ.redessiner();
  };
  DJ.A.planAuj = () => {
    S.jour = S.touche = '';
    DJ.redessiner();
  };
  DJ.A.planTouche = DJ.A.planJour;
  DJ.A.planTous = d => {
    S.tous = d && d.v ? d.v === '1' : !S.tous;
    if (d && d.v) DJ.fermerPanneau();
    DJ.redessiner();
  };
})();
