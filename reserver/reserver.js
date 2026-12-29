/* Pages publiques de /Dojo (21/12/2026), écrites de zéro — maquettes Figma 52:927, 26:284, 52:994, 52:1040, 52:1148,
   52:1243, 52:1336, 52:1428, 52:1471. Aucun ancien code : le socle et ce fichier, qui parle à /api/public/resa/*.
   Les règles (créneaux libres, droits d'un pack, preuve de l'adresse, 24 h pour annuler) restent au serveur ; la page
   ne fait qu'afficher et envoyer. Sans adresse : démonstration (rien n'est envoyé). */
(function () {
  const S = window.Socle;
  /* L'adresse dit quoi ouvrir. Adresses publiques (celles des e-mails et des liens déjà partagés) :
     /r/<club>/<enseignant>, /reservation/<nom>[/<club>], /r/annuler?…, /i/<club>/<séance>/<jeton>, /i/annuler?…,
     /s/<club>/<séance>/<jeton> (une séance partagée), /s/annuler?…
     Elles deviennent les mêmes paramètres que reserver.html?c=&k=… */
  const q = new URLSearchParams(location.search);
  const morceaux = location.pathname.split('/').filter(Boolean).map(decoder);
  const PROPRE = /^(r|i|s|reservation)$/.test(morceaux[0] || '');
  const [genre, un, deux, trois] = PROPRE ? morceaux : [];
  if (genre === 'r' && un === 'annuler') q.set('annuler', '');
  else if (genre === 'i' && un === 'annuler') q.set('desinscrire', '');
  else if (genre === 's' && un === 'annuler') q.set('retrait', '');
  else if (genre === 'r' && !deux && /^(presence|compte|avis|stop)$/.test(un || '')) q.set('lien', un);
  else if (genre === 'r') {
    q.set('c', un || '');
    q.set('k', deux || '');
  } else if (genre === 'reservation') {
    q.set('n', un || '');
    if (deux) q.set('club', deux);
  } else if (genre === 'i') {
    q.set('c', un || '');
    q.set('p', deux || '');
    q.set('t', trois || '');
  } else if (genre === 's') {
    q.set('c', un || '');
    q.set('s', deux || '');
    q.set('t', trois || '');
  }
  function decoder(x) {
    try {
      return decodeURIComponent(x);
    } catch (e) {
      return x;
    }
  }
  /* l'adresse d'une page personnalisée, sous la même forme que celle qui est ouverte */
  const adressePerso = (nom, club) =>
    PROPRE
      ? `/reservation/${encodeURIComponent(nom)}${club ? '/' + encodeURIComponent(club) : ''}`
      : `${location.pathname}?n=${encodeURIComponent(nom)}${club ? '&club=' + encodeURIComponent(club) : ''}`;
  const $ = s => document.querySelector(s);
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const P = (n, c) => S.picto(n, c ? 'picto ' + c : 'picto');
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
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
  const maj = s =>
    String(s || '')
      .charAt(0)
      .toUpperCase() + String(s || '').slice(1);
  const iso = d =>
    d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dt = s => {
    const [a, m, j] = String(s).split('-').map(Number);
    return new Date(a, m - 1, j, 12);
  };
  const plus = (s, n) => {
    const d = dt(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const jourLong = s => `${maj(JOURS[dt(s).getDay()])} ${dt(s).getDate()} ${MOIS[dt(s).getMonth()]}`;
  const hTxt = m => `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  const durTxt = m => (m % 60 ? (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m} min`) : `${m / 60} h`);
  const euros = n => {
    const v = Math.round(+n * 100) / 100;
    return v.toLocaleString('fr-FR', { minimumFractionDigits: v % 1 ? 2 : 0 }) + ' €';
  };
  const initiales = n =>
    String(n || '?')
      .split(/\s+/)
      .slice(0, 2)
      .map(m => m[0] || '')
      .join('')
      .toUpperCase();
  const prenomDe = n => String(n || '').split(/\s+/)[0];

  async function appel(chemin, corps) {
    let r;
    try {
      r = await fetch('/api/public/resa/' + chemin, {
        method: corps ? 'POST' : 'GET',
        headers: corps ? { 'Content-Type': 'application/json' } : {},
        body: corps ? JSON.stringify(corps) : undefined,
        credentials: 'same-origin'
      });
    } catch (e) {
      throw new Error('Pas de connexion internet : réessaie dans un instant.');
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok)
      throw Object.assign(new Error(d.error || 'Une erreur est survenue : réessaie.'), {
        statut: r.status,
        pris: d.pris
      });
    return d;
  }

  /* ---------- l'état de la page ---------- */
  const E = {
    c: q.get('c') || '',
    k: q.get('k') || '',
    demo: false,
    fin: '', // premier jour pas encore demandé au serveur
    o: null, // { coach, club, photo, formules, packs, abos, jours }
    choix: null, // { type: f|p|a, id, nom, duree, max, ... }
    droit: null, // droit d'une formule déjà prise (Poser mes dates)
    jour: '',
    pris: [], // [{ d, t }]
    moi: null,
    fait: null,
    mois: '', // le mois affiché, « 2027-01 »
    filtre: {}, // les filtres des formules : { joueurs, duree, … }
    perdu: null, // l'horaire pris par quelqu'un d'autre pendant qu'on remplissait : { d, t, barre }
    pertes: new Set(), // « jour|minutes » refusés par le serveur : plus jamais proposés
    objectifs: new Set()
  };
  const mode = q.has('annuler')
    ? 'annuler'
    : q.has('retrait')
      ? 'retrait'
      : q.has('desinscrire')
        ? 'desinscrire'
        : q.has('lien')
          ? 'lien'
          : q.get('s')
            ? 'seance'
            : q.get('p')
              ? 'collectif'
              : 'resa';

  const M = window.Mouvements;

  /* ---------- briques ---------- */
  const entete = (titre, sous, retour, compte) => {
    $('#rs-entete').hidden = false;
    $('#rs-parcours').hidden = $('#rs-prof').hidden = true; // les écrans du parcours les remontrent
    $('#rs-entete').innerHTML =
      `${retour ? `<button class="bouton-picto" type="button" data-aller="${esc(retour)}" aria-label="Retour">${P('gauche')}</button>` : ''}<div class="entete__titres"><h1 class="entete__titre">${esc(
        titre
      )}</h1>${sous ? `<span class="entete__sous">${esc(sous)}</span>` : ''}</div>${compte ? boutonCompte() : ''}`;
  };
  /* en haut à droite : se connecter, ou ses formules si c'est déjà fait */
  const boutonCompte = () => {
    const m = E.moi,
      la = m && (m.verifie || m.connecte),
      nom = la ? prenomDe(m.nom || ((m.fiches || [])[0] || {}).nom) || 'Mon compte' : 'Se connecter';
    return `<button class="rs-compte" type="button" data-a="${la ? 'compte' : 'mesFormules'}" aria-label="${la ? 'Mon compte' : 'Se connecter'}">${P('joueur')}<span>${esc(nom)}</span></button>`;
  };
  /* deux colonnes sur iPad et ordinateur ; au téléphone, « haut » passe au-dessus et « bas » en dessous du contenu */
  const grille = (corps, haut, bas, balise = 'div') =>
    `<${balise} class="rs-grille"><div class="rs-corps">${corps}</div><div class="rs-cote">${haut ? `<div class="rs-haut">${haut}</div>` : ''}${bas || ''}</div></${balise.split(' ')[0]}>`;
  /* ---------- le parcours : le trait se remplit jusqu'à l'étape en cours ; sous chacune, ce qui est déjà choisi ----------
     Les étapes passées se touchent pour y revenir. Il reste dans la page d'un écran à l'autre. */
  let trajet = { cle: '', i: 0 };
  function parcours(cle, l, i) {
    const n = $('#rs-parcours'),
      neuf = trajet.cle !== cle || !n.firstChild,
      de = trajet.i;
    trajet = { cle, i, sens: neuf ? 0 : i - trajet.i };
    n.hidden = false;
    n.style.setProperty('--n', l.length);
    if (neuf) n.innerHTML = '<span class="rs-trait"><i></i></span><ol></ol>';
    const etapes = l
      .map(([picto, nom, choix, vers], j) => {
        const fait = j < i,
          dedans = `<span class="rs-stop__rond">${P(fait ? 'cocher' : picto)}</span><span class="rs-stop__nom">${esc(nom)}</span><span class="rs-stop__choix">${esc(fait || j === i ? choix || '' : '')}</span>`;
        return `<li class="rs-stop"${fait ? ' data-fait' : ''}${j === i ? ' aria-current="step"' : ''}>${fait && vers ? `<button type="button" data-aller="${vers}" aria-label="Revenir : ${esc(nom)}${choix ? ', ' + esc(choix) : ''}">${dedans}</button>` : `<span>${dedans}</span>`}</li>`;
      })
      .join('');
    S.accorder(n.querySelector('ol'), `<ol>${etapes}</ol>`);
    n.style.setProperty('--i', i);
    if (!neuf) M.etapes(n, de, i);
  }
  const dateDite = () => {
    const l = triees();
    return l.length ? (l.length > 1 ? `${l.length} dates` : `${jourPetit(l[0].d)}, ${hTxt(l[0].t)}`) : '';
  };
  const jourPetit = d => `${JOURS[dt(d).getDay()].slice(0, 3)}. ${dt(d).getDate()}`;
  /* réserver : formule, dates, coordonnées, billet ; poser les dates d'un achat : trois étapes */
  const parcoursResa = (i, x) => {
    const pack = x && x.type !== 'f';
    parcours(
      'resa',
      [
        ['joueur', 'Formule', x && (x.type === 'a' ? C.nomAbo(x).nom : x.nom), i < 3 && 'formule'],
        ['agenda', pack ? 'Dates' : 'Date', dateDite(), i < 3 && 'dates'],
        ['message', 'Toi', '', ''],
        ['balle', 'Réservé', '', '']
      ],
      i
    );
  };
  const parcoursDroit = i =>
    parcours(
      'droit',
      [
        ['joueur', 'Formule', E.droit ? E.droit.nom : '', i < 2 && 'mesFormules'],
        ['agenda', 'Dates', dateDite(), ''],
        ['balle', 'C’est posé', '', '']
      ],
      i
    );
  const parcoursConnexion = i =>
    parcours(
      'connexion',
      [
        ['message', 'E-mail', i ? E.adresse : '', 'connexion'],
        ['cadenas', 'Code', '', ''],
        ['balle', 'C’est bon', '', '']
      ],
      i
    );
  const champ = (nom, libelle, o = {}) =>
    `<label class="champ" data-nom="${nom}"><span class="champ__boite"><span class="champ__contenu">${
      o.long
        ? `<textarea class="champ__saisie" name="${nom}" placeholder=" " rows="3">${esc(o.valeur || '')}</textarea>`
        : `<input class="champ__saisie" name="${nom}" type="${o.type || 'text'}" placeholder=" "${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.mode ? ` inputmode="${o.mode}"` : ''} value="${esc(o.valeur || '')}">`
    }<span class="champ__nom">${esc(libelle)}</span></span><span class="champ__etat"></span></span><span class="champ__aide">${esc(o.aide || '')}</span></label>`;
  const bouton = (nom, picto, o = {}) =>
    `<button class="bouton${o.classe ? ' ' + o.classe : ''}" type="${o.type || 'button'}"${o.a ? ` data-a="${o.a}"` : ''}${o.v ? ` data-v="${esc(o.v)}"` : ''}>${
      picto ? P(picto) : ''
    }<span class="bouton__nom">${esc(nom)}</span></button>`;
  const action = c => `<div class="rs-action" data-hors-forme>${c}</div>`;
  const vide = (picto, titre, texte, plus) =>
    `<div class="rs-vide">${P(picto)}<p class="rs-titre">${esc(titre)}</p><p class="rs-texte">${esc(texte)}</p>${plus || ''}</div>`;
  const fait = (titre, texte) =>
    `<div class="rs-fait"><span class="rs-fait__rond">${P('cocher')}</span><h2 class="rs-titre">${esc(titre)}</h2><p class="rs-texte">${esc(texte)}</p></div>`;
  /* le même écran redessiné (un horaire touché) garde sa place et le bouton touché ; un nouvel écran part du haut */
  let dernierEcran = '';
  const CLES = ['jour', 'heure', 'formule', 'filtre', 'a', 'retirer', 'nvdate', 'nvtier'];
  /* nom : l'écran, quand il peut attendre le serveur ; le socle retient alors la place de ses blocs pour son squelette */
  /* connecté : trois endroits, toujours à portée (Figma 353:2) ; la pastille dit ce que l'enseignant a envoyé de neuf */
  const ONGLETS = [
    ['formule', 'Réserver'],
    ['seances', 'Mes séances'],
    ['suivi', 'Suivi']
  ];
  const onglets = () => {
    const n = $('#rs-onglets'),
      ici = etape === 'mesFormules' ? 'formule' : etape,
      i = ONGLETS.findIndex(o => o[0] === ici);
    n.hidden = !(mode === 'resa' && E.moi && E.moi.verifie && !E.changer && i >= 0 && !vueSuivi.dansFil());
    if (n.hidden) return;
    const neufs = vueSuivi.neufs();
    S.accorder(
      n,
      `<nav class="segments rs-onglets" id="rs-onglets" aria-label="Mon espace" style="--n:${ONGLETS.length};--i:${i}">${ONGLETS.map(
        ([v, nom]) =>
          `<button class="segment" type="button" data-aller="${v}"${v === ici ? ' aria-current="page"' : ''}>${nom}${v === 'suivi' && neufs ? `<span class="rs-pastille" aria-label="${neufs > 1 ? neufs + ' nouveautés' : '1 nouveauté'}">${neufs > 9 ? '9+' : neufs}</span>` : ''}</button>`
      ).join('')}</nav>`
    );
  };
  const page = (html, nom = '') => {
    delete $('.rs').dataset.attend;
    const p = $('#rs-page'),
      ecran = ($('.entete__titre') || {}).textContent || '',
      garde = !!ecran && ecran === dernierEcran,
      actif = garde && p.contains(document.activeElement) ? document.activeElement.dataset : null,
      cle = actif && CLES.find(k => actif[k]);
    dernierEcran = ecran;
    if (nom) p.dataset.ecran = nom;
    else delete p.dataset.ecran;
    if (!garde) {
      p.dataset.sens = trajet.sens < 0 ? 'recule' : 'avance';
      p.classList.remove('rs-page--entre');
      p.getBoundingClientRect();
      p.classList.add('rs-page--entre');
    }
    // le même écran : seul ce qui change est touché, rien ne clignote (un formulaire est refait : ses écouteurs aussi)
    if (garde && !/<form/.test(html + p.innerHTML))
      S.accorder(
        p,
        `<main class="rs-page" id="rs-page" tabindex="-1"${nom ? ` data-ecran="${nom}"` : ''}>${html}</main>`
      );
    else p.innerHTML = html;
    S.init(p);
    onglets();
    S.transitions.preparer(); // les mois d'à côté suivent ce qui vient de changer
    if (garde) {
      const vise =
        cle &&
        [...p.querySelectorAll(`[data-${cle}]`)].find(
          x => x.dataset[cle] === actif[cle] && (x.dataset.d || '') === (actif.d || '')
        );
      return void (vise || p).focus({ preventScroll: true });
    }
    p.focus({ preventScroll: true });
    scrollTo(0, 0);
  };
  /* l'attente a la forme de l'écran qui arrive, sans picto ni texte ; tout paraît d'un coup (data-attend, reserver.css) */
  const charge = (nom = '', sansBouton = false) => {
    page(
      S.squelette('choix') +
        (nom && !sansBouton
          ? `<div class="rs-action rs-action--attend" aria-hidden="true">${'<span class="os"></span>'.repeat(nom === 'lien-presence' ? 2 : 1)}</div>`
          : ''),
      nom
    );
    $('.rs').dataset.attend = '';
  };
  /* la page de réservation : le titre et les étapes sont connus d'avance ; l'affiche garde sa place, à la hauteur qu'elle
     avait la dernière fois sur cet appareil */
  const PLACE_AFFICHE = 'rs-affiche-2',
    rangeAffiche = () => [768, 1100].filter(x => innerWidth >= x).length;
  const lireAffiche = () => {
    try {
      return JSON.parse(localStorage.getItem(PLACE_AFFICHE)) || {};
    } catch (e) {
      return {};
    }
  };
  function chargeResa() {
    entete('Réserver un cours', '');
    $('#rs-entete').insertAdjacentHTML('beforeend', '<span class="rs-compte rs-compte--attend"></span>');
    const n = $('#rs-prof'),
      os = l => `<i class="rs-os" style="--l:${l}">&nbsp;</i>`,
      a = lireAffiche()[rangeAffiche()] || { gestes: 2, avis: 1 }; // sa hauteur, ses boutons et sa ligne d'avis la dernière fois
    S.accorder(
      n,
      `<section class="rs-prof rs-prof--attend" id="rs-prof" aria-hidden="true"${a.h ? ` style="height:${+a.h}px"` : ''}><div class="rs-prof__qui"><span class="rs-prof__role">${os('6rem')}</span><span class="rs-prof__nom">${os('10rem')}</span><span class="rs-prof__club">${os('8rem')}</span>${a.avis ? `<span class="rs-prof__avis">${os('7rem')}</span>` : ''}</div><div class="rs-prof__cote"><span class="avatar rs-avatar"></span>${a.gestes ? `<span class="rs-prof__gestes">${'<i class="rs-prof__geste"></i>'.repeat(Math.min(3, +a.gestes))}</span>` : ''}</div></section>`
    );
    parcoursResa(0, { type: 'f', nom: '\u00a0' }); // la ligne du choix garde sa hauteur
    charge('formule');
  }
  function retenirAffiche() {
    setTimeout(() => {
      const n = $('#rs-prof'),
        l = lireAffiche(),
        a = {
          h: n.offsetHeight,
          gestes: n.querySelectorAll('.rs-prof__geste').length,
          avis: n.querySelector('.rs-prof__avis') ? 1 : 0
        };
      if (n.hidden || n.matches('.rs-prof--attend') || JSON.stringify(l[rangeAffiche()]) === JSON.stringify(a)) return;
      try {
        localStorage.setItem(PLACE_AFFICHE, JSON.stringify({ ...l, [rangeAffiche()]: a }));
      } catch (e) {
        /* stockage plein ou interdit : la hauteur courante servira */
      }
    }, 900);
  }
  const erreurChamp = (f, nom, texte) => {
    const c = f.querySelector(`.champ[data-nom="${nom}"]`);
    if (c) {
      S.erreur(c, texte);
      (c.querySelector('input,textarea') || {}).focus?.();
    } else S.message({ etat: 'erreur', titre: texte });
  };

  /* ---------- démonstration ---------- */
  function demo() {
    const auj = iso(new Date());
    return {
      coach: 'Marc Lemoine',
      club: 'Tennis Club des Pins',
      photo: false,
      prof: {
        dip: 'Diplôme d’État',
        since: '2019',
        sports: 'Padel, Tennis',
        bio: 'Des séances qui bougent, une chose à la fois, du débutant au compétiteur.',
        tel: '06 00 00 00 00',
        mail: 'marc@exemple.invalid'
      },
      formules: [
        { id: 'f1', nom: 'Cours individuel 1 h', joueurs: 1, duree: 60, prix: 35, par: 'seance' },
        { id: 'f2', nom: 'Cours individuel 1 h 30', joueurs: 1, duree: 90, prix: 50, par: 'seance' },
        { id: 'f3', nom: 'Cours à deux', joueurs: 2, duree: 60, prix: 25, par: 'personne' },
        { id: 'f4', nom: 'Collectif à 3', joueurs: 3, duree: 60, prix: 20, par: 'personne' },
        { id: 'f5', nom: 'Collectif à 4', joueurs: 4, duree: 60, prix: 16, par: 'personne' }
      ],
      packs: [
        { id: 'p1', nom: 'Pack 5 séances', formule: 'f1', seances: 5, prix: 160, duree: 60, validite: 3 },
        { id: 'p2', nom: 'Pack 10 séances', formule: 'f1', seances: 10, prix: 300, duree: 60, validite: 6 }
      ],
      abos: [
        {
          id: 'a1',
          nom: 'Saison · 6 mois',
          formule: 'f3',
          periode: 'mois',
          engagement: 6,
          prix: 90,
          parMois: 4,
          duree: 60
        },
        {
          id: 'a2',
          nom: 'Saison · 12 mois',
          formule: 'f3',
          periode: 'mois',
          engagement: 12,
          prix: 80,
          parMois: 4,
          duree: 60
        }
      ],
      jours: Array.from({ length: 84 }, (_, i) => {
        const d = plus(auj, i),
          w = dt(d).getDay();
        return {
          d,
          libres:
            w === 0
              ? []
              : w === 6
                ? [{ du: 540, au: 720 }]
                : [
                    { du: 540, au: 660 },
                    { du: 1020, au: 1200 }
                  ]
        };
      })
    };
  }

  /* ---------- réservation : chargement ---------- */
  const PAS = 28; // quatre semaines à la fois, quatre fois au plus
  const encore = () => !E.demo && E.fin && E.fin < plus(iso(new Date()), PAS * 4);
  async function suite() {
    const r = await appel(`creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${E.fin}&n=${PAS}`);
    const connus = new Set(E.o.jours.map(j => j.d));
    const neufs = (r.jours || []).filter(j => !connus.has(j.d));
    E.o.jours = E.o.jours.concat(neufs);
    E.fin = plus(E.fin, PAS);
    return neufs;
  }
  const boutonSuite = () =>
    encore()
      ? bouton('Voir les 4 semaines suivantes', 'droite', { classe: 'bouton--discret rs-large', a: 'suite' })
      : '';
  async function demarrerResa() {
    chargeResa();
    try {
      if (!E.c && q.get('n')) {
        const r = await appel(
          'nom?n=' +
            encodeURIComponent(q.get('n')) +
            (q.get('club') ? '&club=' + encodeURIComponent(q.get('club')) : '')
        );
        if (r.redirect)
          return location.replace(
            adressePerso(decoder(r.redirect.split('/')[2] || ''), decoder(r.redirect.split('/')[3] || '')) +
              location.hash
          );
        if (r.ferme) return ferme();
        if (r.clubs) return choixClub(r.clubs);
        E.c = r.c;
        E.k = r.k;
      }
      if (!E.c) {
        E.demo = true;
        E.o = demo();
        E.avis = window.AvisEleves.demo(E.o.coach);
      } else {
        const avis = relireAvis();
        E.o = await appel(
          `creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${iso(new Date())}&n=${PAS}`
        );
        E.fin = plus(iso(new Date()), PAS);
        await Promise.all([relireMoi(), avis]);
        reprendreChoix();
      }
    } catch (e) {
      entete('Réserver un cours', '');
      return page(vide('attention', 'Page indisponible', e.message));
    }
    dessiner();
  }
  const ferme = () => {
    entete('Réserver un cours', '');
    page(
      vide(
        'cadenas',
        'Page fermée',
        'Cet enseignant ne prend pas de réservation en ligne pour l’instant. Contacte-le directement.'
      )
    );
  };
  const choixClub = l => {
    entete('Réserver un cours', 'Choisis le club');
    page(
      `<div class="liste">${l
        .map(
          c =>
            `<a class="ligne" href="${esc(adressePerso(q.get('n'), c.slug))}"><span class="avatar">${esc(initiales(c.nom))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(
              c.nom
            )}</span></span>${P('droite', 'ligne__chevron')}</a>`
        )
        .join('')}</div>`
    );
  };

  /* offres proposées : formules, packs, abonnements */
  const C = window.Cours;
  const offres = () => {
    const o = E.o;
    return [
      ...(o.formules || []).map(f => ({
        type: 'f',
        id: f.id,
        nom: f.nom,
        duree: f.duree,
        max: 1,
        joueurs: f.joueurs,
        prix: C.prix(f)
      })),
      ...(o.packs || []).map(p => ({
        type: 'p',
        id: p.id,
        nom: p.nom,
        duree: p.duree,
        max: +p.seances || 1,
        stage: !!p.stage,
        prix: euros(p.prix)
      })),
      ...(o.abos || []).map(a => ({
        type: 'a',
        id: a.id,
        nom: a.nom,
        duree: a.duree,
        max: Math.max(1, +a.parMois || 4),
        prix: `${euros(a.prix)} ${C.parPeriode(a)}`
      }))
    ];
  };
  const photo = () =>
    `<span class="avatar rs-avatar">${
      E.o.photo
        ? `<img src="/api/public/resa/photo?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}" alt="">`
        : esc(initiales(E.o.coach))
    }</span>`;
  const resume = (x, plus = '', lien = '') =>
    `<div class="rs-resume"><span class="ligne__textes"><span class="rs-resume__titre">${esc(x.nom)}</span><span class="rs-resume__detail">${plus || `${esc(durTxt(x.duree || 60))} avec ${esc(prenomDe(E.o.coach))}`}</span></span>${x.prix ? `<span class="rs-resume__prix">${esc(x.prix)}</span>` : ''}${lien ? `<button class="rs-resume__lien" type="button" data-aller="${lien}">Changer</button>` : ''}</div>`;

  /* ---------- semaines ---------- */
  const lundi = d => plus(d, -((dt(d).getDay() + 6) % 7));
  const duJour = d => E.o.jours.find(j => j.d === d);
  const libresLe = (d, x) => {
    const j = duJour(d);
    return j && permis(d) ? creneaux(j, x.duree).filter(t => !E.pertes.has(d + '|' + t)) : [];
  };
  const parSemaine = () => (E.droit ? E.droit.t === 'abo' : E.choix.type === 'a');
  /* ce que le droit de l'élève autorise déjà : sa date de fin, une séance par semaine */
  const permis = d =>
    !E.droit ||
    ((!E.droit.fin || d <= E.droit.fin) &&
      (E.droit.t !== 'abo' ||
        (d >= E.droit.semaines.du && d <= E.droit.semaines.au && !(E.droit.semaines.prises || []).includes(lundi(d)))));
  const dernier = () => (E.o.jours.length ? E.o.jours[E.o.jours.length - 1].d : iso(new Date()));
  const maxDates = () => (E.droit ? E.droit.reste : E.choix.max || 1);
  const triees = () => E.pris.slice().sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);

  /* ---------- étapes ---------- */
  let ouverte = ''; // la carte déjà ouverte : son terrain ne se rejoue pas à chaque toucher
  const ETAPES = {
    formule() {
      const o = E.o,
        l = offres();
      entete('Réserver un cours', '', '', true);
      afficheProf();
      if (!l.length)
        return page(
          vide('cours', 'Aucune formule en ligne', `${prenomDe(o.coach)} n’a pas encore mis de formule en ligne.`)
        );
      if (!E.choix) E.choix = l[0];
      const sorte = E.choix.type,
        listes = { f: o.formules, p: o.packs, a: o.abos },
        tri = C.filtrer(
          listes[sorte],
          o.formules,
          E.filtre,
          (k, v) => `data-filtre="${k}" data-v="${esc(v)}"`,
          E.filtre.plus
        );
      // le choix suit les filtres : jamais une formule retenue qu'on ne voit plus
      if (!tri.l.some(y => y.id === E.choix.id)) E.choix = l.find(y => y.type === sorte && y.id === tri.l[0].id);
      parcoursResa(0, E.choix);
      const x = E.choix,
        attr = (type, id) => `data-formule="${type}:${esc(id)}"`,
        fam = x.type + (x.type === 'f' ? Math.min(3, +x.joueurs || 1) : ''),
        neuve = fam !== ouverte;
      ouverte = fam;
      page(
        grille(
          `${C.onglets(
            ['f', 'p', 'a'].filter(t => l.some(y => y.type === t)),
            x.type,
            t => `data-formule="${t}:${esc(l.find(y => y.type === t).id)}"`
          )}${tri.html}${
            x.type === 'f'
              ? C.formules(tri.l, x.id, attr, neuve)
              : x.type === 'p'
                ? C.packs(tri.l, o.formules, x.id, attr)
                : C.abos(tri.l, x.id, attr, o.formules)
          }${lesAvis()}`,
          `${E.demo ? bandeauDemo() : ''}${carteClient()}`,
          `<div class="rs-grand">${resume(x)}</div>${action(
            bouton(
              `${x.type === 'f' ? 'Choisir ma date' : x.type === 'p' ? 'Poser mes dates' : 'Choisir mon jour'}, ${x.prix}`,
              '',
              { classe: 'bouton--principal', a: 'versDates' }
            )
          )}`
        ),
        'formule'
      );
    },
    dates() {
      const o = E.o,
        x = E.droit || E.choix,
        max = maxDates(),
        multi = !!E.droit || max > 1,
        n = E.pris.length;
      const ouverts = o.jours.filter(j => libresLe(j.d, x).length);
      if (E.jour && !libresLe(E.jour, x).length && !(E.perdu && E.perdu.barre)) E.jour = '';
      if (!E.mois) E.mois = (E.jour || (ouverts[0] || {}).d || iso(new Date())).slice(0, 7);
      completer();
      entete(
        multi ? 'Mes dates' : 'Ma date',
        E.droit ? E.droit.nom : `Avec ${prenomDe(o.coach)}`,
        E.droit ? 'mesFormules' : 'formule',
        !E.droit
      );
      if (E.droit) parcoursDroit(1);
      else parcoursResa(1, x);
      if (!ouverts.length)
        return page(
          `${E.droit ? '' : resume(x, '', 'formule')}${vide(
            'agenda',
            'Aucun créneau libre',
            'Reviens dans quelques jours : de nouveaux créneaux s’ouvrent chaque semaine.',
            boutonSuite()
          )}`
        );
      const premier = E.pris[0],
        total = E.droit ? E.droit.total || 0 : max,
        faits = E.droit ? Math.max(0, total - E.droit.reste) : 0,
        encart = multi ? invite(x, max, faits) : '';
      const frappes = n > (E.frappes || 0);
      E.frappes = n;
      page(
        grille(
          `<div class="rs-dates"><div class="rs-dates__jour">${calendrier(x)}${encart}</div>${heuresDuJour(x, ouverts)}</div>`,
          multi
            ? `<div class="rs-resume rs-resume--pack"><span class="rs-resume__titre">${esc(x.nom)}</span><span class="rs-resume__detail" aria-live="polite">${total ? `${faits + n} sur ${total}` : `${n} ${n > 1 ? 'dates choisies' : 'date choisie'}`}</span>${total ? C.ronds(total, faits, n) : ''}${E.droit ? '' : '<button class="rs-resume__lien" type="button" data-aller="formule">Changer de formule</button>'}</div>`
            : resume(x, '', 'formule'),
          `${
            multi && n
              ? `<h2 class="rs-section">Tes dates</h2><div class="liste">${triees()
                  .map(
                    p =>
                      `<button class="ligne" type="button" data-retirer="${p.d}|${p.t}" aria-label="Retirer ${esc(jourLong(p.d))} à ${hTxt(p.t)}"><span class="avatar rs-avatar">${dt(p.d).getDate()}</span><span class="ligne__textes"><span class="ligne__titre">${esc(
                        jourLong(p.d)
                      )}</span><span class="ligne__detail">${hTxt(p.t)}</span></span>${P('fermer', 'ligne__chevron')}</button>`
                  )
                  .join(
                    ''
                  )}</div>${max > n ? '<p class="rs-texte rs-petit">Tu poseras les autres plus tard si tu préfères.</p>' : ''}`
              : `<p class="rs-texte rs-petit">Annulation gratuite jusqu’à 24 h avant le cours.</p>`
          }${action(
            bouton(
              !n
                ? multi
                  ? 'Choisis tes dates'
                  : 'Choisis un horaire'
                : multi
                  ? E.droit
                    ? `Réserver ${n} ${n > 1 ? 'séances' : 'séance'}`
                    : `Continuer avec ${n} ${n > 1 ? 'dates' : 'date'}`
                  : `Choisir ${JOURS[dt(premier.d).getDay()]} à ${hTxt(premier.t)}`,
              '',
              { classe: 'bouton--principal', a: n ? (E.droit ? 'poser' : 'versInfos') : '' }
            )
          )}`
        )
      );
      const b = $('.rs-action .bouton');
      if (b && !n) b.disabled = true;
      if (frappes)
        $('#rs-page')
          .querySelectorAll('.co-rond[data-neuf]')
          .forEach((r, i, l) => i === l.length - 1 && r.setAttribute('data-frappe', ''));
    },
    infos() {
      const x = E.choix,
        o = E.o,
        f = (E.moi && E.moi.fiches) || [],
        f0 = f[0] || {};
      const [pre, ...reste] = String(f0.nom || (E.moi && E.moi.nom) || '').split(' ');
      const t = triees(),
        quand =
          t.length === 1
            ? `${jourLong(t[0].d)} à ${hTxt(t[0].t)}`
            : `${t.length} séances, dès le ${jourLong(t[0].d).toLowerCase()}`;
      entete('Mes coordonnées', `Avec ${prenomDe(o.coach)}`, 'dates', true);
      parcoursResa(2, x);
      const tete = resume(x, esc(quand), 'dates');
      const choixFiche =
          f.length > 1
            ? `<label class="champ"><span class="champ__boite"><span class="champ__contenu"><select class="champ__saisie" name="fiche">${f
                .map(y => `<option value="${esc(y.id)}">${esc(y.nom)}</option>`)
                .join('')}</select><span class="champ__nom">Pour qui</span></span></span></label>`
            : '',
        puces = `<div class="rs-puces">${['Débuter', 'Volée', 'Service', 'Tactique', 'Préparer un tournoi', 'Reprendre']
          .map(
            b =>
              `<button class="rs-puce" type="button" data-objectif="${b}" aria-pressed="${E.objectifs.has(b)}">${b}</button>`
          )
          .join('')}</div>`,
        regler = `Tu règles avec ${esc(prenomDe(o.coach))}, rien n’est débité ici.`;
      /* connecté : on sait déjà qui réserve, il ne reste qu'à valider (et à remplir ce qui manquerait) */
      if (E.moi && E.moi.connecte && E.moi.email && !E.formulaire) {
        const nom = reste.join(' '),
          tel = String(f0.tel || '').replace(/\D/g, '').length >= 6 ? f0.tel : '',
          cache = (n, v) => `<input type="hidden" name="${n}" value="${esc(v)}">`,
          manque = `${pre && nom ? cache('prenom', pre) + cache('nom', nom) : `<div class="rs-deux">${champ('prenom', 'Prénom', { auto: 'given-name', valeur: pre })}${champ('nom', 'Nom', { auto: 'family-name', valeur: nom })}</div>`}${cache('email', E.moi.email)}${
            tel ? cache('tel', tel) : champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel' })
          }`;
        page(
          grille(
            `<div class="rs-carte rs-membre"><p class="rs-titre rs-gauche">Salut ${esc(prenomDe(E.moi.nom || f0.nom) || 'toi')}</p><p class="rs-texte">Ta confirmation arrive à ${esc(E.moi.email)}.</p></div>${choixFiche}${manque}<fieldset class="rs-objectif"><legend class="rs-section">Ton objectif (facultatif)</legend>${puces}</fieldset>${bouton('Modifier mes informations', '', { classe: 'bouton--discret rs-large', a: 'formulaire' })}`,
            tete,
            `${action(bouton('Valider ma réservation', '', { classe: 'bouton--principal', type: 'submit' }))}<p class="rs-texte rs-petit rs-centre">${regler} En validant, tu acceptes que ${esc(
              prenomDe(o.coach)
            )} garde tes informations pour tes cours, et l’annulation jusqu’à 24 h avant.</p>`,
            'form id="f" data-connu novalidate'
          )
        );
        return $('#f').addEventListener('submit', reserver);
      }
      page(
        grille(
          `${
            !E.demo && !(E.moi && E.moi.connecte)
              ? `<a class="ligne rs-repeter" href="/connexion?retour=${encodeURIComponent(location.pathname + location.search)}" data-garder>${P('joueur')}<span class="ligne__textes"><span class="ligne__titre">Membre du club ?</span><span class="ligne__detail">Connecte-toi, tout se remplit seul.</span></span>${P('droite', 'ligne__chevron')}</a>`
              : ''
          }${choixFiche}<div class="rs-deux">${champ('prenom', 'Prénom', { auto: 'given-name', valeur: pre })}${champ('nom', 'Nom', { auto: 'family-name', valeur: reste.join(' ') })}</div>${champ(
            'email',
            'E-mail',
            {
              type: 'email',
              auto: 'email',
              mode: 'email',
              valeur: (E.moi && E.moi.verifie && E.moi.email) || '',
              aide: 'Le lien pour annuler arrive à cette adresse.'
            }
          )}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel', valeur: f0.tel || '' })}<fieldset class="rs-objectif"><legend class="rs-section">Ton objectif</legend>${puces}</fieldset>${champ(
            'objectif',
            `Un mot pour ${prenomDe(o.coach)} (facultatif)`,
            {
              long: true,
              aide: 'Ton niveau, une blessure à signaler…'
            }
          )}<input type="text" name="site" tabindex="-1" autocomplete="off" class="rs-cache" aria-hidden="true"><label class="case"><input type="checkbox" name="accord">J’accepte que ${esc(
            prenomDe(o.coach)
          )} garde ces informations pour mes cours, et l’annulation jusqu’à 24 h avant.</label>`,
          tete,
          `${action(bouton('Réserver', '', { classe: 'bouton--principal', type: 'submit' }))}<p class="rs-texte rs-petit rs-centre">${regler}</p>`,
          'form id="f" novalidate'
        )
      );
      $('#f').addEventListener('submit', reserver);
    },
    reserve() {
      const r = E.fait,
        o = E.o,
        x = E.choix,
        plusieurs = r.cours.length > 1,
        premier = r.cours[0],
        court = d =>
          `${JOURS[dt(d).getDay()]} ${dt(d).getDate()} ${['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'][dt(d).getMonth()]}`;
      entete('C’est réservé', 'À bientôt sur le terrain');
      parcoursResa(3, x);
      page(
        grille(
          `<article class="rs-billet"><div class="rs-billet__haut"><div class="rs-billet__ligne"><span>${esc(x.nom)}</span><span class="rs-billet__tampon">Réservé</span></div><p class="rs-billet__date">${esc(plusieurs ? `${r.cours.length} séances` : court(premier.d))}</p>${
            plusieurs
              ? `<ul class="rs-billet__dates">${r.cours.map(c => `<li><span>${esc(maj(court(c.d)))}</span><span>${hTxt(c.t)}</span></li>`).join('')}</ul>`
              : `<p class="rs-billet__heure">${hTxt(premier.t)} <small>${esc(durTxt(x.duree || 60))}</small></p>`
          }</div><div class="rs-billet__bas">${photo()}<span class="ligne__textes"><span class="ligne__titre">${esc(o.coach)}</span><span class="rs-billet__detail">${esc(o.club)}</span></span><span class="rs-billet__prix">${esc(x.prix || '')}</span></div></article>`,
          '',
          `<img class="rs-billet__ko" src="${$('#rs-ko').href}" alt="" width="160" height="160"><p class="rs-texte rs-petit rs-centre">${
            E.demo
              ? 'Démonstration : rien n’a été envoyé.'
              : `Confirmation envoyée à ${esc(r.mail)}, avec le lien pour annuler${plusieurs ? ' chaque séance' : ''}.`
          }</p>
        <div class="rs-deux">${bouton('Agenda', 'agenda', { classe: 'bouton--surface', a: 'agenda' })}${bouton('Partager', 'partager', { classe: 'bouton--surface', a: 'partager' })}</div>${
          o.buvette && !(E.moi && E.moi.membre)
            ? `<div class="rs-carte"><p class="rs-carte__titre">Ton club est dans /Buvette</p><p class="rs-carte__sous">Tes cours, l’agenda et les joueurs du club au même endroit.</p><a class="bouton bouton--surface" href="${esc(o.buvette)}#/rejoindre"><span class="bouton__nom">Rejoindre ${esc(o.club)}</span></a></div>`
            : ''
        }${bouton('Réserver une autre date', 'plus', { classe: 'bouton--discret rs-large', a: 'autre' })}`
        )
      );
    }
  };
  /* ---------- le calendrier : un mois à la fois, le jour d'abord, puis ses heures par moment de la journée ---------- */
  const moisPlus = (m, n) => {
    const [a, b] = m.split('-').map(Number);
    return iso(new Date(a, b - 1 + n, 1, 12)).slice(0, 7);
  };
  const finMois = m => plus(moisPlus(m, 1) + '-01', -1);
  /* le mois affiché n'est pas encore tout lu : la suite arrive d'elle-même, le mois se complète sous les yeux */
  let lecture = false;
  async function completer() {
    if (lecture || !encore() || E.fin > finMois(moisPlus(E.mois, 1))) return;
    lecture = true;
    const ouvert = () => E.o.jours.find(j => libresLe(j.d, E.droit || E.choix).length),
      vide = !ouvert();
    try {
      await suite();
      // rien n'était libre jusque-là : on ouvre au premier mois qui a un horaire
      if (vide && ouvert()) E.mois = ouvert().d.slice(0, 7);
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    } finally {
      lecture = false;
    }
    if (etape === 'dates') M.mois(dessiner);
  }
  /* le mois d'à côté, prêt derrière le bord (et lu d'avance : completer) */
  S.transitions.voisines(n => {
    const g = $('#rs-page [data-genre="dates"]');
    if (!g) return '';
    const garde = E.mois;
    E.mois = moisPlus(garde, n);
    try {
      return calendrier(E.droit || E.choix);
    } finally {
      E.mois = garde;
    }
  });
  const fleche = n =>
    `<button class="bouton-picto bouton-picto--plat" type="button" data-a="mois" data-v="${n}" data-pas="${n}" aria-label="Mois ${n < 0 ? 'd’avant' : 'd’après'}"${
      (n < 0 ? E.mois > iso(new Date()).slice(0, 7) : finMois(E.mois) < dernier() || encore()) ? '' : ' disabled'
    }>${P(n < 0 ? 'gauche' : 'droite')}</button>`;
  function calendrier(x) {
    const un = E.mois + '-01',
      [a, m] = E.mois.split('-').map(Number),
      auj = iso(new Date()),
      nb = +finMois(E.mois).slice(8),
      attend = encore() && E.fin <= finMois(E.mois);
    return `<section class="rs-carte rs-cal" aria-label="Choisis un jour"${attend ? ' aria-busy="true"' : ''}><div class="rs-cal__tete">${fleche(-1)}<h2 class="rs-cal__titre" aria-live="polite">${maj(MOIS[m - 1])} ${a}</h2>${fleche(1)}</div><div class="rs-cal__grille" data-periode="${E.mois}" data-genre="dates">${[1, 2, 3, 4, 5, 6, 0].map(j => `<span class="rs-cal__nom" aria-hidden="true">${JOURS[j].slice(0, 3)}</span>`).join('')}${Array.from(
      { length: nb },
      (_, i) => {
        const d = plus(un, i),
          k = libresLe(d, x).length,
          pris = E.pris.filter(p => p.d === d).length,
          lu = d < auj || !attend || d < E.fin;
        return `<button class="rs-cal__jour" type="button" data-jour="${d}"${i ? '' : ` style="grid-column-start:${((dt(un).getDay() + 6) % 7) + 1}"`} aria-pressed="${d === E.jour}"${d === auj ? ' aria-current="date"' : ''}${k ? '' : ' disabled'}${lu ? '' : ' data-attend'}${pris ? ' data-pris' : ''} aria-label="${esc(jourLong(d))}, ${
          k ? `${k} ${k > 1 ? 'horaires libres' : 'horaire libre'}` : lu ? 'rien de libre' : 'on regarde'
        }${pris ? ', date choisie' : ''}">${i + 1}</button>`;
      }
    ).join('')}</div></section>`;
  }
  const MOMENTS = [
    ['Matin', t => t < 720],
    ['Midi', t => t >= 720 && t < 840],
    ['Après-midi', t => t >= 840 && t < 1080],
    ['Soir', t => t >= 1080]
  ];
  /* l'horaire libre le plus proche de celui qu'on vient de perdre */
  const proches = (l, t) => l.reduce((a, b) => (a == null || Math.abs(b - t) <= Math.abs(a - t) ? b : a), null);
  const heure = (d, t, plus) =>
    `<button class="rs-heure" type="button" data-heure="${t}" data-d="${d}" aria-pressed="${E.pris.some(p => p.d === d && p.t === t)}"${plus || ''}>${hTxt(t)}</button>`;
  function heuresDuJour(x, ouverts) {
    if (!E.jour) {
      const j = ouverts.find(y => y.d.slice(0, 7) === E.mois),
        p = j || ouverts.find(y => y.d.slice(0, 7) > E.mois);
      return `<section class="rs-horaires"><h2 class="rs-section">Choisis un jour</h2><p class="rs-texte">${j ? 'Les jours en évidence ont des horaires libres.' : 'Rien de libre ce mois-ci.'}</p>${p ? `<button class="ligne rs-repeter" type="button" data-jour="${p.d}">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">${esc(jourLong(p.d))}</span><span class="ligne__detail">${j ? 'Premier jour libre du mois' : 'Prochain jour libre'}</span></span>${P('droite', 'ligne__chevron')}</button>` : ''}</section>`;
    }
    const libres = libresLe(E.jour, x),
      p = E.perdu && E.perdu.d === E.jour ? E.perdu : null,
      proche = p && proches(libres, p.t),
      hs = p && p.barre ? [...libres, p.t].sort((a, b) => a - b) : libres;
    return `<section class="rs-horaires" id="rs-horaires"><h2 class="rs-section">${esc(jourLong(E.jour))}</h2>${
      p
        ? `<p class="rs-perdu" role="status">${hTxt(p.t)} vient d’être pris.${proche == null ? '' : ` ${hTxt(proche)} est libre.`}</p>`
        : ''
    }${MOMENTS.map(([nom, ok]) => {
      const l = hs.filter(ok);
      return l.length
        ? `<div class="rs-moment"><h3 class="rs-moment__nom">${nom}</h3><div class="rs-heures">${l.map(t => heure(E.jour, t, p && (p.barre && t === p.t ? ' data-perdu disabled' : !p.barre && t === proche ? ' data-proche' : ''))).join('')}</div></div>`
        : '';
    }).join('')}</section>`;
  }
  /* plusieurs séances à poser : sous le calendrier, ce qui est fait et le geste suivant */
  function invite(x, max, faits) {
    const n = E.pris.length,
      reste = max - n,
      p = triees()[n - 1],
      stage = E.droit ? E.droit.t === 'stage' : x.stage,
      rang = faits + n + 1,
      la = `la ${rang === 1 ? '1re' : rang + 'e'} séance`,
      choisir = E.jour && !E.pris.some(y => y.d === E.jour), // un jour est ouvert, il manque son heure
      autre = parSemaine() && n ? 'un jour d’une autre semaine' : n ? 'un autre jour' : 'un jour';
    const titre = !reste
        ? max > 1
          ? `Tes ${max} séances sont posées`
          : 'Ta séance est posée'
        : choisir
          ? `Choisis l’heure de ${la}`
          : n
            ? `${n} ${n > 1 ? 'séances posées' : 'séance posée'}, encore ${reste}`
            : max > 1
              ? `${max} séances à poser`
              : 'Une séance à poser',
      detail = !reste
        ? 'Tu peux encore en retirer une, ou continuer.'
        : choisir
          ? jourLong(E.jour)
          : `Touche ${autre} dans le calendrier pour poser ${la}.`;
    return `<div class="rs-invite" role="status"${reste ? '' : ' data-fini'}><span class="rs-invite__rond">${reste ? rang : P('cocher')}</span><span class="ligne__textes"><span class="rs-invite__titre">${esc(titre)}</span><span class="rs-invite__detail">${esc(detail)}</span></span>${
      n && reste && !stage
        ? `<button class="rs-invite__geste" type="button" data-a="repeter">${P('recharger')}<span>${esc(`${reste > 1 ? `Poser les ${reste} autres` : 'Poser la dernière'} chaque ${JOURS[dt(p.d).getDay()]} à ${hTxt(p.t)}`)}</span></button>`
        : ''
    }</div>`;
  }
  /* une séance posée, il en reste : le calendrier revient à l'écran, avec l'invitation dessous */
  const montrerCalendrier = () => {
    const c = $('.rs-dates__jour');
    if (c && c.getBoundingClientRect().top < 0)
      c.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
  };
  /* au téléphone, les heures sont sous le calendrier : elles viennent à l'écran dès que le jour est choisi */
  const montrerHeures = () => {
    const h = $('#rs-horaires');
    if (h && h.getBoundingClientRect().top > innerHeight * 0.5)
      h.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
  };
  /* ---------- l'enseignant, en affiche tout en haut (Figma 254:2, B) ; la toucher ouvre sa fiche ---------- */
  const avisDonnes = () => (E.avis && E.avis.n ? E.avis : null);
  const nbAvis = d => `${d.n} avis`;
  const joindre = p =>
    [
      p.tel && ['telephone', p.tel, 'tel:' + p.tel.replace(/[^\d+]/g, ''), 'Appeler'],
      p.mail && ['message', p.mail, 'mailto:' + encodeURIComponent(p.mail).replace('%40', '@'), 'Écrire']
    ].filter(Boolean);
  function afficheProf() {
    const n = $('#rs-prof'),
      o = E.o,
      p = o.prof || {},
      d = avisDonnes(),
      plus = d || p.dip || p.since || p.sports || p.bio || p.tel || p.mail,
      dit = `<span class="rs-prof__role">Ton enseignant</span><span class="rs-prof__nom">${esc(o.coach)}</span><span class="rs-prof__club">${esc(o.club)}</span>${d ? `<span class="rs-prof__avis">${window.AvisEleves.etoiles(d.moyenne)}<b>${nbAvis(d)}</b></span>` : ''}`;
    S.accorder(
      n,
      `<section class="rs-prof" id="rs-prof" aria-label="Ton enseignant">${plus ? `<button class="rs-prof__qui" type="button" data-a="ficheProf" aria-haspopup="dialog">${dit}</button>` : `<div class="rs-prof__qui">${dit}</div>`}<div class="rs-prof__cote">${photo()}${
        joindre(p).length
          ? `<span class="rs-prof__gestes">${joindre(p)
              .map(
                ([picto, x, lien, nom]) =>
                  `<a class="rs-prof__geste" href="${esc(lien)}" aria-label="${nom} : ${esc(x)}">${P(picto)}</a>`
              )
              .join('')}</span>`
          : ''
      }</div></section>`
    );
    retenirAffiche();
  }
  function ficheProf() {
    const o = E.o,
      p = o.prof || {},
      d = avisDonnes(),
      phrase = [p.dip, /^\d{4}$/.test(p.since || '') ? `${p.dip ? 'enseigne' : 'Enseigne'} depuis ${p.since}` : '']
        .filter(Boolean)
        .join(', '),
      sports = String(p.sports || '')
        .split(/[,;/]/)
        .map(x => x.trim())
        .filter(Boolean)
        .slice(0, 6);
    panneau(
      o.coach,
      `<div class="rs-fiche"><div class="rs-fiche__qui">${photo()}<span class="ligne__textes"><span class="ligne__titre">${esc(o.club)}</span>${phrase ? `<span class="ligne__detail">${esc(phrase)}</span>` : ''}</span></div>${
        sports.length
          ? `<p class="rs-fiche__sports">${sports.map(x => `<span>${esc(maj(x))}</span>`).join('')}</p>`
          : ''
      }${p.bio ? `<p class="rs-texte rs-fiche__bio">${esc(p.bio)}</p>` : ''}${
        d
          ? `<button class="rs-fiche__avis" type="button" data-a="lireAvis"><b>${d.moyenne.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b><span class="ligne__textes">${window.AvisEleves.etoiles(d.moyenne)}<span>Lire les ${nbAvis(d)}</span></span>${P('droite')}</button>`
          : ''
      }${
        joindre(p).length
          ? `<div class="liste">${joindre(p)
              .map(
                ([picto, x, lien, nom]) =>
                  `<a class="ligne" href="${esc(lien)}">${P(picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(x)}</span></span><span class="rs-fiche__geste">${nom}</span></a>`
              )
              .join('')}</div>`
          : ''
      }</div>`
    );
  }
  const carteCoach = () =>
    `<div class="rs-carte rs-coach">${photo()}<span class="ligne__textes"><span class="ligne__titre">${esc(E.o.coach)}</span><span class="ligne__detail">${esc(E.o.club)}</span></span></div>`;
  /* déjà client : se connecter ; connecté : ce qu'il reste à poser, en un toucher */
  const mesDroits = () =>
    ((E.moi && E.moi.verifie && E.moi.fiches) || []).flatMap(f => (f.droits || []).map(d => ({ f, d })));
  const carteClient = () => {
    const m = E.moi;
    if (!m || !m.verifie)
      return `<button class="ligne rs-repeter" type="button" data-a="mesFormules">${P('joueur')}<span class="ligne__textes"><span class="ligne__titre">Déjà client ?</span><span class="ligne__detail">Connecte-toi et pose tes prochaines dates.</span></span>${P('droite', 'ligne__chevron')}</button>`;
    const l = mesDroits(),
      a = l.find(x => x.d.reste > 0);
    if (!l.length) return '';
    return a
      ? `<button class="ligne rs-repeter" type="button" data-a="poser1" data-v="${esc(a.f.id + '|' + a.d.k)}">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">${esc(a.d.nom)}</span><span class="ligne__detail">${a.d.reste} ${a.d.reste > 1 ? 'séances' : 'séance'} à placer. Pose tes dates.</span></span>${P('droite', 'ligne__chevron')}</button>`
      : `<button class="ligne rs-repeter" type="button" data-a="mesFormules">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">Mes formules</span><span class="ligne__detail">Tes séances à venir.</span></span>${P('droite', 'ligne__chevron')}</button>`;
  };
  /* les avis : un à la fois, juste avant de choisir (Figma 216:378, B) */
  const avisPublics = async nb => {
    const r = await fetch(
      `/api/public/avis?ou=resa&c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&nb=${nb}`
    );
    if (!r.ok) throw new Error();
    return r.json();
  };
  const relireAvis = async () => {
    if (!E.demo) E.avis = await avisPublics(8).catch(() => null);
  };
  const lesAvis = () => {
    const d = E.avis,
      mien = E.moi && E.moi.verifie && E.moi.avis;
    return `<section class="rs-avis">${d && d.n ? `<h2 class="rs-section">Ce que disent ses élèves</h2>${window.AvisEleves.citation(d, { lire: 'data-a="lireAvis"' })}` : ''}${bouton(mien && mien.note ? 'Changer mon avis' : 'Donner mon avis', 'etoile', { classe: 'bouton--discret rs-large', a: 'donnerAvis' })}</section>`;
  };
  const bandeauDemo = () =>
    `<div class="bandeau">${P('info')}<span class="bandeau__textes"><span class="bandeau__titre">Démonstration</span><span class="bandeau__detail">La vraie page s’ouvre avec le lien de l’enseignant. Rien n’est envoyé.</span></span></div>`;

  /* parti se connecter : le choix attend sur l'appareil, le temps de revenir */
  const cleChoix = () => 'resa-choix|' + E.c + '|' + E.k;
  function garderChoix() {
    try {
      sessionStorage.setItem(cleChoix(), JSON.stringify({ x: E.choix.type + ':' + E.choix.id, pris: E.pris }));
    } catch (e) {
      /* stockage interdit : il choisira de nouveau */
    }
  }
  function reprendreChoix() {
    try {
      const s = JSON.parse(sessionStorage.getItem(cleChoix()) || 'null');
      sessionStorage.removeItem(cleChoix());
      const x = s && offres().find(y => y.type + ':' + y.id === s.x),
        pris = x ? (s.pris || []).filter(p => duJour(p.d) && creneaux(duJour(p.d), x.duree).includes(p.t)) : [];
      if (!pris.length) return;
      Object.assign(E, { choix: x, pris });
      etape = 'infos';
    } catch (e) {
      /* rien à reprendre */
    }
  }
  /* la même heure, semaine après semaine, tant que c'est libre */
  async function repeter() {
    const x = E.droit || E.choix,
      p = triees().pop(),
      max = maxDates();
    let d = p.d,
      passees = 0;
    while (E.pris.length < max) {
      d = plus(d, 7);
      if (E.droit && E.droit.fin && d > E.droit.fin) break;
      if (d > dernier()) {
        if (!encore()) break;
        await suite();
      }
      if (libresLe(d, x).includes(p.t)) E.pris.push({ d, t: p.t });
      else passees++;
    }
    if (passees || E.pris.length < max)
      S.message({
        etat: 'info',
        titre: `${E.pris.length} ${E.pris.length > 1 ? 'dates posées' : 'date posée'}`,
        detail: passees
          ? `${passees} ${passees > 1 ? 'semaines étaient prises' : 'semaine était prise'} à cette heure.`
          : 'Les suivantes ne sont pas encore ouvertes.'
      });
  }
  async function partager() {
    const c = E.fait.cours[0],
      texte = `${E.choix.nom} avec ${prenomDe(E.o.coach)}, ${jourLong(c.d).toLowerCase()} à ${hTxt(c.t)}, ${E.o.club}`;
    try {
      if (navigator.share) return await navigator.share({ text: texte });
      await navigator.clipboard.writeText(texte);
      S.message({ etat: 'reussi', titre: 'Copié' });
    } catch (e) {
      if (e.name !== 'AbortError') S.message({ etat: 'erreur', titre: 'Le partage ne marche pas ici' });
    }
  }

  /* les heures de début possibles d'un jour, toutes les 30 min, pour une séance de cette durée */
  function creneaux(j, duree) {
    const l = [],
      maintenant = new Date(),
      auj = iso(maintenant),
      m = maintenant.getHours() * 60 + maintenant.getMinutes();
    (j.libres || []).forEach(p => {
      for (let t = p.du; t + (duree || 60) <= p.au; t += 30) if (j.d > auj || t > m + 60) l.push(t);
    });
    return l;
  }

  /* ce qui bouge quand on change de formule ou de filtre */
  const CARTES = '.co-carte, .co-ensemble, .rs-avis',
    nomCarte = el =>
      el.className.split(' ')[0] + '|' + (el.querySelector('.co-nom') || (el.childElementCount ? {} : el)).textContent;
  let etape = 'formule';
  function aller(e) {
    etape = e;
    if (e === 'mesFormules') return mesFormules();
    if (e === 'seances') return mesSeances();
    if (e === 'suivi') return monSuivi();
    if (e === 'connexion') return connexion();
    if (e === 'ticket') return vueTicket.aller();
    dessiner();
  }
  function dessiner() {
    ETAPES[etape]();
  }

  /* ---------- envoyer la réservation ---------- */
  async function reserver(ev) {
    ev.preventDefault();
    const f = ev.target,
      v = n => (f[n] ? f[n].value.trim() : '');
    f.querySelectorAll('.champ[data-etat="erreur"]').forEach(c => delete c.dataset.etat);
    if (!v('prenom')) return erreurChamp(f, 'prenom', 'Écris ton prénom.');
    if (!v('nom')) return erreurChamp(f, 'nom', 'Écris ton nom.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
      return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
    if (v('tel').replace(/\D/g, '').length < 6) return erreurChamp(f, 'tel', 'Écris ton numéro de téléphone.');
    const connu = 'connu' in f.dataset,
      objectif =
        [[...E.objectifs].join(', '), v('objectif')].filter(Boolean).join('. ') || (connu ? 'Pas précisé' : '');
    if (objectif.length < 3) return erreurChamp(f, 'objectif', 'Choisis un objectif ou écris quelques mots.');
    if (!connu && !f.accord.checked)
      return S.message({ etat: 'erreur', titre: 'Coche la case pour accepter les conditions.' });
    // une autre fiche du même compte (un enfant, par exemple) : son nom à elle
    const autre = connu && f.fiche && E.moi.fiches.find(y => y.id === f.fiche.value),
      [pre1, ...nom1] = String((autre && autre.nom) || '').split(' ');
    const corps = {
      c: E.c,
      k: E.k,
      prenom: pre1 || v('prenom'),
      nom: nom1.join(' ') || v('nom'),
      email: v('email'),
      tel: v('tel'),
      objectif,
      accord: true,
      site: v('site'),
      ...(f.fiche ? { fiche: f.fiche.value } : {})
    };
    const btn = f.querySelector('[type=submit]');
    let forme = null,
      depart = null;
    try {
      const envoi = S.occupe(btn, async () => {
        const x = E.choix;
        if (E.demo) E.fait = { mail: corps.email, cours: E.pris.slice() };
        else if (x.type === 'f') {
          const p = E.pris[0];
          const r = await appel('reserver', { ...corps, formule: x.id, type: 'f', d: p.d, t: p.t });
          E.fait = { mail: r.mail, cours: [{ d: r.d, t: p.t, annuler: r.annuler }], dur: r.dur };
        } else {
          const r = await appel('reserver-plusieurs', { ...corps, formule: x.id, type: x.type, creneaux: E.pris });
          E.fait = { mail: r.mail, cours: r.cours, dur: r.dur };
        }
      });
      forme = M.resserre(btn);
      f.inert = true;
      await envoi;
      depart = await forme.reussi();
    } catch (e) {
      f.inert = false;
      if (forme) forme.rate();
      return refus(e);
    }
    E.pris = [];
    aller('reserve');
    M.billet(depart);
  }
  /* un créneau pris entre-temps : retiré des choix, les autres sont gardés */
  function refus(e) {
    if (!e.pris || !e.pris.length) return S.message({ etat: 'erreur', titre: e.message });
    const p = { d: e.pris[0].d, t: e.pris[0].t, barre: true };
    e.pris.forEach(x => E.pertes.add(x.d + '|' + x.t));
    E.pris = E.pris.filter(y => !E.pertes.has(y.d + '|' + y.t));
    E.perdu = p;
    E.jour = p.d;
    E.mois = p.d.slice(0, 7);
    if (e.pris.length > 1) S.message({ etat: 'erreur', titre: e.message });
    const lu = relireJours([...new Set(e.pris.map(x => x.d))]);
    aller('dates');
    montrerHeures();
    // l'horaire se barre sous les yeux, puis laisse sa place
    Promise.all([lu, M.pause(900)]).then(() => {
      p.barre = false;
      if (etape !== 'dates') return;
      M.ranger('.rs-heure, .rs-moment__nom', el => el.dataset.heure || el.textContent, dessiner);
    });
  }
  /* ces jours-là, tels que le serveur les voit maintenant */
  async function relireJours(l) {
    if (E.demo) return;
    await Promise.all(
      l.map(async d => {
        const r = await appel(`creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${d}&n=1`);
        const neuf = (r.jours || []).find(j => j.d === d);
        if (neuf) E.o.jours = E.o.jours.map(j => (j.d === d ? neuf : j));
      })
    ).catch(() => {}); // hors ligne : l'horaire perdu est déjà retiré
  }

  /* ---------- fichier d'agenda (.ics), fait sur l'appareil ---------- */
  function agenda(cours = E.fait.cours, x = E.choix) {
    const o = E.o,
      dur = x.duree || 60;
    const f = (d, t) =>
      d.replace(/-/g, '') + 'T' + String(Math.floor(t / 60)).padStart(2, '0') + String(t % 60).padStart(2, '0') + '00';
    const ev = cours
      .map(
        (c, i) =>
          `BEGIN:VEVENT\r\nUID:resa-${Date.now()}-${i}@riseandmove\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\r\nDTSTART;TZID=Europe/Paris:${f(c.d, c.t)}\r\nDTEND;TZID=Europe/Paris:${f(
            c.d,
            c.t + dur
          )}\r\nSUMMARY:${x.nom} avec ${prenomDe(o.coach)}\r\nLOCATION:${o.club}\r\n${c.annuler ? `DESCRIPTION:Annuler : ${location.origin}${c.annuler}\r\n` : ''}END:VEVENT`
      )
      .join('\r\n');
    const blob = new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//RAM//Dojo//FR\r\n${ev}\r\nEND:VCALENDAR\r\n`], {
      type: 'text/calendar'
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'cours.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ---------- se connecter avec son e-mail : une adresse, un code à six chiffres, et c'est tout ----------
     Le serveur répond la même chose que l'adresse soit connue ou non ; la preuve ne vaut que pour ces pages. */
  const ADRESSE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  /* une séance partagée : le lien tient lieu d'enseignant (k : exigé par la connexion, sans valeur ici) */
  const lienSeance = () => ({ c: E.c, s: q.get('s'), t: q.get('t'), k: 'seance' });
  const relireMoi = async () => {
    E.seances = E.suivi = null; // relus à la prochaine ouverture
    if (E.demo) return;
    E.moi = await appel('moi?' + new URLSearchParams(mode === 'seance' ? lienSeance() : { c: E.c, k: E.k })).catch(
      () => E.moi
    );
    if (E.moi) habiller(E.moi.apparence);
  };
  const demanderCode = email =>
    E.demo ? null : appel('code', { ...(mode === 'seance' ? lienSeance() : { c: E.c, k: E.k }), email });
  /* revenir où il en était : ses coordonnées s'il avait déjà choisi une date, sinon l'écran des formules */
  const avantConnexion = () => (mode === 'seance' ? 'ticket' : E.pris.length && !E.droit ? 'infos' : 'formule');
  /* connecté, mais l'adresse du compte n'a jamais été prouvée : un code, une seule fois */
  const aConfirmer = () => !!(!E.changer && E.moi && E.moi.connecte && !E.moi.verifie);
  /* deux façons d'entrer : un code reçu par e-mail, ou son mot de passe /RAM. La dernière choisie revient la fois suivante */
  const maniere = v => {
    try {
      if (v) localStorage.setItem('resa-connexion', v);
      return v || localStorage.getItem('resa-connexion') || 'code';
    } catch (e) {
      return v || 'code';
    }
  };
  function connexion() {
    etape = 'mesFormules';
    const confirme = aConfirmer(),
      choix = (v, nom) =>
        `<button class="segment" type="button" role="radio" data-valeur="${v}" aria-checked="${v === m}">${nom}</button>`;
    let m = confirme ? 'code' : maniere();
    entete(
      confirme ? 'Ton adresse' : 'Se connecter',
      mode === 'seance' ? 'Pour t’inscrire' : E.versAvis ? 'Pour donner ton avis' : 'Retrouve tes formules',
      avantConnexion()
    );
    parcoursConnexion(0);
    page(
      grille(
        `${confirme ? '' : `<div class="segments rs-maniere" role="radiogroup" aria-label="Comment te connecter">${choix('code', 'Code par e-mail')}${choix('mdp', 'Mot de passe')}</div>`}<p class="rs-texte" id="rs-dit"></p>${champ(
          'email',
          'E-mail',
          {
            type: 'email',
            auto: 'email',
            mode: 'email',
            valeur: E.adresse || (!E.changer && E.moi && E.moi.email) || ''
          }
        )}<div class="rs-mdp" id="rs-mdp">${champ('mdp', 'Mot de passe', { type: 'password', auto: 'current-password' })}<button class="rs-lien" type="button" data-a="mdpOublie">Mot de passe oublié, ou jamais créé ?</button></div>`,
        carteCoach(),
        action(bouton('Recevoir mon code', '', { classe: 'bouton--principal', type: 'submit' })),
        'form id="f" novalidate'
      )
    );
    const f = $('#f');
    // changer de façon ne refait pas la page : l'adresse déjà écrite reste, seul le mot de passe apparaît
    const montrer = () => {
      const mdp = m === 'mdp';
      $('#rs-mdp').hidden = !mdp;
      $('#rs-dit').textContent = confirme
        ? 'Dernière étape, une seule fois : on t’envoie un code pour vérifier que cette adresse est bien la tienne.'
        : mdp
          ? 'Le même compte que /Buvette, /Dojo et /Pista.'
          : `Écris l’adresse que ${prenomDe(E.o.coach)} connaît. On t’envoie un code : pas de mot de passe à retenir.`;
      f.querySelector('[type=submit] .bouton__nom').textContent = mdp ? 'Me connecter' : 'Recevoir mon code';
      const e = document.querySelectorAll('#rs-parcours .rs-stop__nom')[1];
      if (e) e.textContent = mdp ? 'Mot de passe' : 'Code';
    };
    if (!confirme)
      f.querySelector('.rs-maniere').addEventListener('choix', ev => {
        m = maniere(ev.detail.valeur);
        montrer();
      });
    montrer();
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const email = f.email.value.trim(),
        envoi = f.querySelector('[type=submit]');
      if (!ADRESSE.test(email)) return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
      if (m === 'mdp') {
        if (!f.mdp.value) return erreurChamp(f, 'mdp', 'Écris ton mot de passe.');
        try {
          await S.occupe(envoi, async () => {
            if (E.demo) return void (E.moi = moiDemo(email));
            await appel('motdepasse', { email, password: f.mdp.value });
            await relireMoi();
          });
        } catch (e) {
          return e.statut === 401 ? erreurChamp(f, 'mdp', e.message) : S.message({ etat: 'erreur', titre: e.message });
        }
        return apresConnexion();
      }
      try {
        await S.occupe(envoi, async () => demanderCode(email));
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
      E.adresse = email;
      ecranCode();
    });
  }
  function ecranCode() {
    entete('Ton code', 'Dans ta boîte e-mail', 'connexion');
    parcoursConnexion(1);
    page(
      grille(
        `<p class="rs-texte">${
          E.demo
            ? 'Démonstration : écris six chiffres au hasard.'
            : aConfirmer()
              ? `Un code à six chiffres vient de partir à ${esc(E.adresse)}. Il est valable dix minutes.`
              : `Si ${esc(E.adresse)} est connue de ${esc(prenomDe(E.o.coach))}, un code à six chiffres vient d’arriver. Il est valable dix minutes.`
        }</p><label class="champ rs-code" data-nom="code"><span class="rs-code__nom">Code à six chiffres</span><span class="rs-cases"><input class="champ__saisie" name="code" type="text" autocomplete="one-time-code" inputmode="numeric">${'<span class="rs-case" aria-hidden="true"></span>'.repeat(6)}</span><span class="champ__aide"></span></label><div class="rs-puces">${bouton('Renvoyer le code', '', { classe: 'bouton--discret', a: 'renvoyer' })}${bouton('Changer d’adresse', '', { classe: 'bouton--discret', a: 'autreAdresse' })}</div>`,
        '',
        action(bouton('Me connecter', '', { classe: 'bouton--principal', type: 'submit' })),
        'form id="f" novalidate'
      )
    );
    const f = $('#f');
    f.code.maxLength = 9; // « 123 456 » collé depuis l'e-mail
    // un seul vrai champ (le téléphone y colle le code reçu), six cases qui le montrent
    const boite = f.querySelector('.rs-cases'),
      cases = [...boite.querySelectorAll('.rs-case')];
    let lu = '';
    const montrer = () => {
      const v = f.code.value.replace(/\D/g, '').slice(0, 6);
      if (f.code.value !== v) f.code.value = v;
      cases.forEach((c, i) => {
        c.textContent = v[i] || '';
        c.toggleAttribute('data-ici', i === Math.min(v.length, 5));
        if (v[i] && !lu[i]) M.chiffre(c, i - lu.length);
      });
      lu = v;
    };
    f.code.addEventListener('input', () => {
      // on retape : l'erreur d'avant n'a plus de sens
      const c = boite.closest('.champ');
      delete c.dataset.etat;
      c.querySelector('.champ__aide').textContent = '';
      f.code.removeAttribute('aria-invalid');
      montrer();
    });
    f.code.addEventListener('click', () => f.code.setSelectionRange(6, 6));
    montrer();
    f.code.focus();
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const code = f.code.value.replace(/\D/g, '');
      if (code.length !== 6) return erreurChamp(f, 'code', 'Le code a six chiffres.');
      try {
        await S.occupe(f.querySelector('[type=submit]'), async () => {
          if (E.demo) E.moi = moiDemo(E.adresse);
          else {
            await appel('connexion', { email: E.adresse, code });
            await relireMoi();
          }
        });
      } catch (e) {
        erreurChamp(f, 'code', e.message);
        // un mauvais code s'efface ; une coupure d'internet le garde
        if (e.statut)
          M.pause(360).then(() => {
            if (f.code.value.replace(/\D/g, '') !== code) return;
            f.code.value = '';
            montrer();
          });
        return;
      }
      f.inert = true;
      await M.codeBon(boite);
      apresConnexion();
    });
  }
  /* entré : il retrouve ce qu'il faisait */
  function apresConnexion() {
    E.changer = false;
    E.adresse = '';
    if (mode === 'seance') return E.moi && E.moi.verifie ? vueTicket.connecte() : connexion();
    if (avantConnexion() === 'infos' && !E.versAvis) return aller('infos');
    if (!E.moi || !E.moi.verifie) return connexion();
    if (E.versAvis) {
      E.versAvis = false;
      aller('formule');
      return donnerAvis($('[data-a="donnerAvis"]'));
    }
    mesFormules();
  }
  /* le lien pour choisir un mot de passe ramène ici, connecté */
  async function mdpOublie(a) {
    const f = $('#f'),
      email = f.email.value.trim();
    if (!ADRESSE.test(email)) return erreurChamp(f, 'email', 'Écris d’abord ton e-mail.');
    try {
      if (!E.demo)
        await S.occupe(a, () =>
          appel('acces', {
            ...(mode === 'seance' ? lienSeance() : { c: E.c, k: E.k }),
            email,
            chemin: location.pathname
          })
        );
      S.message({
        etat: 'reussi',
        titre: 'Regarde ta boîte e-mail',
        detail: 'Si cette adresse est connue, un lien pour choisir ton mot de passe vient de partir.'
      });
    } catch (e) {
      S.message({ etat: 'erreur', titre: e.message });
    }
  }
  async function renvoyer(a) {
    try {
      await S.occupe(a, async () => demanderCode(E.adresse));
      S.message({ etat: 'reussi', titre: 'Demande envoyée', detail: 'Seul le dernier code reçu marche.' });
    } catch (e) {
      S.message({ etat: 'erreur', titre: e.message });
    }
  }
  async function deconnexion(a) {
    try {
      if (!E.demo) await S.occupe(a, () => appel('deconnexion', { compte: true }));
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    S.fermer($('#rs-panneau'));
    E.moi = null;
    E.adresse = '';
    E.changer = false;
    await relireMoi();
    if (E.droit) E.pris = [];
    E.droit = null;
    aller('formule');
    S.message({ etat: 'reussi', titre: 'Tu es déconnecté' });
  }

  /* le compte ouvert : qui c'est, ses formules, en changer, se déconnecter */
  function monCompte() {
    const m = E.moi || {},
      nom = m.nom || ((m.fiches || [])[0] || {}).nom || 'Mon compte';
    panneau(
      'Mon compte',
      `<div class="rs-coach rs-moi"><span class="avatar rs-avatar">${m.avatar ? '<img src="/api/public/resa/avatar" alt="">' : esc(initiales(nom))}</span><div class="ligne__textes"><p class="rs-carte__titre">${esc(nom)}</p><p class="rs-carte__sous">${esc(m.email || '')}</p></div></div><div class="rs-gestes">${etape === 'mesFormules' ? '' : bouton(m.verifie ? 'Mes formules' : 'Confirmer mon adresse', m.verifie ? 'joueur' : 'message', { classe: 'bouton--surface rs-large', a: 'mesFormules' })}${m.verifie && etape !== 'seances' ? bouton('Mes séances', 'agenda', { classe: 'bouton--surface rs-large', a: 'mesSeances' }) : ''}${m.verifie && etape !== 'suivi' ? bouton('Suivi', 'message', { classe: 'bouton--surface rs-large', a: 'monSuivi' }) : ''}${bouton('Changer de compte', 'joueur', { classe: 'bouton--surface rs-large', a: 'autreAdresse' })}${bouton('Se déconnecter', 'sortie', { classe: 'bouton--discret rs-large', a: 'deconnexion' })}</div>${m.session ? '<p class="rs-texte rs-petit">Te déconnecter ici te déconnecte aussi de tes applis dans ce navigateur.</p>' : ''}`
    );
  }

  /* l'apparence du compte connecté (jour ou nuit, couleurs, arrière-plan) ; gardée ici pour l'ouverture suivante, oubliée à la déconnexion */
  function habiller(v) {
    try {
      if (v) localStorage.setItem('resa-apparence', JSON.stringify(v));
      else localStorage.removeItem('resa-apparence');
    } catch (e) {
      /* stockage interdit : l'apparence vaut pour cette visite */
    }
    window.Apparence.poser(v);
  }

  /* ---------- Mes formules (adresse prouvée) : ce qu'il reste à poser, puis les prochaines séances ---------- */
  /* rien en cours : Kō accueille, et les formules de l'enseignant se choisissent d'ici (demande du 28/12/2026) */
  const sansFormule = () => {
    const coach = prenomDe(E.o.coach),
      l = offres(),
      ecrire = joindre(E.o.prof || {}).pop();
    return `<section class="rs-accueil"><img class="rs-accueil__ko" src="${ko('je-reserve')}" alt="" width="128" height="128"><div class="rs-accueil__textes"><h2 class="rs-accueil__titre">Pas encore de formule</h2><p>Tes packs et tes abonnements avec ${esc(coach)} s’afficheront ici, avec tes séances.</p></div>${bouton('Voir les formules', 'agenda', { classe: 'bouton--principal rs-large', a: 'formule' })}</section>${
      l.length
        ? `<h2 class="rs-section">À choisir avec ${esc(coach)}</h2><div class="liste">${l
            .slice(0, 3)
            .map(
              x =>
                `<button class="ligne rs-choix" type="button" data-a="prendre" data-v="${x.type}:${esc(x.id)}"><span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${esc([x.max > 1 && x.type === 'p' ? `${x.max} séances` : '', durTxt(x.duree || 60)].filter(Boolean).join(' · '))}</span></span><span class="rs-choix__prix">${esc(x.prix)}</span>${P('droite', 'ligne__chevron')}</button>`
            )
            .join('')}</div>`
        : ''
    }${
      ecrire
        ? `<a class="ligne rs-choix rs-aide" href="${esc(ecrire[2])}">${P(ecrire[0])}<span class="ligne__textes"><span class="ligne__titre">Tu as déjà un pack ?</span><span class="ligne__detail">${ecrire[3] === 'Appeler' ? 'Appelle' : 'Écris à'} ${esc(coach)} : il le reliera à ton adresse.</span></span></a>`
        : ''
    }`;
  };
  function mesFormules() {
    etape = 'mesFormules';
    const o = E.o,
      m = E.moi;
    if (!m || !m.verifie) return connexion();
    entete('Mes formules', `Avec ${prenomDe(o.coach)}`, 'formule');
    if (E.posees || mesDroits().some(x => x.d.reste > 0)) parcoursDroit(E.posees ? 2 : 0);
    E.posees = false;
    const droits = mesDroits(),
      seances = m.fiches.flatMap(f => (f.cours || []).map(c => ({ ...c, f }))).sort((a, b) => a.d.localeCompare(b.d)),
      plusieurs = m.fiches.length > 1,
      nom = (m.fiches[0] || {}).nom || m.nom || 'Connecté',
      // une ligne : la toucher ouvre « Mon compte » (changer de compte, se déconnecter)
      qui = `<button class="rs-carte rs-coach rs-qui" type="button" data-a="compte" aria-label="Mon compte, ${esc(nom)}"><span class="avatar rs-avatar">${m.avatar ? '<img src="/api/public/resa/avatar" alt="">' : esc(initiales(nom))}</span><span class="ligne__textes"><span class="rs-carte__titre">${esc(nom)}</span><span class="rs-carte__sous">${esc(m.email)}</span></span>${P('droite', 'ligne__chevron')}</button>`;
    const versSeances = `<button class="ligne rs-choix" type="button" data-a="mesSeances">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">Mes séances</span><span class="ligne__detail">À venir et déjà faites</span></span>${P('droite', 'ligne__chevron')}</button>`;
    vueSeances.lire().catch(() => {}); // prêtes si on les ouvre
    let principal = false;
    page(
      grille(
        `${
          droits.length
            ? droits
                .map(({ f, d }) => {
                  const prevues = (d.aVenir || []).length,
                    total = d.total || d.faites + prevues + d.reste,
                    classe = principal ? 'bouton--surface' : 'bouton--principal';
                  if (d.reste > 0) principal = true;
                  return `<article class="rs-droit"><div class="rs-droit__tete"><h2 class="rs-resume__titre">${esc(d.nom)}</h2><p class="rs-droit__reste">${d.reste > 0 ? `<b>${d.reste}</b> à placer` : 'Tout est placé'}</p></div>${
                    d.t === 'abo' ? '' : C.ronds(total, d.faites, 0, prevues)
                  }<p class="rs-resume__detail">${[
                    plusieurs ? esc(f.nom) : '',
                    `${d.faites} faite${d.faites > 1 ? 's' : ''}`,
                    prevues ? `${prevues} prévue${prevues > 1 ? 's' : ''}` : '',
                    d.fin ? `jusqu’au ${esc(jourLong(d.fin).toLowerCase())}` : ''
                  ]
                    .filter(Boolean)
                    .join(
                      ' · '
                    )}</p>${d.reste > 0 ? bouton('Poser mes dates', 'agenda', { classe: classe + ' rs-large', a: 'poser1', v: f.id + '|' + d.k }) : ''}</article>`;
                })
                .join('')
            : sansFormule()
        }${
          seances.length
            ? `<h2 class="rs-section">Mes prochaines séances</h2><div class="liste">${seances
                .map(
                  s =>
                    `<div class="ligne"><span class="avatar rs-avatar">${dt(s.d).getDate()}</span><span class="ligne__textes"><span class="ligne__titre">${esc(jourLong(s.d))}</span><span class="ligne__detail">${esc([s.h, s.nom, plusieurs ? s.f.nom : ''].filter(Boolean).join(' · '))}</span></span>${
                      s.annuler
                        ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="annulerSeance" data-v="${esc(s.id)}" aria-label="Annuler ${esc(jourLong(s.d).toLowerCase())}">${P('fermer')}</button>`
                        : ''
                    }</div>`
                )
                .join('')}</div><p class="rs-texte rs-petit">Annulation gratuite jusqu’à 24 h avant.</p>`
            : ''
        }`,
        qui + versSeances,
        droits.length
          ? bouton('Prendre une nouvelle formule', 'plus', { classe: 'bouton--surface rs-large', a: 'formule' })
          : ''
      )
    );
  }
  /* ---------- Mes séances : à venir et déjà faites (seances.js) ---------- */
  const vueSeances = window.MesSeances({
    S,
    E,
    M,
    P,
    esc,
    dt,
    iso,
    plus,
    maj,
    jourLong,
    MOIS,
    JOURS,
    prenomDe,
    entete,
    page,
    charge,
    bouton,
    vide,
    appel,
    agenda: (l, x) => agenda(l, x),
    panneau: (...x) => panneau(...x),
    ronds: (...x) => C.ronds(...x),
    droit: (fid, k) => (((E.moi.fiches || []).find(f => f.id === fid) || {}).droits || []).find(d => d.k === k),
    ici: () => etape === 'seances',
    aller: () => aller('seances')
  });
  /* ---------- Suivi : bilans et discussion avec l'enseignant (suivi.js) ---------- */
  const vueSuivi = window.MonSuivi({
    S,
    E,
    P,
    esc,
    dt,
    iso,
    maj,
    jourLong,
    MOIS,
    prenomDe,
    entete,
    page,
    charge,
    bouton,
    vide,
    appel,
    photo: () => photo(),
    pastille: () => onglets(),
    ici: () => etape === 'suivi',
    aller: () => aller('suivi')
  });
  function monSuivi() {
    S.fermer($('#rs-panneau'));
    if (!E.moi || !E.moi.verifie) return connexion();
    if (etape === 'suivi' && vueSuivi.dansFil()) return vueSuivi.revenir();
    etape = 'suivi';
    return vueSuivi.ouvrir();
  }
  function mesSeances(garde) {
    S.fermer($('#rs-panneau'));
    if (!E.moi || !E.moi.verifie) return connexion();
    etape = 'seances';
    return vueSeances.ouvrir(garde);
  }
  const seance = id => E.moi.fiches.flatMap(f => f.cours || []).find(c => c.id === id);
  function demanderAnnulation(id) {
    const s = seance(id),
      d = $('#rs-panneau');
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="rs-panneau-titre">Annuler ce cours ?</h2></div><button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div><p class="rs-texte">${esc(jourLong(s.d))}, ${esc(s.h)}. ${esc(prenomDe(E.o.coach))} est prévenu et la séance revient dans ta formule.</p><div class="panneau__pied">${bouton('Annuler le cours', '', { classe: 'bouton--danger rs-large', a: 'annulerOui', v: id })}</div></div>`;
    S.volet(d);
    S.ouvrir(d);
  }
  async function annulerSeance(a) {
    const s = seance(a.dataset.v);
    try {
      await S.occupe(a, async () => {
        if (E.demo) return annulerDemo(s);
        const u = new URLSearchParams(s.annuler.split('?')[1]);
        await appel('annuler', { c: u.get('c'), id: u.get('id'), t: u.get('t') });
        await relireMoi();
      });
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    S.fermer($('#rs-panneau'));
    S.message({ etat: 'reussi', titre: 'Cours annulé' });
    if (etape === 'seances') return mesSeances(true);
    mesFormules();
  }

  /* la démonstration : un pack entamé, deux séances prévues ; tout reste dans la page */
  function moiDemo(email) {
    const auj = iso(new Date()),
      cours = [2, 9].map((n, i) => ({ id: 'd' + i, d: plus(auj, n), h: '17 h', nom: 'Pack 10 séances', annuler: '#' }));
    const aVenir = cours.map(c => ({ d: c.d, h: c.h }));
    return {
      connecte: true,
      verifie: true,
      parCode: true,
      email,
      nom: 'Camille Roux',
      avis: { t: 'demo', note: 0 },
      fiches: [
        {
          id: 'e1',
          nom: 'Camille Roux',
          tel: '',
          cours,
          droits: [
            { k: 'h:1', t: 'pack', nom: 'Pack 10 séances', formule: 'f1', total: 10, faites: 4, reste: 4, aVenir }
          ]
        }
      ]
    };
  }
  function poserDemo() {
    const f = E.moi.fiches[0],
      d = f.droits[0];
    E.pris.forEach((p, i) => {
      f.cours.push({ id: 'n' + Date.now() + i, d: p.d, h: hTxt(p.t), nom: d.nom, annuler: '#' });
      d.aVenir.push({ d: p.d, h: hTxt(p.t) });
      d.reste--;
    });
  }
  function annulerDemo(s) {
    const f = E.moi.fiches[0],
      d = f.droits[0];
    f.cours = f.cours.filter(c => c !== s);
    d.aVenir = d.aVenir.filter(c => c.d !== s.d || c.h !== s.h);
    d.reste++;
  }
  async function poser() {
    const m = E.moi,
      n = E.pris.length,
      fiche = m.fiches.find(f => f.id === E.droitFiche);
    const btn = $('.rs-action .bouton');
    const [pre, ...reste] = String(fiche.nom || '').split(' ');
    try {
      await S.occupe(btn, async () => {
        if (E.demo) return poserDemo();
        await appel('reserver-plusieurs', {
          c: E.c,
          k: E.k,
          droit: E.droit.k,
          fiche: fiche.id,
          prenom: pre || 'Élève',
          nom: reste.join(' ') || pre || 'Élève',
          email: m.email,
          tel: fiche.tel || '000000',
          objectif: 'Suite de ma formule : ' + E.droit.nom,
          accord: true,
          creneaux: E.pris
        });
      });
    } catch (e) {
      return refus(e);
    }
    S.message({
      etat: 'reussi',
      titre: `${n} ${n > 1 ? 'séances réservées' : 'séance réservée'}`,
      detail: E.demo ? 'Démonstration : rien n’est envoyé.' : 'Un e-mail de confirmation part pour chacune.'
    });
    E.pris = [];
    E.droit = null;
    E.posees = true;
    await relireMoi();
    mesFormules();
  }

  /* ---------- confirmer son adresse par le lien de l'e-mail (?v=) ----------
     Session ouverte sur ce compte : confirmé aussitôt. Sinon, une preuve : le mot de passe, ou un nouveau. */
  async function confirmer(preuve) {
    const r = await appel('confirmer', { t: q.get('v'), ...preuve });
    if (r.besoin) return r;
    q.delete('v');
    history.replaceState(null, '', location.pathname);
    S.message({ etat: 'reussi', titre: 'Adresse confirmée', detail: 'Tes formules et tes séances sont là.' });
    if (mode === 'seance') await vueTicket.ouvrir();
    else if (mode === 'collectif') await collectif();
    else {
      await demarrerResa();
      if (E.moi && E.moi.verifie) mesFormules();
    }
    return null;
  }
  async function lienConfirmation() {
    entete('Confirme ton adresse', '');
    charge();
    let r;
    try {
      r = await confirmer({});
    } catch (e) {
      return page(
        vide(
          'attention',
          'Lien expiré ou déjà utilisé',
          'Ouvre la page et touche « Se connecter » : un code t’arrive par e-mail.'
        ) +
          action(
            `<a class="bouton bouton--principal" href="${esc(location.pathname)}"><span class="bouton__nom">Aller à la page</span></a>`
          )
      );
    }
    if (r) preuve();
  }
  function preuve() {
    page(
      `<form class="rs-champs" id="f" novalidate><p class="rs-texte">Pour protéger ton compte, prouve que c’est bien toi avec ton mot de passe.</p>${champ('password', 'Mot de passe', { type: 'password', auto: 'current-password' })}${bouton('Confirmer', 'cocher', { classe: 'bouton--principal rs-large', type: 'submit' })}</form>
      <form class="rs-champs" id="g" novalidate><h2 class="rs-section">Pas de mot de passe ?</h2><p class="rs-texte">Choisis-en un nouveau. Les autres appareils connectés à ce compte seront déconnectés.</p>${champ('nouveau', 'Nouveau mot de passe', { type: 'password', auto: 'new-password', aide: '8 caractères au moins.' })}${bouton('Choisir et confirmer', 'cadenas', { classe: 'bouton--discret rs-large', type: 'submit' })}</form>`
    );
    const branche = (id, nom, verifie) =>
      $(id).addEventListener('submit', async ev => {
        ev.preventDefault();
        const f = ev.target,
          v = f[nom].value,
          souci = verifie(v);
        if (souci) return erreurChamp(f, nom, souci);
        try {
          const r = await S.occupe(f.querySelector('[type=submit]'), () => confirmer({ [nom]: v }));
          if (r) erreurChamp(f, nom, 'Mot de passe incorrect.');
        } catch (e) {
          S.message({ etat: 'erreur', titre: e.message });
        }
      });
    branche('#f', 'password', v => (v ? '' : 'Écris ton mot de passe.'));
    branche('#g', 'nouveau', v => (v.length < 8 ? '8 caractères au moins.' : ''));
  }

  /* ---------- annuler par le lien de l'e-mail ---------- */
  function annulation() {
    entete('Annuler un cours', '');
    page(
      `${vide('agenda', 'Annuler ce cours ?', 'Gratuit jusqu’à 24 h avant. Ton enseignant est prévenu et le créneau se libère.')}${action(
        bouton('Annuler le cours', 'interdit', { classe: 'bouton--danger', a: 'annulerCours' })
      )}`
    );
  }

  /* ---------- liens des e-mails (lib/mails-dojo.js) : je serai là, créer mon compte, donner un avis, ne plus recevoir ----------
     Ouvrir la page ne change rien ; seul le bouton agit. */
  const jeton = () => q.get('t') || '';
  async function lienMail() {
    const quoi = q.get('lien');
    entete('Un instant', '\u00a0');
    charge(quoi === 'avis' ? '' : 'lien-' + quoi);
    let d;
    try {
      d = await appel(`${quoi}?t=${encodeURIComponent(jeton())}`);
    } catch (e) {
      entete('Lien', '');
      return page(vide('attention', 'Lien indisponible', e.message));
    }
    E.lien = d;
    ({ presence: ecranPresence, compte: ecranCompte, avis: ecranAvis, stop: ecranStop })[quoi](d);
  }
  /* le terrain vu du dessus : l'enseignant y est, ta place t'attend */
  const place = (etat, titre, texte) =>
    `<div class="rs-vide rs-place"><div class="co-scene" data-etat="${etat}"><svg class="co-terrain" viewBox="0 0 200 100" aria-hidden="true"><path class="co-lignes" d="M4 4h192v92H4zM36 4v92M164 4v92M36 50h128"/><path class="co-filet" d="M100 0v100"/><circle class="co-prof" cx="142" cy="50" r="7"/><circle class="rs-place__vide" cx="58" cy="50" r="11"/><circle class="co-joueur rs-place__toi" cx="58" cy="50" r="9"/></svg></div><h2 class="rs-titre">${esc(titre)}</h2><p class="rs-texte">${esc(texte)}</p></div>`;
  function ecranPresence(d) {
    const quand = `${jourLong(d.d)} à ${d.h}`,
      non = q.get('r') === 'non';
    entete(d.nom, `Avec ${d.coach}`);
    if (d.annule) return page(vide('interdit', 'Cours annulé ou déplacé', 'Regarde le dernier e-mail reçu.'));
    if (d.passe) return page(vide('agenda', 'Cours déjà passé', quand));
    page(
      `${place(non ? 'present' : 'attente', non ? 'Un empêchement ?' : 'Tu seras là ?', `${quand}. ${d.coach} voit ta réponse tout de suite.`)}${action(
        non
          ? bouton('Je ne serai pas là', 'fermer', { classe: 'bouton--principal', a: 'presence', v: 'non' }) +
              bouton('En fait, je viens', 'cocher', { classe: 'bouton--discret', a: 'presence', v: 'oui' })
          : bouton('Je serai là', 'cocher', { classe: 'bouton--principal', a: 'presence', v: 'oui' }) +
              bouton('J’ai un empêchement', 'fermer', { classe: 'bouton--discret', a: 'presence', v: 'non' })
      )}`,
      'lien-presence'
    );
  }
  async function repondrePresence(a) {
    const oui = a.dataset.v === 'oui',
      d = E.lien;
    try {
      await S.occupe(a, () => appel('presence', { t: jeton(), oui }));
      const etat = oui ? 'present' : 'absent',
        titre = oui ? 'C’est noté' : 'Absence notée',
        texte = oui ? `${jourLong(d.d)}, ${d.h}.` : `${d.coach} est au courant.`;
      // tu entres sur le terrain, ou tu en sors ; puis les boutons, devenus inutiles, s'en vont
      const p = $('.rs-place');
      p.nextElementSibling.inert = true;
      p.firstElementChild.dataset.etat = etat;
      p.querySelector('.rs-titre').textContent = titre;
      p.querySelector('.rs-texte').textContent = texte;
      await M.pause(700);
      page(
        place(etat, titre, texte) +
          (!oui && d.annuler
            ? `<p class="rs-texte">Il reste plus de 24 h : tu peux aussi annuler le cours et libérer le créneau.</p>${action(
                `<a class="bouton bouton--surface" href="${esc(d.annuler)}">${P('interdit')}<span class="bouton__nom">Annuler le cours</span></a>`
              )}`
            : '')
      );
    } catch (e) {
      S.message({ etat: 'erreur', titre: e.message });
    }
  }
  function ecranCompte(d) {
    entete('Ton compte', d.coach ? `Avec ${d.coach}` : '');
    if (d.existe)
      return page(
        vide('cocher', 'Ton compte existe déjà', `Connecte-toi avec ${d.mail}.`) +
          action(
            `<a class="bouton bouton--principal" href="${esc(d.page || '/connexion')}"><span class="bouton__nom">Continuer</span></a>`
          )
      );
    page(
      `<form class="rs-champs" id="f" novalidate><h2 class="rs-titre">Salut ${esc(d.prenom)}</h2><p class="rs-texte">${
        d.aPoser ? `${d.aPoser} ${d.aPoser > 1 ? 'séances t’attendent' : 'séance t’attend'}. ` : ''
      }Choisis ton mot de passe et c’est prêt.</p><p class="rs-texte">Adresse du compte : <strong>${esc(d.mail)}</strong></p>${champ('password', 'Mot de passe', { type: 'password', auto: 'new-password', aide: '8 caractères au moins.' })}${bouton('Créer mon compte', 'cocher', { classe: 'bouton--principal rs-large', type: 'submit' })}</form>`,
      'lien-compte'
    );
    $('#f').addEventListener('submit', async ev => {
      ev.preventDefault();
      const f = ev.target,
        v = f.password.value;
      if (v.length < 8) return erreurChamp(f, 'password', '8 caractères au moins.');
      try {
        const r = await S.occupe(f.querySelector('[type=submit]'), () => appel('compte', { t: jeton(), password: v }));
        history.replaceState(null, '', location.pathname);
        page(
          fait('Compte créé', 'Ta connexion est déjà faite sur cet appareil.') +
            (r.page
              ? action(
                  `<a class="bouton bouton--principal" href="${esc(r.page)}?formules">${P('agenda')}<span class="bouton__nom">Poser mes dates</span></a>`
                )
              : '')
        );
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
    });
  }
  /* donner son avis : le même formulaire (socle/avis-eleves.js) par l'e-mail ou depuis cette page */
  const ko = nom => $('#rs-ko').href.replace('pret-a-jouer', nom);
  const formulaireAvis = (boite, t, d, plus) =>
    window.AvisEleves.donner(boite, {
      info: d,
      ko,
      envoyer: b => (E.demo ? {} : appel('avis', { t, ...b })),
      retirer: () => (E.demo ? {} : appel('avis', { t, retirer: true })),
      ...plus
    });
  function ecranAvis(d) {
    page('<div id="rs-avis"></div>');
    formulaireAvis($('#rs-avis'), jeton(), d, {
      note: Math.min(5, +q.get('n') || 0),
      titre: (x, sous) => entete(x, sous)
    });
  }
  const panneau = (titre, corps) => {
    const d = $('#rs-panneau');
    d.innerHTML = `<div class="panneau__poignee" aria-hidden="true"></div><div class="panneau__corps"><div class="panneau__tete"><div class="panneau__titres"><h2 class="panneau__titre" id="rs-panneau-titre">${esc(titre)}</h2></div><button class="bouton-picto" type="button" data-fermer aria-label="Fermer">${P('fermer')}</button></div>${corps}</div>`;
    S.volet(d);
    S.ouvrir(d);
    return d;
  };
  /* pas d'avis sans adresse prouvée : la connexion d'abord, puis le formulaire s'ouvre tout seul */
  async function donnerAvis(a) {
    if (!E.moi || !E.moi.verifie) {
      E.versAvis = true;
      return connexion();
    }
    if (!E.moi.avis)
      return S.message({
        etat: 'info',
        titre: 'Pas encore de cours à cette adresse',
        detail: `Tu pourras donner ton avis après ton premier cours avec ${prenomDe(E.o.coach)}.`
      });
    const t = E.moi.avis.t;
    let info;
    try {
      info = E.demo
        ? { coach: E.o.coach, prenom: 'Camille', seances: 8, depuis: iso(new Date()).slice(0, 7) }
        : await S.occupe(a, () => appel('avis?t=' + encodeURIComponent(t)));
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    const d = panneau('Ton avis', '<div data-avis-form></div>');
    formulaireAvis(d.querySelector('[data-avis-form]'), t, info, {
      titre: window.AvisEleves.titrer(d),
      fini: async () => {
        S.fermer(d);
        await Promise.all([relireMoi(), relireAvis()]);
        dessiner();
      }
    });
  }
  async function lireAvis(a) {
    try {
      const d = E.demo ? E.avis : await S.occupe(a, () => avisPublics(500));
      panneau('Tous les avis', window.AvisEleves.chiffres(d));
    } catch (e) {
      S.message({ etat: 'erreur', titre: 'Pas de connexion internet : réessaie dans un instant.' });
    }
  }
  function ecranStop(d) {
    entete('Ne plus recevoir', d.coach);
    page(
      vide(
        'cloche',
        d.compte ? 'Ce n’est pas toi ?' : 'Arrêter ces e-mails ?',
        `Tu ne recevras plus ${d.quoi} de ${d.coach}. Les e-mails de tes cours réservés continuent.`
      ) + action(bouton('Ne plus recevoir', 'cocher', { classe: 'bouton--principal', a: 'stopMail' })),
      'lien-stop'
    );
  }

  /* ---------- collectif : inscription par le lien ---------- */
  async function collectif() {
    entete('Inscription', '\u00a0');
    charge('collectif');
    const c = q.get('c'),
      p = q.get('p'),
      t = q.get('t');
    let d;
    try {
      d = await appel(`collectif?c=${encodeURIComponent(c)}&p=${encodeURIComponent(p)}&t=${encodeURIComponent(t)}`);
    } catch (e) {
      entete('Inscription', '');
      return page(vide('attention', 'Lien indisponible', e.message));
    }
    E.nv = d;
    E.moi = await appel(
      `moi-collectif?c=${encodeURIComponent(c)}&p=${encodeURIComponent(p)}&t=${encodeURIComponent(t)}`
    ).catch(() => null);
    dessinerCollectif();
  }
  function dessinerCollectif() {
    const d = E.nv;
    entete(d.titre, `Inscription · ${d.club}`);
    if (d.etat === 'annule') return page(vide('interdit', 'Séance annulée', `${d.coach} a annulé cette séance.`));
    if (d.etat === 'coupe') return page(vide('cadenas', 'Inscriptions fermées', `Contacte ${d.coach} pour une place.`));
    const dates = (d.dates || []).filter(x => x.etat !== 'passe');
    if (!dates.length)
      return page(vide('agenda', 'Plus de date à venir', `Toutes les dates de cette séance sont passées.`));
    if (!E.nvDate || !dates.some(x => x.d === E.nvDate)) E.nvDate = dates[0].d;
    const jd = dates.find(x => x.d === E.nvDate);
    const tiers = jd.tiers || [];
    if (!E.nvTier || !tiers.some(x => x.id === E.nvTier)) E.nvTier = (tiers.find(x => !x.complet) || tiers[0] || {}).id;
    const tier = tiers.find(x => x.id === E.nvTier) || {};
    const f0 = ((E.moi && E.moi.fiches) || [])[0] || {};
    const [pre, ...reste] = String(f0.nom || '').split(' ');
    const niveau = x =>
      x.nom
        ? x.nom
        : x.lo != null
          ? `Niveau ${x.lo}${x.hi != null && x.hi !== x.lo ? ' à ' + x.hi : ''}`
          : 'Tous niveaux';
    page(
      `<div class="rs-pastilles">${tier.restant != null ? `<span class="rs-pastille">${P('groupe')}${tier.restant} ${tier.restant > 1 ? 'places' : 'place'}</span>` : ''}${
        d.price ? `<span class="rs-pastille">${P('argent')}${esc(d.price)}</span>` : ''
      }</div>${d.body ? `<p class="rs-texte">${esc(d.body)}</p>` : ''}<div class="liste"><div class="ligne">${P('agenda')}<span class="ligne__textes"><span class="ligne__titre">${esc(
        jourLong(E.nvDate)
      )}</span></span><span class="ligne__detail">${esc(d.time || '')}${d.dur ? ' · ' + esc(d.dur) : ''}</span></div><div class="ligne">${P('lieu')}<span class="ligne__textes"><span class="ligne__titre">${esc(
        d.place || d.club
      )}</span></span></div><div class="ligne">${P('joueur')}<span class="ligne__textes"><span class="ligne__titre">${esc(d.coach)}</span></span><span class="ligne__detail">Enseignant</span></div></div>${
        dates.length > 1
          ? `<h2 class="rs-section">Date</h2><div class="rs-heures">${dates
              .map(
                x =>
                  `<button class="rs-heure" type="button" data-nvdate="${x.d}" aria-pressed="${x.d === E.nvDate}">${esc(jourLong(x.d).replace(/^\w+ /, ''))}</button>`
              )
              .join('')}</div>`
          : ''
      }${
        tiers.length > 1
          ? `<h2 class="rs-section">Ton niveau</h2><div class="rs-heures">${tiers
              .map(
                x =>
                  `<button class="rs-heure" type="button" data-nvtier="${esc(x.id)}" aria-pressed="${x.id === E.nvTier}">${esc(niveau(x))}${x.complet ? ' · attente' : ''}</button>`
              )
              .join('')}</div>`
          : ''
      }<form class="rs-champs" id="f" novalidate>${champ('prenom', 'Prénom', { auto: 'given-name', valeur: pre })}${champ('nom', 'Nom', { auto: 'family-name', valeur: reste.join(' ') })}${champ(
        'email',
        'E-mail',
        { type: 'email', auto: 'email', mode: 'email', valeur: (E.moi && E.moi.verifie && E.moi.email) || '' }
      )}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel', valeur: f0.tel || '' })}<input type="text" name="site" tabindex="-1" autocomplete="off" class="rs-cache" aria-hidden="true"><label class="case"><input type="checkbox" name="accord">J’accepte que ${esc(
        prenomDe(d.coach)
      )} garde ces informations pour ses séances.</label>${action(bouton(tier.complet ? 'M’inscrire en liste d’attente' : 'M’inscrire', 'cocher', { classe: 'bouton--principal', type: 'submit' }))}</form>`,
      'collectif'
    );
    $('#f').addEventListener('submit', inscrire);
  }
  async function inscrire(ev) {
    ev.preventDefault();
    const f = ev.target,
      v = n => f[n].value.trim();
    if (!v('prenom')) return erreurChamp(f, 'prenom', 'Écris ton prénom.');
    if (!v('nom')) return erreurChamp(f, 'nom', 'Écris ton nom.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
      return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
    if (v('tel').replace(/\D/g, '').length < 6) return erreurChamp(f, 'tel', 'Écris ton numéro de téléphone.');
    if (!f.accord.checked) return S.message({ etat: 'erreur', titre: 'Coche la case pour accepter.' });
    let r;
    try {
      r = await S.occupe(f.querySelector('[type=submit]'), () =>
        appel('inscrire', {
          c: q.get('c'),
          p: q.get('p'),
          t: q.get('t'),
          d: E.nvDate,
          tier: E.nvTier,
          prenom: v('prenom'),
          nom: v('nom'),
          email: v('email'),
          tel: v('tel'),
          accord: true,
          site: v('site')
        })
      );
    } catch (e) {
      return S.message({ etat: 'erreur', titre: e.message });
    }
    E.inscrit = r;
    entete(E.nv.titre, E.nv.club);
    page(
      `${fait(
        r.statut === 'wait' ? 'Tu es en liste d’attente' : 'C’est noté',
        `${jourLong(r.d)}, ${r.h}. ${
          r.statut === 'ok'
            ? 'La séance est confirmée.'
            : r.statut === 'wait'
              ? 'Tu es prévenu si une place se libère.'
              : 'Elle est confirmée dès qu’il y a assez d’inscrits.'
        } ${prenomDe(r.coach)} te prévient s’il y a un changement. Le lien pour te désinscrire est dans l’e-mail envoyé à ${r.mail}.`
      )}${bouton('Ajouter à mon agenda', 'agenda', { classe: 'bouton--discret rs-large', a: 'agendaNv' })}`
    );
  }
  function agendaNv() {
    const r = E.inscrit,
      m = /^(\d{1,2})\s*[h:]\s*(\d{0,2})/.exec(r.h || '') || [0, 12, 0];
    const t = +m[1] * 60 + (+m[2] || 0),
      dur =
        (/(\d+)\s*h\s*(\d*)/.exec(r.dur || '') || [0, 1, 0])
          .slice(1)
          .reduce((a, x, i) => a + (+x || 0) * (i ? 1 : 60), 0) || 60;
    E.fait = { cours: [{ d: r.d, t, annuler: r.annuler }] };
    E.choix = { nom: r.titre, duree: dur };
    E.o = { coach: r.coach, club: E.nv.club };
    agenda();
  }
  function desinscription() {
    entete('Me désinscrire', '');
    page(
      `${vide('agenda', 'Te désinscrire de cette séance ?', 'Ta place revient à la liste d’attente, et ton enseignant est prévenu.')}${action(
        bouton('Me désinscrire', 'fermer', { classe: 'bouton--danger', a: 'desinscrire' })
      )}`
    );
  }

  /* ---------- une séance partagée par un lien (ticket.js) ---------- */
  const vueTicket = window.TicketSeance({
    S,
    E,
    P,
    q,
    $,
    esc,
    jourLong,
    MOIS,
    JOURS,
    dt,
    maj,
    hTxt,
    euros,
    initiales,
    prenomDe,
    entete,
    page,
    charge,
    bouton,
    action,
    vide,
    fait,
    champ,
    erreurChamp,
    appel,
    relireMoi,
    connexion,
    agenda,
    lien: lienSeance
  });

  /* ---------- gestes ---------- */
  document.addEventListener('click', async ev => {
    const t = ev.target;
    const fo = t.closest('[data-formule]');
    if (fo) {
      const [ty, id] = fo.dataset.formule.split(':');
      const offre = E.choix && E.choix.type;
      E.choix = offres().find(x => x.type === ty && x.id === id);
      E.pris = [];
      E.jour = E.mois = '';
      E.perdu = null;
      return offre === ty ? M.ranger(CARTES, nomCarte, dessiner) : dessiner();
    }
    const fi = t.closest('[data-filtre]');
    if (fi) {
      const { filtre: k, v } = fi.dataset;
      if (k === 'tout') E.filtre = { plus: E.filtre.plus };
      else E.filtre = { ...E.filtre, [k]: v };
      return M.ranger(CARTES, nomCarte, dessiner);
    }
    const j = t.closest('[data-jour]');
    if (j) {
      E.jour = j.dataset.jour;
      E.mois = E.jour.slice(0, 7);
      E.perdu = null;
      M.jour(j, dessiner);
      return montrerHeures();
    }
    const h = t.closest('[data-heure]');
    if (h) {
      if (h.dataset.d) E.jour = h.dataset.d;
      const x = E.droit || E.choix,
        tm = +h.dataset.heure,
        i = E.pris.findIndex(p => p.d === E.jour && p.t === tm);
      E.perdu = null;
      if (i >= 0) E.pris.splice(i, 1);
      else if (parSemaine() && E.pris.some(p => lundi(p.d) === lundi(E.jour)))
        E.pris = E.pris.filter(p => lundi(p.d) !== lundi(E.jour)).concat({ d: E.jour, t: tm }); // une séance par semaine
      else if ((x.max || 1) === 1 && !E.droit) E.pris = [{ d: E.jour, t: tm }];
      else if (E.pris.length < (E.droit ? E.droit.reste : x.max)) E.pris.push({ d: E.jour, t: tm });
      else
        S.message({
          etat: 'erreur',
          titre: 'Toutes les dates sont choisies',
          detail: 'Retire-en une pour en choisir une autre.'
        });
      const posee = i < 0 && E.pris.some(p => p.d === E.jour && p.t === tm);
      M.heure(h, () => {
        dessiner();
        return posee;
      });
      if (posee && E.pris.length < maxDates()) montrerCalendrier();
      return;
    }
    const rt = t.closest('[data-retirer]');
    if (rt) {
      const [d, tm] = rt.dataset.retirer.split('|');
      E.pris = E.pris.filter(p => !(p.d === d && p.t === +tm));
      return dessiner();
    }
    const nd = t.closest('[data-nvdate]');
    if (nd) {
      E.nvDate = nd.dataset.nvdate;
      return dessinerCollectif();
    }
    const nt = t.closest('[data-nvtier]');
    if (nt) {
      E.nvTier = nt.dataset.nvtier;
      return dessinerCollectif();
    }
    const ob = t.closest('[data-objectif]');
    if (ob) {
      const v = ob.dataset.objectif;
      if (!E.objectifs.delete(v)) E.objectifs.add(v);
      return ob.setAttribute('aria-pressed', E.objectifs.has(v));
    }
    if (t.closest('[data-garder]')) return garderChoix();
    const al = t.closest('[data-aller]');
    if (al) {
      if (al.dataset.aller === 'formule') E.droit = null;
      if (al.dataset.aller !== 'connexion') E.versAvis = false;
      return aller(al.dataset.aller);
    }
    const a = t.closest('[data-a]');
    if (!a || a.disabled) return;
    const quoi = a.dataset.a;
    if (quoi === 'versDates') return aller('dates');
    if (quoi === 'versInfos') return aller('infos');
    if (quoi === 'mesFormules') {
      S.fermer($('#rs-panneau'));
      E.versAvis = E.changer = false;
      return mesFormules();
    }
    if (Object.hasOwn(vueTicket.A, quoi)) return vueTicket.A[quoi](a.dataset.v, a);
    if (Object.hasOwn(vueSuivi.A, quoi)) return vueSuivi.A[quoi](a.dataset.v);
    if (Object.hasOwn(vueSeances.A, quoi)) return vueSeances.A[quoi](a.dataset.v);
    if (quoi === 'formule') return ((E.droit = null), aller('formule'));
    if (quoi === 'agenda') return agenda();
    if (quoi === 'partager') return partager();
    if (quoi === 'formulaire') return ((E.formulaire = true), dessiner());
    if (quoi === 'mois') {
      E.mois = moisPlus(E.mois, +a.dataset.v);
      return M.mois(dessiner);
    }
    if (quoi === 'repeter')
      try {
        await S.occupe(a, repeter);
        return dessiner();
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'agendaNv') return agendaNv();
    if (quoi === 'autre') return aller('dates');
    if (quoi === 'suite')
      try {
        const x = E.droit || E.choix;
        const libre = (await S.occupe(a, suite)).find(y => creneaux(y, x.duree).length);
        if (libre) {
          E.jour = '';
          E.mois = libre.d.slice(0, 7);
        } else S.message({ etat: 'info', titre: 'Aucun créneau libre sur ces quatre semaines' });
        dessiner();
        return;
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'poser') return poser();
    if (quoi === 'prendre') {
      const [ty, id] = a.dataset.v.split(':');
      Object.assign(E, {
        droit: null,
        choix: offres().find(x => x.type === ty && x.id === id),
        pris: [],
        perdu: null,
        filtre: {}
      });
      E.jour = E.mois = '';
      return aller('formule'); // sa carte est ouverte, avec ses variantes
    }
    if (quoi === 'poser1') {
      const v = a.dataset.v,
        fid = v.slice(0, v.indexOf('|')),
        k = v.slice(fid.length + 1); // la clé d'un achat peut contenir « | »
      E.droitFiche = fid;
      E.droit = E.moi.fiches.find(f => f.id === fid).droits.find(d => d.k === k);
      const fo = (E.o.formules || []).find(x => x.id === E.droit.formule);
      E.droit = { ...E.droit, duree: (fo && fo.duree) || 60, max: E.droit.reste };
      E.pris = [];
      E.jour = E.mois = '';
      return aller('dates');
    }
    if (quoi === 'annulerSeance') return demanderAnnulation(a.dataset.v);
    if (quoi === 'compte') return monCompte();
    if (quoi === 'autreAdresse') {
      S.fermer($('#rs-panneau'));
      E.adresse = '';
      E.changer = true;
      return connexion();
    }
    if (quoi === 'mdpOublie') return mdpOublie(a);
    if (quoi === 'renvoyer') return renvoyer(a);
    if (quoi === 'deconnexion') return deconnexion(a);
    if (quoi === 'annulerOui') return annulerSeance(a);
    if (quoi === 'presence') return repondrePresence(a);
    if (quoi === 'lireAvis') return lireAvis(a);
    if (quoi === 'ficheProf') return ficheProf();
    if (quoi === 'donnerAvis') return donnerAvis(a);
    if (quoi === 'stopMail')
      try {
        await S.occupe(a, () => appel('stop', { t: jeton() }));
        return page(fait('C’est noté', 'Tu ne recevras plus ces e-mails.'));
      } catch (e) {
        return S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'annulerCours')
      try {
        const r = await S.occupe(a, () => appel('annuler', { c: q.get('c'), id: q.get('id'), t: q.get('t') }));
        page(
          fait(
            r.deja ? 'Déjà annulé' : 'Cours annulé',
            r.deja ? 'Ce cours était déjà annulé.' : 'Ton enseignant est prévenu. Le créneau est de nouveau libre.'
          )
        );
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
    if (quoi === 'desinscrire')
      try {
        const r = await S.occupe(a, () =>
          appel('desinscrire', { c: q.get('c'), p: q.get('p'), k: q.get('k'), d: q.get('d'), t: q.get('t') })
        );
        page(
          fait(
            r.deja ? 'Déjà désinscrit' : 'C’est fait',
            r.deja ? 'Tu n’étais plus inscrit à cette séance.' : 'Tu es désinscrit. Ton enseignant est prévenu.'
          )
        );
      } catch (e) {
        S.message({ etat: 'erreur', titre: e.message });
      }
  });

  /* tirer pour relire (socle/balle.js) : horaires, compte, séances et suivi ; ce qui s'écrit dans un formulaire reste */
  async function relireTout() {
    if (mode === 'seance') return $('.rs-ticket') && !vueTicket.occupe() ? vueTicket.ouvrir(true) : null;
    if (mode === 'collectif') return $('#rs-page form') ? null : collectif();
    if (mode !== 'resa' || (etape === 'suivi' && vueSuivi.dansFil())) return; // le fil se relit déjà tout seul
    if (!E.o) return demarrerResa();
    if (E.demo) return;
    const de = iso(new Date()),
      tranches = [];
    for (let d = de; d < E.fin; d = plus(d, PAS)) tranches.push(d);
    const lues = Promise.all(
      tranches.map(d => appel(`creneaux?c=${encodeURIComponent(E.c)}&k=${encodeURIComponent(E.k)}&de=${d}&n=${PAS}`))
    );
    const ici = etape,
      [l] = await Promise.all([lues, relireMoi(), relireAvis()]);
    E.o = { ...l[0], jours: l.flatMap(x => x.jours || []) };
    E.fin = plus(de, PAS * tranches.length);
    // l'écran affiché reste en place pendant qu'on relit : pas de squelette
    if (ici === 'seances') await vueSeances.lire();
    if (ici === 'suivi') await vueSuivi.lire();
    if (etape !== ici || $('#rs-page form') || document.querySelector('dialog[open]')) return;
    if (ici === 'seances') return vueSeances.ouvrir(true);
    if (/^(formule|dates|mesFormules|suivi)$/.test(ici)) aller(ici);
  }
  S.balle({
    page: '.rs-onglets, .rs-prof, .rs-parcours, .rs-page',
    zone: '.rs',
    faire: () => relireTout().catch(e => S.message({ etat: 'erreur', titre: 'Pas de réponse', detail: e.message }))
  });

  if (q.get('v') && /^(resa|collectif|seance)$/.test(mode)) lienConfirmation();
  else if (mode === 'lien') lienMail();
  else if (mode === 'annuler') annulation();
  else if (mode === 'desinscrire') desinscription();
  else if (mode === 'retrait') vueTicket.retrait();
  else if (mode === 'seance') vueTicket.ouvrir();
  else if (mode === 'collectif') collectif();
  else
    demarrerResa().then(() => {
      // retour par le lien de l'e-mail (adresse confirmée) : directement Mes formules
      if (q.has('formules') && E.moi && E.moi.verifie) mesFormules();
      if (q.has('seances')) mesSeances();
      if (q.has('suivi')) monSuivi();
    });
})();
