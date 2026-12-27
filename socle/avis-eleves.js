/* Les avis des élèves (26/12/2026, Figma 216:2) : la même brique dans /Buvette, sur la page de réservation, dans /Dojo et sur un site.
   Trois présentations des mêmes avis, chacune à sa place : A les tickets (fiche de l'enseignant, bloc d'un site), B la citation (avant de
   réserver, accueil d'un site), C les chiffres (lire tous les avis, « Mes avis »). Et le formulaire pour donner le sien.
   Ici, seulement de l'affichage : les avis viennent de /api/public/avis (lib/avis.js), qui lit aussi QUALITES et MOTIFS. */
(function () {
  /* ce que l'élève peut toucher, selon sa note ; les demandes se lisent comme des demandes, jamais comme des reproches */
  const QUALITES = {
    plus: [
      ['pedagogue', 'Pédagogue'],
      ['ecoute', 'À l’écoute'],
      ['progres', 'Je progresse'],
      ['ambiance', 'Ambiance'],
      ['ponctuel', 'Toujours à l’heure']
    ],
    moins: [
      ['rythme', 'Plus de rythme'],
      ['explications', 'Plus d’explications'],
      ['matchs', 'Plus de matchs'],
      ['niveau', 'Un groupe à mon niveau'],
      ['horaires', 'Des horaires respectés']
    ]
  };
  const MOTIFS = [
    ['insulte', 'Insulte ou propos blessants'],
    ['perso', 'Informations personnelles'],
    ['horsujet', 'Sans rapport avec les cours']
  ];
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { QUALITES, MOTIFS };
    return;
  }
  const NOMS = Object.fromEntries([...QUALITES.plus, ...QUALITES.moins]);
  const S = window.Socle;
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = n => S.picto(n, 'picto');
  const MOIS = [
    'janvier',
    'février',
    'mars',
    'avril',
    'mai',
    'juin',
    'juillet',
    'août',
    'septembre',
    'octobre',
    'novembre',
    'décembre'
  ];
  const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
  const mois = m => {
    const [a, x] = String(m || '').split('-');
    return x ? `${MOIS[x - 1]} ${a}` : '';
  };
  /* « depuis mars » cette année, « depuis 2025 » avant */
  const depuis = m => {
    const [a, x] = String(m || '').split('-');
    return !x ? '' : `Élève depuis ${+a === new Date().getFullYear() ? MOIS[x - 1] : a}`;
  };
  const virgule = n => (Math.round(n * 10) / 10).toLocaleString('fr-FR', { minimumFractionDigits: 1 });
  const etoiles = n =>
    `<span class="av-etoiles" role="img" aria-label="${virgule(n).replace(/,0$/, '')} sur 5">${[1, 2, 3, 4, 5].map(i => `<i${i <= Math.round(n) ? ' data-pleine' : ''}>${P('etoile')}</i>`).join('')}</span>`;
  /* l'initiale reste dessous : une photo retirée entre-temps lui laisse la place */
  const visage = a =>
    `<span class="av-visage" aria-hidden="true">${esc((a.p || '?').charAt(0).toUpperCase())}${a.ph ? `<img src="${esc(a.ph)}" alt="" decoding="async">` : ''}</span>`;
  document.addEventListener(
    'error',
    ev => ev.target.matches && ev.target.matches('.av-visage img') && ev.target.remove(),
    true
  );
  const seances = (a, prenom) => (a.s ? pluriel(a.s, 'séance', 'séances') + (prenom ? ` avec ${prenom}` : '') : '');
  const texte = (a, cls = 'av-texte') =>
    a.motif
      ? `<p class="${cls} av-masque">Texte masqué par l’enseignant : ${esc((MOTIFS.find(m => m[0] === a.motif) || ['', 'signalé'])[1].toLowerCase())}. La note compte toujours.</p>`
      : a.txt
        ? `<p class="${cls}">${esc(a.txt).replace(/\n/g, '<br>')}</p>`
        : '';
  const reponse = (a, prenom) =>
    a.rep
      ? `<div class="av-reponse"><b>Réponse de ${esc(prenom || 'l’enseignant')}</b><p>${esc(a.rep).replace(/\n/g, '<br>')}</p></div>`
      : '';
  const puces = l => (l.length ? `<p class="av-puces">${l.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : '');
  const regle = () =>
    `<details class="av-regle"><summary>Seuls les élèves qui ont pris un cours peuvent noter. <u>Comment les avis sont contrôlés</u></summary><p>Un avis par élève, relié à ses vrais cours : le nombre de séances vient du planning. La photo s’affiche seulement si l’élève l’a voulu. Les avis vont du plus récent au plus ancien, bons ou mauvais, après ceux mis en avant. Personne n’est payé pour noter. L’enseignant peut répondre, ou masquer un texte insultant en disant pourquoi ; il ne peut ni supprimer un avis, ni changer une note. L’élève peut modifier ou retirer le sien quand il veut.</p></details>`;

  /* ---------- A : les tickets ---------- */
  const resume = d =>
    `<div class="av-resume"><b class="av-note">${virgule(d.moyenne)}</b><span class="av-resume__textes">${etoiles(d.moyenne)}<strong>${pluriel(d.n, 'avis d’élève', 'avis d’élèves')}</strong></span></div>`;
  const ticket = (a, prenom, pied = '') =>
    `<article class="av-ticket"><header>${visage(a)}<span class="av-qui"><b>${esc(a.p || 'Un élève')}</b><span>${esc(mois(a.mois).replace(/^./, c => c.toUpperCase()))}</span></span>${etoiles(a.n)}</header>${a.av ? `<p class="av-avant">${P('etoile')}Mis en avant</p>` : ''}${texte(a)}${puces([seances(a, prenom), a.s ? depuis(a.de) : ''].filter(Boolean))}${reponse(a, prenom)}${pied}</article>`;
  const tickets = (d, { max = 3, lire = '' } = {}) =>
    `<div class="av-pile">${resume(d)}<div class="av-tickets">${d.l
      .slice(0, max)
      .map(a => ticket(a, d.prenom))
      .join('')}</div>${d.n > max && lire ? lire : ''}${regle()}</div>`;

  /* ---------- B : la citation, une à la fois, que l'on fait glisser ---------- */
  const affiche = t => {
    // la première phrase en affiche si elle est courte, le reste dessous
    const m = /^(.{8,70}?[.!?…])(?:\s+([\s\S]+))?$/.exec(t);
    return m ? [m[1].replace(/\.$/, ''), m[2] || ''] : t.length <= 70 ? [t, ''] : ['', t];
  };
  const citation = (d, { max = 5, lire = '' } = {}) => {
    const l = d.l.filter(a => a.txt && !a.motif).slice(0, max);
    if (!l.length) return `<div class="av-pile">${ligneNote(d, lire)}${regle()}</div>`;
    return `<div class="av-pile"><div class="av-glisse" data-av-glisse tabindex="0" role="group" aria-label="Des avis d’élèves, à faire glisser">${l
      .map(a => {
        const [gros, reste] = affiche(a.txt);
        return `<article class="av-citation">${etoiles(a.n)}${gros ? `<p class="av-gros">« ${esc(gros)} »</p>` : ''}${reste ? `<p class="av-texte">${esc(reste).replace(/\n/g, '<br>')}</p>` : ''}<footer>${visage(a)}<span class="av-qui"><b>${esc([a.p || 'Un élève', a.s ? depuis(a.de).toLowerCase() : ''].filter(Boolean).join(', '))}</b><span>${esc(seances(a, d.prenom) || mois(a.mois))}</span></span></footer></article>`;
      })
      .join('')}</div>${
      l.length > 1
        ? `<div class="av-points" aria-hidden="true">${l.map((_, i) => `<i${i ? '' : ' data-ici'}></i>`).join('')}</div>`
        : ''
    }${ligneNote(d, lire)}${regle()}</div>`;
  };
  const ligneNote = (d, attr) => {
    const c = `<b>${virgule(d.moyenne)}</b><span>sur 5, ${d.n} avis</span>${etoiles(d.moyenne)}`;
    return attr
      ? `<button class="av-ligne" type="button" ${attr}>${c}${P('droite')}<span class="lecteur">Lire tous les avis</span></button>`
      : `<div class="av-ligne">${c}</div>`;
  };
  document.addEventListener(
    'scroll',
    ev => {
      const g = ev.target;
      if (!g.matches || !g.matches('[data-av-glisse]')) return;
      const points = g.parentElement.querySelectorAll('.av-points i'),
        i = Math.round(g.scrollLeft / (g.scrollWidth / g.children.length));
      points.forEach((p, n) => p.toggleAttribute('data-ici', n === i));
    },
    true
  );

  /* ---------- C : les chiffres ---------- */
  const barres = d =>
    `<div class="av-barres">${d.notes
      .map(
        (n, i) =>
          `<p><b>${5 - i}</b><span class="av-barre"><i style="width:${d.n ? (n / d.n) * 100 : 0}%"></i></span><span>${n}<span class="lecteur"> avis à ${5 - i} sur 5</span></span></p>`
      )
      .join('')}</div>`;
  const bilan = d =>
    `<div class="av-carte"><div class="av-tete"><b class="av-note">${virgule(d.moyenne)}</b><span class="av-resume__textes">${etoiles(d.moyenne)}<span>${pluriel(d.n, 'avis d’élève', 'avis d’élèves')}</span></span></div>${barres(d)}${
      d.q.length
        ? `<div class="av-disent"><p>Ce qu’ils en disent</p>${puces(d.q.map(([k, n]) => `${NOMS[k] || k} ${n}`))}</div>`
        : ''
    }</div>`;
  const rangee = (a, prenom, pied = '') =>
    `<article class="av-rangee"><header>${visage(a)}<b>${esc([a.p || 'Un élève', seances(a, prenom)].filter(Boolean).join(', '))}</b>${etoiles(a.n)}</header>${texte(a)}<p class="av-quand">${esc([a.av ? 'Mis en avant' : '', mois(a.mois), ...(a.q || []).map(k => NOMS[k])].filter(Boolean).join(' · ')).replace(/^./, c => c.toUpperCase())}</p>${reponse(a, prenom)}${pied}</article>`;
  const chiffres = d =>
    `<div class="av-pile">${bilan(d)}<div class="av-carte av-liste">${d.l.map(a => rangee(a, d.prenom)).join('')}</div>${regle()}</div>`;

  /* ---------- le badge d'un site ---------- */
  const badge = d =>
    `<span class="av-badge">${etoiles(d.moyenne)}<b>${virgule(d.moyenne)} sur 5, ${d.n} avis</b></span>`;

  /* ---------- donner son avis : la note et le mot, ce qui sera affiché, merci ----------
     donner(boite, { info, envoyer(b), retirer(), titre(texte, sous), ko(nom), fini() }) : la boîte garde ses propres gestes */
  const noteur = (nom, v, titre) =>
    `<div class="av-noteur" role="radiogroup" aria-label="${esc(titre)}" data-av-note="${nom}">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${i === v}" data-v="${i}" aria-label="${i} sur 5"${i <= v ? ' data-pleine' : ''}>${P('etoile')}</button>`).join('')}</div>`;
  /* une étoile touchée : la rangée se remplit sur place, puis le reste suit */
  const noter = (b, v) => {
    b.parentElement.querySelectorAll('button').forEach(x => {
      x.setAttribute('aria-checked', +x.dataset.v === v);
      x.toggleAttribute('data-pleine', +x.dataset.v <= v);
    });
  };
  function donner(boite, o) {
    const i = o.info,
      prenom = String(i.coach || '').split(' ')[0],
      E = {
        note: o.note || i.note || 0,
        q: new Set(i.q || []),
        txt: i.texte || '',
        montrer: i.montrer !== false,
        photo: !!(i.photo && i.montrerPhoto)
      };
    const titre = o.titre || (() => {});
    const qualites = () => {
      if (!E.note) return '';
      const l = QUALITES[E.note >= 4 ? 'plus' : 'moins'];
      return `<p class="av-question">${E.note >= 4 ? 'Ce qui t’a plu' : 'Ce qu’il te faudrait'}</p><div class="av-choix">${l.map(([k, n]) => `<button type="button" aria-pressed="${E.q.has(k)}" data-av-q="${k}">${esc(n)}</button>`).join('')}</div>`;
    };
    const etapeNote = () => {
      titre(i.fait ? 'Changer ton avis' : 'Ton avis', `Sur les cours de ${i.coach}`);
      boite.innerHTML = `<form class="av-form" novalidate>${noteur('note', E.note, 'Ta note')}<div data-av-qualites>${qualites()}</div><div class="champ"><div class="champ__boite"><div class="champ__contenu"><textarea class="champ__saisie" id="av-txt" name="texte" rows="4" maxlength="600" placeholder=" ">${esc(E.txt)}</textarea><label class="champ__nom" for="av-txt">Un mot, si tu veux</label></div></div></div><button class="bouton bouton--principal bouton--plein" type="submit"><span class="bouton__nom">Continuer</span></button>${i.fait ? `<button class="bouton bouton--discret bouton--plein" type="button" data-av="retirer">${P('corbeille')}<span class="bouton__nom">Retirer mon avis</span></button>` : ''}</form>`;
      S.init(boite);
    };
    const rendu = () => ({
      p: i.prenom,
      n: E.note,
      txt: E.txt,
      mois: new Date().toISOString().slice(0, 7),
      ...(E.photo ? { ph: i.photo } : {}),
      ...(E.montrer ? { s: i.seances, de: i.depuis } : {})
    });
    const inter = (k, nom) =>
      `<label class="av-montrer"><span>${nom}</span><span class="interrupteur"><input type="checkbox" role="switch" data-av-montrer="${k}"${E[k] ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
    const etapeVoir = () => {
      titre('Ce qui sera affiché', 'Tu peux le modifier ou le retirer quand tu veux');
      boite.innerHTML = `<div class="av-form">${ticket(rendu(), prenom)}${i.photo ? inter('photo', 'Montrer ma photo') : ''}${inter('montrer', 'Montrer mes séances')}<button class="bouton bouton--principal bouton--plein" type="button" data-av="envoyer">${P('envoyer')}<span class="bouton__nom">Envoyer mon avis</span></button><button class="bouton bouton--discret bouton--plein" type="button" data-av="note"><span class="bouton__nom">Modifier</span></button></div>`;
    };
    const etapeMerci = google => {
      titre('Avis envoyé', '');
      boite.innerHTML = `<div class="av-form"><div class="av-merci">${o.ko ? `<img src="${esc(o.ko('merci'))}" alt="" width="112" height="112">` : ''}<p class="av-gros">Merci${i.prenom ? ' ' + esc(i.prenom) : ''} !</p><p>${esc(prenom || 'Ton enseignant')} vient de recevoir ton avis.</p></div>${google ? `<div class="av-carte"><p class="av-question">Tu veux aussi aider sur Google ?</p><p class="av-texte">${E.txt ? 'Ton texte est copié quand tu touches le bouton, il reste à le coller.' : 'C’est facultatif.'}</p><a class="bouton bouton--discret bouton--plein" href="${esc(google)}" target="_blank" rel="noopener" data-av="google">${P('lien')}<span class="bouton__nom">Ouvrir Google</span></a></div>` : ''}${o.fini ? '<button class="bouton bouton--surface bouton--plein" type="button" data-av="fini"><span class="bouton__nom">Fermer</span></button>' : ''}</div>`;
    };
    const rate = e =>
      S.message({
        etat: 'erreur',
        titre: 'Pas envoyé',
        detail: (e && e.message) || 'Vérifie ta connexion, puis réessaie.'
      });
    boite.onclick = async ev => {
      const b = ev.target.closest('button, a');
      if (!b) return;
      if (b.dataset.v && b.closest('[data-av-note]')) {
        const avant = E.note >= 4;
        E.note = +b.dataset.v;
        noter(b, E.note);
        if (avant !== E.note >= 4) E.q.clear();
        boite.querySelector('[data-av-qualites]').innerHTML = qualites();
      } else if (b.dataset.avQ) {
        const k = b.dataset.avQ;
        E.q[E.q.has(k) ? 'delete' : 'add'](k);
        b.setAttribute('aria-pressed', E.q.has(k));
      } else if (b.dataset.av === 'note') etapeNote();
      else if (b.dataset.av === 'fini') o.fini();
      else if (b.dataset.av === 'google') {
        if (E.txt && navigator.clipboard) navigator.clipboard.writeText(E.txt).catch(() => {});
      } else if (b.dataset.av === 'envoyer')
        try {
          const r = await S.occupe(b, () =>
            o.envoyer({ note: E.note, texte: E.txt, q: [...E.q], montrer: E.montrer, photo: E.photo })
          );
          etapeMerci(r && r.google);
        } catch (e) {
          rate(e);
        }
      else if (b.dataset.av === 'retirer') {
        // deux touchers : le bouton dit ce qui va se passer avant de le faire
        if (!b.dataset.sur) {
          b.dataset.sur = 1;
          b.querySelector('.bouton__nom').textContent = 'Toucher encore pour retirer';
          return;
        }
        try {
          await S.occupe(b, () => o.retirer());
          titre('Avis retiré', '');
          boite.innerHTML = `<div class="av-form"><p class="av-texte">Ton avis n’est plus affiché et ta note ne compte plus.</p>${o.fini ? '<button class="bouton bouton--surface bouton--plein" type="button" data-av="fini"><span class="bouton__nom">Fermer</span></button>' : ''}</div>`;
        } catch (e) {
          rate(e);
        }
      }
    };
    boite.onsubmit = ev => {
      ev.preventDefault();
      if (!E.note) return S.message({ etat: 'erreur', titre: 'Touche une étoile, de une à cinq.' });
      E.txt = ev.target.texte.value.trim();
      etapeVoir();
      boite.scrollIntoView({ block: 'nearest' });
    };
    boite.onchange = ev => {
      if (!ev.target.matches('[data-av-montrer]')) return;
      E[ev.target.dataset.avMontrer] = ev.target.checked;
      boite.querySelector('.av-ticket').outerHTML = ticket(rendu(), prenom);
    };
    etapeNote();
  }

  /* le titre et le sous-titre d'un panneau suivent l'étape du formulaire */
  const titrer = d => (x, sous) => {
    const h = d.querySelector('.panneau__titre');
    let p = h.parentElement.querySelector('.t-petit');
    if (!p) h.after((p = Object.assign(document.createElement('p'), { className: 't-petit t-second' })));
    h.textContent = x;
    p.textContent = sous || '';
    p.hidden = !sous;
  };

  /* ---------- la démonstration : des élèves fictifs ---------- */
  const demo = coach => {
    const a = new Date().getFullYear(),
      m = n => {
        const d = new Date(a, new Date().getMonth() - n, 15);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      };
    const l = [
      {
        id: '1',
        p: 'Léa',
        n: 5,
        mois: m(0),
        s: 12,
        de: m(8),
        q: ['pedagogue', 'progres'],
        txt: 'Je monte au filet sans réfléchir. Je loupais toutes mes volées, on a travaillé une chose à la fois.'
      },
      {
        id: '2',
        p: 'Hugo',
        n: 5,
        mois: m(1),
        s: 31,
        de: m(20),
        q: ['pedagogue', 'ecoute', 'ambiance'],
        txt: 'Des séances qui bougent. Et un petit mot après chaque cours pour savoir quoi travailler.'
      },
      {
        id: '3',
        p: 'Zoé',
        n: 4,
        mois: m(1),
        s: 4,
        de: m(2),
        q: ['ambiance'],
        txt: 'Très bonne ambiance. J’aurais aimé un peu plus de matchs à la fin.',
        rep: 'Merci Zoé ! Bien noté : vingt minutes de matchs à la fin.'
      },
      { id: '4', p: 'Karim', n: 5, mois: m(2), s: 8, de: m(5), q: ['progres'], txt: 'J’ai enfin un vrai lob.' }
    ];
    return {
      n: 4,
      moyenne: 4.8,
      notes: [3, 1, 0, 0, 0],
      q: [
        ['pedagogue', 2],
        ['progres', 2],
        ['ambiance', 2],
        ['ecoute', 1]
      ],
      coach,
      prenom: String(coach || '').split(' ')[0],
      l
    };
  };

  window.AvisEleves = {
    QUALITES,
    MOTIFS,
    NOMS,
    etoiles,
    resume,
    ticket,
    tickets,
    citation,
    chiffres,
    bilan,
    rangee,
    regle,
    badge,
    noteur,
    noter,
    donner,
    titrer,
    demo
  };
})();
