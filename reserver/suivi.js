/* « Suivi » sur la page de réservation (29/12/2026, Figma 353:2, version C) : le dernier bilan en grand, la discussion avec
   l'enseignant, ce que l'élève travaille, puis ses bilans d'avant. Au téléphone la discussion a son écran ; dès l'iPad elle est à droite.
   Tout vient de /api/public/resa/suivi ; un message part par /api/public/resa/message. L'enseignant ouvre toujours la discussion.
   Ce qui a été lu est retenu sur l'appareil. reserver.js prête ses briques et garde la main sur les étapes. */
window.MonSuivi = function (R) {
  const { S, E, P, esc, dt, iso, maj, jourLong, MOIS, entete, page, charge, bouton } = R;
  const CLE = 'resa-suivi-vu',
    RYTHME = 20000; // une discussion ouverte se relit toutes les 20 s
  const grand = matchMedia('(min-width: 768px)');
  const V = { fiche: '', fil: false, ouverts: new Set(), nb: 5, neuf: 0 };
  const $ = q => document.querySelector(q);

  /* ---------- lu, pas lu ---------- */
  const cle = id => E.c + '|' + id;
  let garde = {};
  const vus = () => {
    try {
      garde = JSON.parse(localStorage.getItem(CLE)) || garde;
    } catch (e) {
      /* stockage interdit : retenu le temps de la visite */
    }
    return garde;
  };
  const vu = id => ({ b: 0, m: 0, ...(vus()[cle(id)] || {}) });
  const marquer = (id, quoi, at) => {
    const v = vu(id);
    if (!(at > v[quoi])) return;
    garde = { ...garde, [cle(id)]: { ...v, [quoi]: at } };
    try {
      localStorage.setItem(CLE, JSON.stringify(garde));
    } catch (e) {
      /* idem */
    }
  };
  /* la pastille de l'onglet : ce que l'enseignant a envoyé ces trente derniers jours et qui n'a pas été ouvert */
  const neufs = () =>
    ((E.moi && E.moi.fiches) || []).reduce((n, f) => {
      const v = vu(f.id),
        s = f.neufs || { b: [], m: [] };
      return n + s.b.filter(at => at > v.b).length + s.m.filter(at => at > v.m).length;
    }, 0);

  /* ---------- briques ---------- */
  const fiches = () => E.suivi.fiches;
  const fiche = () => fiches().find(f => f.id === V.fiche) || fiches()[0];
  const jourDe = at => iso(new Date(at));
  const heure = at => {
    const d = new Date(at);
    return `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const quand = at => {
    const n = Math.round((dt(iso(new Date())) - dt(jourDe(at))) / 864e5);
    return n <= 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : maj(jourLong(jourDe(at)));
  };
  const court = d =>
    MOIS[dt(d).getMonth()]
      .slice(0, 4)
      .replace(/^(janv|févr|juil)$/, '$1.')
      .replace(/^(sept|octo|nove|déce)$/, m => (m === 'sept' ? 'sept.' : m.slice(0, 3) + '.'));
  const date = d => `<span class="rs-seance__date" aria-hidden="true"><b>${dt(d).getDate()}</b>${court(d)}</span>`;
  // un lien dans un message se touche
  const texte = t =>
    esc(t).replace(
      /https:\/\/[^\s<]+[^\s<.,;:!?)]/g,
      u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`
    );
  const jourSeance = b => [maj(jourLong(b.d)), b.h].filter(Boolean).join(', ');

  function dernier(b) {
    return `<article class="rs-prochaine rs-mot"><div class="rs-mot__tete">${date(b.d)}<div class="ligne__textes"><h2 class="rs-mot__titre">${esc(b.titre || 'Bilan de séance')}</h2><p class="rs-prochaine__petit">${esc([b.titre && 'Bilan de séance', jourSeance(b)].filter(Boolean).join(' · '))}</p></div>${b.at > V.neuf ? '<span class="rs-prochaine__quand">Nouveau</span>' : ''}</div><p class="rs-mot__texte">${texte(b.txt)}</p></article>`;
  }
  const attendu = f =>
    `<section class="rs-prochaine"><p class="rs-prochaine__petit">Dernier bilan</p><h2 class="rs-prochaine__titre">Pas encore de bilan</h2><p class="rs-prochaine__petit">Il arrive ici après une séance, dès que ${esc(R.prenomDe(E.o.coach))} l’envoie.</p></section>`;
  function travail(f) {
    if (!f.objectifs.length) return '';
    return `<section class="rs-carte"><h2 class="rs-carte__titre">Ce que tu travailles</h2><ul class="rs-objectifs">${f.objectifs
      .map(
        o =>
          `<li><span class="rs-objectifs__nom">${esc(o.nom)}</span>${o.total ? `<span class="rs-petit">${o.ok} sur ${o.total}</span><span class="rs-objectifs__jauge" aria-hidden="true"><i style="--p:${o.ok / o.total}"></i></span>` : ''}</li>`
      )
      .join('')}</ul></section>`;
  }
  function avant(l) {
    if (!l.length) return '';
    return `<h2 class="rs-section">Bilans d’avant</h2><section class="rs-carte rs-seances__boite" aria-label="Bilans d’avant"><ul class="rs-seances__liste">${l
      .slice(0, V.nb)
      .map(b => {
        const ouvert = V.ouverts.has(b.id);
        return `<li class="rs-ancien" data-passee${ouvert ? ' data-ouvert' : ''}><button class="rs-seance rs-ancien__tete" type="button" data-a="lireBilan" data-v="${esc(b.id)}" aria-expanded="${ouvert}" data-passee>${date(b.d)}<span class="ligne__textes"><span class="ligne__titre">${esc(b.titre || jourSeance(b))}</span><span class="ligne__detail rs-ancien__extrait">${esc(ouvert ? (b.titre ? jourSeance(b) : '') : b.txt)}</span></span>${P('bas', 'rs-bloc__chevron')}</button>${ouvert ? `<p class="rs-mot__texte rs-ancien__texte">${texte(b.txt)}</p>` : ''}</li>`;
      })
      .join('')}</ul>${
      l.length > V.nb
        ? bouton('Voir les bilans d’avant', 'bas', { classe: 'bouton--discret rs-large', a: 'bilansAvant' })
        : ''
    }</section>`;
  }

  /* ---------- la discussion ---------- */
  const media = m =>
    m.img
      ? `<a class="di-photo" href="${esc(m.img)}" target="_blank" rel="noopener noreferrer"><img src="${esc(m.img)}" alt="Photo" loading="lazy"></a>`
      : m.video
        ? `<video class="rs-video" src="${esc(m.video)}" controls playsinline preload="metadata"></video>`
        : m.url
          ? `<p><a href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${m.k === 'video' ? 'Voir la vidéo' : 'Ouvrir le lien'}</a></p>`
          : '';
  function bulles(f) {
    let jour = '';
    return f.messages
      .map((m, i) => {
        const j = jourDe(m.at),
          neuf = j !== jour,
          suite = !neuf && f.messages[i - 1] && f.messages[i - 1].moi === m.moi && f.messages[i - 1].de === m.de,
          s = f.messages[i + 1],
          fin = !s || s.moi !== m.moi || s.de !== m.de || jourDe(s.at) !== j;
        jour = j;
        return `${neuf ? `<p class="di-jour-fil">${esc(quand(m.at))}</p>` : ''}<div class="di-message${m.moi ? ' di-message--moi' : ''}${suite ? ' di-message--suite' : ''}" data-m="${esc(m.id)}"><div class="di-message__corps"><div class="di-bulle${m.moi ? ' di-bulle--moi' : ''}${fin ? ' di-bulle--fin' : ''}${m.ko ? ' di-bulle--ko' : ''}"><span class="rs-cache">${m.moi ? 'Toi' : esc(m.de || R.prenomDe(E.o.coach))} : </span>${!m.moi && m.de && !suite ? `<span class="di-bulle__nom">${esc(m.de)}</span>` : ''}${m.ko ? `<img class="ko-auto" src="buvette/ko/${esc(m.ko)}.webp" alt="${esc(m.txt || 'Autocollant')}" width="152" height="152" loading="lazy">` : media(m) + (m.txt ? `<p class="rs-bulle__texte">${texte(m.txt)}</p>` : '')}<span class="di-bulle__heure">${heure(m.at)}</span></div></div></div>`;
      })
      .join('');
  }
  const fil = f => `<div class="di-echanges" id="rs-fil" role="log" aria-label="Messages">${bulles(f)}</div>`;
  const composer = f =>
    `<form class="di-composer" data-message autocomplete="off"><span class="di-champ"><textarea class="di-saisie rs-saisie" name="txt" rows="1" maxlength="2000" placeholder="Écris à ${esc(R.prenomDe(E.o.coach))}" aria-label="Ton message">${esc(brouillon[f.id] || '')}</textarea></span><button class="bouton-picto di-envoyer" type="submit" aria-label="Envoyer">${P('envoyer')}</button></form>`;
  const brouillon = {};
  const visage = () => R.photo();
  /* au téléphone : une ligne qui ouvre l'écran de la discussion */
  function versFil(f) {
    const der = f.messages[f.messages.length - 1];
    if (!der) return '';
    const n = f.messages.filter(m => !m.moi && m.at > vu(f.id).m).length,
      dit =
        der.txt || (der.img ? 'Photo' : der.video || der.k === 'video' ? 'Vidéo' : der.ko ? 'Autocollant' : 'Un lien');
    return `<button class="rs-carte rs-coach rs-qui" type="button" data-a="ouvrirFil">${visage()}<span class="ligne__textes"><span class="rs-carte__titre">${n ? `${esc(der.de || R.prenomDe(E.o.coach))} t’a écrit` : `Discussion avec ${esc(R.prenomDe(E.o.coach))}`}</span><span class="rs-carte__sous rs-ancien__extrait">${der.moi ? 'Toi : ' : ''}${esc(dit)}</span></span>${n ? `<span class="rs-pastille" aria-label="${n > 1 ? n + ' nouveaux messages' : '1 nouveau message'}">${n > 9 ? '9+' : n}</span>` : P('droite', 'ligne__chevron')}</button>`;
  }
  const colonne = f =>
    `<section class="rs-discussion" aria-label="Discussion avec ${esc(R.prenomDe(E.o.coach))}"><div class="rs-coach rs-discussion__tete">${visage()}<div class="ligne__textes"><h2 class="rs-carte__titre">${esc(R.prenomDe(E.o.coach))}</h2><p class="rs-carte__sous">Ton enseignant</p></div></div>${f.messages.length ? `<div class="rs-discussion__fil" tabindex="0" aria-label="Fil des messages">${fil(f)}</div>${f.ecrire ? composer(f) : ''}` : `<p class="rs-texte rs-seances__rien">Pas encore de message. ${esc(R.prenomDe(E.o.coach))} ouvre la discussion, tu pourras lui répondre ici.</p>`}</section>`;

  /* ---------- l'écran ---------- */
  const enfants = () =>
    fiches().length > 1
      ? `<div class="rs-puces" role="group" aria-label="Pour qui">${fiches()
          .map(
            f =>
              `<button class="rs-puce" type="button" data-a="ficheSuivi" data-v="${esc(f.id)}" aria-pressed="${f === fiche()}">${esc(f.nom)}</button>`
          )
          .join('')}</div>`
      : '';
  function tete() {
    if (V.fil && !grand.matches) return entete(R.prenomDe(E.o.coach), 'Ton enseignant', 'suivi');
    entete('Suivi', `Avec ${R.prenomDe(E.o.coach)}`, 'mesFormules');
  }
  const enBas = doux => {
    const d = $('.rs-discussion__fil');
    if (d) d.scrollTo({ top: d.scrollHeight, behavior: doux ? 'smooth' : 'auto' });
    else if (V.fil) scrollTo({ top: document.documentElement.scrollHeight, behavior: doux ? 'smooth' : 'auto' });
  };
  function dessiner() {
    tete();
    const f = fiche();
    if (!f || !(f.bilans.length || f.messages.length || f.objectifs.length))
      return page(
        enfants() +
          R.vide(
            'message',
            'Rien pour l’instant',
            `Les bilans et les messages de ${R.prenomDe(E.o.coach)} arriveront ici.`,
            bouton('Réserver un cours', 'agenda', { classe: 'bouton--principal rs-large', a: 'formule' })
          ),
        'suivi'
      );
    V.fiche = f.id;
    if (V.fil && !grand.matches) {
      page(
        `<div class="rs-fil">${fil(f)}</div>${f.ecrire ? `<div class="rs-fil__ecrire">${composer(f)}</div>` : ''}`,
        'discussion'
      );
      lu(f);
      return enBas();
    }
    const [un, ...reste] = f.bilans,
      bilan = un ? dernier(un) : attendu(f);
    page(
      enfants() +
        (grand.matches
          ? `<div class="rs-deux-parts"><div class="rs-corps">${bilan}${travail(f)}${avant(reste)}</div><div class="rs-corps">${colonne(f)}</div></div>`
          : bilan + versFil(f) + travail(f) + avant(reste)),
      'suivi'
    );
    if (un) marquer(f.id, 'b', un.at);
    if (grand.matches) {
      lu(f);
      enBas();
    }
    R.pastille();
  }
  function lu(f) {
    const der = f.messages.filter(m => !m.moi).pop();
    if (der && document.visibilityState === 'visible') marquer(f.id, 'm', der.at);
    R.pastille();
  }

  /* ---------- lire, relire, écrire ---------- */
  let lecture = null;
  function lire() {
    if (E.demo) return Promise.resolve((E.suivi = E.suivi || demo()));
    if (E.suivi) return Promise.resolve(E.suivi);
    if (lecture && lecture.moi === E.moi) return lecture.p;
    const moi = E.moi,
      p = R.appel(`suivi?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}`)
        .then(x => (E.moi === moi ? (E.suivi = x) : lire()))
        .finally(() => (lecture = lecture && lecture.p === p ? null : lecture));
    lecture = { moi, p };
    return p;
  }
  async function ouvrir() {
    Object.assign(V, { fil: false, nb: 5, ouverts: new Set() });
    if (!E.suivi && !E.demo) {
      tete();
      charge('suivi', true);
    }
    try {
      await lire();
    } catch (e) {
      if (!R.ici()) return;
      return page(
        R.vide(
          'attention',
          'Ton suivi n’arrive pas',
          e.message,
          bouton('Réessayer', 'recharger', { classe: 'bouton--surface rs-large', a: 'monSuivi' })
        )
      );
    }
    if (!R.ici()) return;
    const f = fiche();
    V.neuf = f ? vu(f.id).b : 0;
    dessiner();
    suivre();
  }
  /* un message arrivé pendant qu'on regarde : seul le fil change, le texte en cours reste */
  let minuteur = 0;
  function suivre() {
    clearInterval(minuteur);
    if (E.demo) return;
    minuteur = setInterval(relire, RYTHME);
  }
  async function relire() {
    if (!R.ici()) return clearInterval(minuteur);
    if (document.visibilityState !== 'visible' || !E.suivi) return;
    const moi = E.moi,
      x = await R.appel(`suivi?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}`).catch(() => null);
    if (!x || E.moi !== moi || !R.ici()) return;
    const avantLui = JSON.stringify(E.suivi);
    if (JSON.stringify(x) === avantLui) return;
    E.suivi = x;
    remettre();
  }
  function remettre() {
    const f = fiche(),
      n = $('#rs-fil');
    if (!f) return;
    // rien ne bouge sous les yeux de quelqu'un qui écrit : le reste de l'écran attend sa prochaine ouverture
    if (n) {
      const der = n.lastElementChild && n.lastElementChild.dataset.m;
      S.accorder(n, fil(f));
      const neuf = f.messages[f.messages.length - 1];
      if (neuf && neuf.id !== der) enBas(!matchMedia('(prefers-reduced-motion: reduce)').matches);
      lu(f);
    } else dessiner();
  }
  addEventListener('visibilitychange', relire);
  async function envoyer(form) {
    const z = form.txt,
      txt = z.value.trim(),
      f = fiche();
    if (!txt) return z.focus();
    try {
      const r = await S.occupe(form.querySelector('[type=submit]'), () =>
        E.demo ? { id: 'n' + Date.now(), at: Date.now() } : R.appel('message', { c: E.c, k: E.k, fiche: f.id, txt })
      );
      z.value = '';
      delete brouillon[f.id];
      const la = fiches().find(x => x.id === f.id);
      if (la && !la.messages.some(m => m.id === r.id))
        la.messages.push({ id: r.id, at: r.at, k: 'msg', txt, moi: true });
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    if (R.ici()) remettre();
    z.focus({ preventScroll: true });
  }
  document.addEventListener('submit', ev => {
    if (!ev.target.matches('[data-message]')) return;
    ev.preventDefault();
    envoyer(ev.target);
  });
  document.addEventListener('input', ev => {
    if (ev.target.matches('[data-message] textarea') && E.suivi) brouillon[fiche().id] = ev.target.value;
  });
  // Entrée envoie, Maj + Entrée va à la ligne (au clavier d'un ordinateur seulement)
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || ev.shiftKey || ev.isComposing || !ev.target.matches('[data-message] textarea')) return;
    if (!matchMedia('(pointer: fine)').matches) return;
    ev.preventDefault();
    ev.target.form.requestSubmit();
  });
  grand.addEventListener('change', () => R.ici() && E.suivi && dessiner());

  const A = {
    monSuivi: () => R.aller(),
    ouvrirFil: () => ((V.fil = true), dessiner()),
    lireBilan: v => {
      if (!V.ouverts.delete(v)) V.ouverts.add(v);
      dessinerSansFil();
    },
    bilansAvant: () => ((V.nb += 10), dessinerSansFil()),
    ficheSuivi: v => {
      Object.assign(V, { fiche: v, nb: 5, ouverts: new Set(), neuf: vu(v).b });
      dessiner();
    }
  };
  /* la colonne des bilans seule : la discussion d'à côté garde sa place et son texte en cours */
  function dessinerSansFil() {
    const c = grand.matches && $('.rs-deux-parts > .rs-corps');
    if (!c) return dessiner();
    const f = fiche(),
      [un, ...reste] = f.bilans;
    S.accorder(c, `<div class="rs-corps">${un ? dernier(un) : attendu(f)}${travail(f)}${avant(reste)}</div>`);
  }

  /* la démonstration : rien ne part, tout reste dans la page */
  function demo() {
    const j = (n, h, m) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      d.setHours(h, m, 0, 0);
      return d.getTime();
    };
    const b = (id, n, titre, txt) => ({ id, at: j(n, 18, 15), d: jourDe(j(n, 18, 15)), h: '17 h', titre, txt });
    return {
      fiches: [
        {
          id: 'e1',
          nom: 'Camille Roux',
          ecrire: true,
          objectifs: [
            { nom: 'Descente de vitre côté revers', ok: 1, total: 3 },
            { nom: 'Service régulier', ok: 2, total: 4 }
          ],
          bilans: [
            b(
              'b1',
              5,
              '',
              'Très bonne séance. Ta volée de coup droit est posée, tu montes au bon moment. On continue sur la descente de vitre.'
            ),
            b('b2', 12, 'Service', 'Lance la balle un peu plus haut et prends ton temps avant de frapper.'),
            b('b3', 19, 'Descente de vitre', 'Attends la balle, fléchis, puis pousse vers l’avant.'),
            b('b4', 26, 'Volée', 'Main ferme, geste court.')
          ],
          messages: [
            {
              id: 'm1',
              at: j(1, 10, 12),
              k: 'msg',
              txt: 'Salut Camille, on garde jeudi 17 h ? Prends tes balles, on fait du service.',
              moi: false
            },
            { id: 'm2', at: j(1, 10, 20), k: 'msg', txt: 'Oui, parfait. À jeudi !', moi: true },
            {
              id: 'm3',
              at: j(1, 10, 24),
              k: 'msg',
              txt: 'Super. Regarde ton bilan, j’ai noté deux points.',
              moi: false
            }
          ]
        }
      ]
    };
  }

  return {
    ouvrir,
    lire,
    neufs,
    A,
    revenir: () => (E.suivi ? ((V.fil = false), dessiner()) : ouvrir()),
    dansFil: () => V.fil && !grand.matches
  };
};
