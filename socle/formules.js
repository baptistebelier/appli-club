/* Socle — formules.js : « Ma formule », la même dans les quatre applis (Figma, page 258:2, version A).
   La formule en cours, ce qu'on utilise, comparer, changer, annuler. Les chiffres et les prix viennent du serveur
   (/api/formules/catalogue et /api/formules/moi) : rien n'est écrit ici en double. On paie et on annule dans la boutique.
   Chaque appli la branche dans ses Réglages : MaFormule.brancher({ appli, connecte(), qui(), connexion(), club(), page(id),
   aller(vue, id), redessiner() }), puis range MaFormule.PAGES parmi ses pages. administration.js s'appuie sur ce fichier. */
(function () {
  const doc = document,
    P = (n, c) => window.Socle.picto(n, 'picto' + (c ? ' ' + c : '')),
    esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
    GRACE = 7,
    JOUR = 864e5;
  let C = null;

  /* ---------- petits outils ---------- */
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const enJour = (ms, o) =>
    new Date(ms).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', ...o }).replace(/^1 /, '1er ');
  /* « 14 mars », « 14 mars 2027 » si ce n'est pas l'année en cours */
  const date = (ms, annee) =>
    enJour(ms, {
      day: 'numeric',
      month: 'long',
      ...(annee || enJour(ms, { year: 'numeric' }) !== enJour(Date.now(), { year: 'numeric' })
        ? { year: 'numeric' }
        : {})
    });
  const euros = n => n + ' €';
  const enListe = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0] || '');

  /* ---------- le serveur ---------- */
  async function demander(url, corps) {
    let r;
    try {
      r = await fetch(url, {
        credentials: 'include',
        ...(corps
          ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) }
          : {})
      });
    } catch (e) {
      throw Object.assign(new Error('Pas de réseau. Réessaie dans un instant.'), { status: 0 });
    }
    const d = await r.json().catch(() => null);
    if (!r.ok || !d)
      throw Object.assign(new Error((d && d.error) || 'Le serveur ne répond pas.'), {
        status: r.ok ? 502 : r.status,
        ancien: !!(d && d.ancien)
      });
    return d;
  }
  /* une lecture gardée le temps de la visite : { d, e, t } ; relue derrière l'écran quand elle a vieilli */
  const LU = new Map(),
    VIEUX = 3 * 6e4;
  function lire(url, apres) {
    let x = LU.get(url);
    if (x && (x.attend || (x.e && !x.d) || Date.now() - x.t < VIEUX)) return x;
    const n = { d: x && x.d, e: null, t: Date.now(), attend: true };
    LU.set(url, n);
    demander(url)
      .then(
        d => (n.d = d),
        e => {
          n.e = e;
          // un droit perdu ne laisse rien à l'écran ; une panne garde ce qui était déjà lu
          if (e.status === 401 || e.status === 403) n.d = null;
        }
      )
      .then(() => {
        n.attend = false;
        n.t = Date.now();
        if (LU.get(url) === n) (apres || C.redessiner)();
      });
    return n;
  }
  const oublier = debut => [...LU.keys()].forEach(k => k.startsWith(debut) && LU.delete(k));
  /* retour du réseau, ou retour de la boutique : on relit */
  addEventListener('online', () => {
    let l = false;
    LU.forEach((x, k) => x.e && ((l = true), LU.delete(k)));
    if (l && C) C.redessiner();
  });
  doc.addEventListener('visibilitychange', () => {
    const x = C && !doc.hidden && LU.get(adresseMoi());
    if (!x || x.attend || Date.now() - x.t < 15e3) return;
    x.t = 0;
    lire(adresseMoi());
  });

  /* ---------- qui je suis ---------- */
  const adresseMoi = () => (C.appli === 'vestiaire' ? '/api/me' : '/api/formules/moi?appli=' + C.appli);
  const catalogue = () => lire('/api/formules/catalogue');
  const moi = () => (C.connecte() ? lire(adresseMoi()) : { d: null, e: null });
  const MARQUE = 'formules-admin';
  /* administrateur : le serveur le dit ; en attendant sa réponse, ce qu'il a dit la dernière fois pour ce compte (le groupe
     ne pousse pas la page en arrivant). Ce n'est qu'un affichage : chaque adresse est refusée aux autres par le serveur. */
  function admin() {
    if (!C || !C.connecte()) return false;
    const { d } = moi();
    try {
      if (!d) return localStorage.getItem(MARQUE) === String(C.qui());
      const oui = !!(C.appli === 'vestiaire' ? d.user && d.user.admin : d.admin);
      if (oui) localStorage.setItem(MARQUE, C.qui());
      else localStorage.removeItem(MARQUE);
      return oui;
    } catch (e) {
      return !!(d && (d.admin || (d.user && d.user.admin)));
    }
  }
  /* ma formule dans cette appli ; dans /Buvette, celle du club ouvert */
  const mienne = d => {
    const x = d && d.applis && d.applis[C.appli];
    return C.appli === 'buvette' ? (x || []).find(y => y.club.id === C.club()) || null : x || null;
  };
  const formuleDe = (a, id) => a.formules.find(f => f.id === id);

  /* ---------- briques ---------- */
  const bloc = (titre, corps) =>
    `<section class="reglages__bloc">${titre ? `<h3 class="reglages__nom">${esc(titre)}</h3>` : ''}${corps}</section>`;
  const rangs = l => `<div class="liste rangs">${l.filter(Boolean).join('')}</div>`;
  /* { picto, avant, titre, detail, valeur, plus, href, dehors, geste, data, choisi, danger } */
  const rang = o => {
    const dedans = `${o.avant || (o.picto ? P(o.picto) : '')}<span class="ligne__textes"><span class="ligne__titre">${esc(o.titre)}</span>${o.detail ? `<span class="ligne__detail">${esc(o.detail)}</span>` : ''}</span>${o.plus || ''}${o.valeur ? `<span class="t-petit t-second rang__valeur">${esc(o.valeur)}</span>` : ''}${o.href || o.geste ? P(o.dehors ? 'lien' : 'droite', 'ligne__chevron') : ''}`,
      c = `class="ligne${o.danger ? ' fo-danger' : ''}"${o.choisi ? ' aria-selected="true"' : ''}`;
    if (o.href)
      return `<a ${c} href="${esc(o.href)}"${o.dehors ? ' target="_blank" rel="noopener"' : ''}>${dedans}</a>`;
    return o.geste
      ? `<button ${c} type="button" data-fo="${o.geste}"${o.data || ''}>${dedans}</button>`
      : `<div ${c}>${dedans}</div>`;
  };
  const lien = (nom, href, genre = 'surface', dehors) =>
    `<a class="bouton bouton--${genre} bouton--plein fo-bouton" href="${esc(href)}"${dehors ? ' target="_blank" rel="noopener"' : ''}><span class="bouton__nom">${esc(nom)}</span></a>`;
  const bouton = (nom, geste, genre = 'surface', data = '') =>
    `<button class="bouton bouton--${genre} bouton--plein fo-bouton" type="button" data-fo="${geste}"${data}><span class="bouton__nom">${esc(nom)}</span></button>`;
  /* un titre en Anton et une phrase : ce qui va se passer */
  const dit = (titre, texte) =>
    `<section class="carte fo-dit"><h3 class="t-section">${esc(titre)}</h3><p>${esc(texte)}</p></section>`;
  const note = t => `<p class="t-petit t-second fo-note">${esc(t)}</p>`;
  const etat = (picto, titre, texte, apres = '', genre = '') =>
    `<div class="etat${genre ? ' etat--' + genre : ''}">${window.Socle.ko(picto) || `<span class="etat__signe">${P(picto)}</span>`}<p class="etat__titre">${esc(titre)}</p>${texte ? `<p class="etat__texte">${esc(texte)}</p>` : ''}${apres}</div>`;
  /* ce qui n'est pas arrivé : hors ligne, ou serveur en panne ; « Réessayer » relit cette adresse */
  const panne = (e, url, titre, texte, horsLigne) => {
    const re = `<button class="bouton bouton--surface" type="button" data-fo="relire" data-u="${esc(url)}"><span class="bouton__nom">Réessayer</span></button>`;
    if (e.status === 403) return etat('cadenas', 'Réservé aux administrateurs', 'Ce compte n’a pas ce droit.');
    return e.status === 0
      ? etat('horsligne', 'Tu es hors ligne', horsLigne, re)
      : etat('attention', titre, texte, re, 'erreur');
  };
  /* l'attente, à la taille de ce qui arrive : une carte foncée, puis des lignes */
  const attente = (tete, n = 3) => {
    const os = (l, h) => `<span class="os" style="--l:${l}${h ? ';--h:' + h : ''}"></span>`;
    return `<div class="squelette" role="status" aria-label="Chargement">${tete ? `<div class="os-bloc os-bloc--carte os-bloc--fonce" style="--haut:${tete}">${os('35%')}${os('50%', '2rem')}${os('60%')}</div>` : ''}<div class="os-rangs">${`<div>${os('45%')}</div>`.repeat(n)}</div></div>`;
  };

  /* ---------- dire une formule ---------- */
  /* « Payé jusqu'au 14 mars 2027 », sous le nom de la formule */
  function echeance(e) {
    if (e.source === 'admin')
      return C.appli === 'buvette' ? 'Offert au bureau par /RAM' : 'Parce que tu es administrateur';
    if (e.source === 'club') return 'Offert par ' + (e.club || 'ton club');
    if (e.source === 'offert') return e.fin ? 'Offert jusqu’au ' + date(e.fin, true) : 'Offert, sans limite de durée';
    if (e.source === 'achat')
      return e.grace
        ? 'Ouvert jusqu’au ' + date(e.fin + GRACE * JOUR, true)
        : (e.formule === 'pass' ? 'Ouvert jusqu’au ' : 'Payé jusqu’au ') + date(e.fin, true);
    if (e.source === 'aucune') return 'Choisis une formule pour créer un événement';
    return C.appli === 'pista' ? 'Un événement complet offert' : 'Sans limite de durée';
  }
  const tete = (sur, nom, sous) =>
    `<section class="fo-tete"><p class="t-petit-fort">${esc(sur)}</p><p class="fo-tete__nom">${esc(nom)}</p>${sous ? `<p>${esc(sous)}</p>` : ''}</section>`;
  /* la valeur de la ligne « Ma formule » */
  function valeur() {
    if (!C || !C.connecte()) return '';
    if (C.appli === 'vestiaire') return 'Tout est inclus';
    const d = moi().d,
      e = mienne(d);
    if (!e) return '';
    return d.admin && C.appli !== 'buvette' ? 'Tout est ouvert' : e.nom || 'Aucune';
  }
  /* ce qu'on utilise : une barre quand il y a une limite */
  const usage = l =>
    `<section class="carte fo-usage"><h3 class="t-carte">Ce que ${C.appli === 'buvette' ? 'le club utilise' : 'tu utilises'}</h3>${l
      .map(u => {
        const libre = u.permis === null,
          plein = !libre && u.utilise >= u.permis;
        return `<div class="fo-usage__ligne"${plein ? ' data-plein' : ''}><p><span>${esc(u.nom)}</span><b>${libre ? `${u.utilise}, sans limite` : `${u.utilise} sur ${u.permis}${plein ? ', complet' : ''}`}</b></p>${libre ? '' : `<span class="fo-jauge" aria-hidden="true"><i style="width:${u.permis ? Math.min(100, (100 * u.utilise) / u.permis) : 100}%"></i></span>`}</div>`;
      })
      .join('')}</section>`;
  /* la formule du dessus qui se paie au mois ; le Pass, lui, est dans le comparatif */
  const suivante = (a, e) => (e.superieures || []).map(id => formuleDe(a, id)).find(f => f && f.prix.mois) || null;
  /* ce que la formule f ajoute à celle qu'on a : [[titre, detail]] */
  function ajoute(a, de, f) {
    const l = a.comparatif.filter(c => c.cle !== 'jours').map(c => [c.nom, c.valeurs[de], c.valeurs[f.id]]),
      sans = l.filter(([, x, y]) => y === null && x !== null).map(([n]) => n);
    return [
      ...(sans.length
        ? [[cap(enListe(sans.map((n, i) => (i ? n.charAt(0).toLowerCase() + n.slice(1) : n)))), 'Sans limite']]
        : []),
      ...l.filter(([, x, y]) => y === true && !x).map(([n]) => [n, ''])
    ];
  }
  const parMois = f => `${euros(f.prix.mois)} par mois`;
  const accesDe = x =>
    `${{ gratuit: 'Gratuit', pass: 'Pass', pro: 'Pro', club: 'Club', clubplus: 'Club +' }[x.formule] || ''}${x.fin ? ', jusqu’au ' + date(x.fin, true) : ', sans limite'}`;

  /* ---------- « Ma formule » ---------- */
  function sansCompte() {
    const c = catalogue(),
      a = c.d && c.d.applis && c.d.applis[C.appli];
    return (
      etat(
        'cadenas',
        'Connecte-toi pour voir ta formule',
        'Tu regardes une démonstration.',
        lien('Se connecter', C.connexion(), 'principal')
      ) + (a ? rangs([rang({ picto: 'tableau', titre: 'Comparer les formules', href: C.page('comparer') })]) : '')
    );
  }
  /* lit ce qu'il faut, puis dessine : f(ma formule, l'appli du catalogue, la réponse entière) */
  function avec(f) {
    if (!C.connecte()) return sansCompte();
    const m = moi(),
      c = catalogue(),
      e = m.d && mienne(m.d),
      a = c.d && c.d.applis && c.d.applis[C.appli];
    if (e && a) return f(e, a, m.d);
    if (m.attend || c.attend) return attente('8.5rem');
    const err = m.e || c.e || { status: 502 };
    return panne(
      err,
      m.e || !e ? adresseMoi() : '/api/formules/catalogue',
      'Ta formule ne s’affiche pas',
      'Le serveur ne répond pas. Tes droits n’ont pas changé.',
      'Ta formule reste la même. Elle s’affichera au retour du réseau.'
    );
  }
  const comparerRang = () => rang({ picto: 'tableau', titre: 'Comparer les formules', href: C.page('comparer') });
  function achats(e, a) {
    const f = formuleDe(a, e.formule),
      // un achat au mois se termine dans le mois : au-delà, l'année est déjà payée
      mois = e.achat && f && f.prix.an && e.gerer && !e.grace && e.achat.fin - Date.now() < 45 * JOUR;
    return rangs([
      comparerRang(),
      mois &&
        rang({
          picto: 'agenda',
          titre: 'Passer à l’année',
          detail: `${euros(f.prix.an)} au lieu de ${euros(12 * f.prix.mois)}`,
          href: C.page('annee')
        }),
      e.gerer &&
        rang({
          picto: 'interdit',
          titre: C.appli === 'buvette' ? 'Annuler l’abonnement' : 'Annuler mon abonnement',
          detail: `${C.appli === 'buvette' ? 'Le club garde' : 'Tu gardes'} ${formuleDe(a, e.achat.formule).nom} jusqu’au ${date(e.achat.fin)}`,
          href: C.page('annuler')
        }),
      e.gerer &&
        rang({
          picto: 'argent',
          titre: C.appli === 'buvette' ? 'Achats du club' : 'Mes achats',
          detail: 'Dans la boutique',
          href: e.gerer,
          dehors: true
        })
    ]);
  }
  function page(e, a, d) {
    if (C.appli === 'buvette' && !e.gere)
      return (
        tete('La formule de ton club', e.nom, e.club.nom) +
        dit('Tu n’as rien à payer', 'C’est le bureau du club qui choisit la formule et qui la règle.')
      );
    if (d.admin && C.appli !== 'buvette')
      return (
        tete('Ta formule', 'Tout est ouvert', 'Parce que tu es administrateur') +
        dit(
          'Rien à acheter, rien à annuler',
          'Tu as Pro dans /Pista et /Dojo, et Club + dans les clubs dont tu es au bureau.'
        ) +
        (e.usage.length ? usage(e.usage) : '') +
        achats(e, a)
      );
    const f = suivante(a, e),
      plus = f ? ajoute(a, e.formule || 'gratuit', f) : [],
      deux = e.achat && e.offert,
      paye = formuleDe(a, e.formule);
    return (
      tete(C.appli === 'buvette' ? e.club.nom : 'Ta formule', e.nom || 'Aucune', echeance(e)) +
      (e.grace && paye
        ? dit(
            'Sept jours de plus',
            `Tout reste ouvert jusqu’au ${date(e.fin + GRACE * JOUR)}. Ensuite ${C.appli === 'buvette' ? 'le club passe' : 'tu passes'} à ${a.formules[0].nom}, et ${RESTE[C.appli][0]}`
          ) + lien(`Reprendre ${e.nom}, ${parMois(paye)}`, e.boutique, 'principal', true)
        : '') +
      (e.source === 'club'
        ? dit('Tu n’as rien à payer', `Tant que ${e.club || 'ton club'} garde Club +, tu as /Dojo Pro.`)
        : e.source === 'offert' && !e.achat
          ? note(`${C.appli === 'buvette' ? 'Le club n’a' : 'Tu n’as'} rien à payer et rien à annuler.`)
          : e.source === 'admin'
            ? note('Le club n’a rien à payer et rien à annuler.')
            : '') +
      (e.usage.length ? usage(e.usage) : '') +
      (deux
        ? bloc(
            'D’où vient ton accès',
            rangs([
              rang({ picto: 'argent', titre: 'Acheté', detail: accesDe(e.achat) }),
              rang({ picto: 'etoile', titre: 'Offert', detail: accesDe(e.offert) })
            ])
          )
        : '') +
      (f && !e.grace ? lien(`Passer à ${f.nom}, ${parMois(f)}`, C.page('passer-' + f.id), 'principal') : '') +
      (plus.length
        ? bloc(
            'Avec ' + f.nom,
            rangs(
              plus.map(([titre, detail]) =>
                rang({ avant: `<span class="fo-coche">${P('cocher')}</span>`, titre, detail })
              )
            )
          )
        : '') +
      achats(e, a) +
      (e.formule === 'pass' ? note('Le Pass s’arrête tout seul, il n’y a rien à annuler.') : '')
    );
  }
  /* ce qui reste quand la formule s'arrête, puis ce qui change */
  const RESTE = {
    pista: ['tes tournois restent.', () => 'Tes tournois restent, tu peux toujours les ouvrir et les modifier.'],
    dojo: [
      'tes élèves restent.',
      v =>
        `Tes élèves et tes groupes restent, mais tu n’en ajoutes plus au-delà de ${v.eleves} et de ${v.groupes}. La réservation en ligne s’arrête.`
    ],
    buvette: [
      'ses adhérents restent.',
      v => `Les adhérents validés le restent, mais le bureau n’en valide plus au-delà de ${v.adherents}.`
    ]
  };
  /* /Vestiaire n'a pas de formule : tout le dit, sans rien à choisir */
  const vestiaire = () =>
    tete('/Vestiaire', 'Tout est inclus', 'Rien à choisir, rien à payer.') +
    bloc(
      'Dans /Vestiaire',
      rangs(
        ['Tes casiers', 'Le calendrier', 'Projets et objectifs', 'Le bilan', 'Les amis'].map(titre =>
          rang({ avant: `<span class="fo-coche">${P('cocher')}</span>`, titre })
        )
      )
    );

  /* ---------- comparer ---------- */
  const dire = v =>
    v === true
      ? `<span class="fo-coche">${P('cocher')}</span><span class="lecteur">Oui</span>`
      : v === false || v === undefined
        ? '<span class="t-second">Non</span>'
        : v === null
          ? 'Illimité'
          : esc(v);
  function comparer() {
    const c = catalogue(),
      a = c.d && c.d.applis && c.d.applis[C.appli];
    if (!a)
      return c.attend
        ? attente('', 6)
        : panne(
            c.e || { status: 502 },
            '/api/formules/catalogue',
            'Le comparatif ne s’affiche pas',
            'Le serveur ne répond pas. Rien n’a changé.',
            'Le comparatif s’affichera au retour du réseau.'
          );
    const d = moi().d,
      e = mienne(d),
      ici = e ? e.formule : '',
      peut = e && (C.appli !== 'buvette' || e.gere) && !d.admin,
      dela = f => (f.id === ici ? ' data-ici' : ''),
      ligne = (nom, val) =>
        `<tr class="fo-table__nom"><th scope="rowgroup" colspan="${a.formules.length}">${esc(nom)}</th></tr><tr>${a.formules.map(f => `<td${dela(f)}>${val(f)}</td>`).join('')}</tr>`,
      prix =
        C.appli === 'pista'
          ? [
              ligne('Prix', f => euros(f.prix.unique || f.prix.mois || 0)),
              ligne('Rythme', f => (f.prix.unique ? 'Une fois' : f.prix.mois ? 'Par mois' : 'Offert')),
              ligne('Ou par an', f => (f.prix.an ? euros(f.prix.an) : '<span class="t-second">Non</span>'))
            ]
          : [ligne('Prix par mois', f => euros(f.prix.mois || 0)), ligne('Prix par an', f => euros(f.prix.an || 0))],
      droits = a.comparatif.map(x =>
        x.cle === 'jours'
          ? ligne('Durée', f => (x.valeurs[f.id] ? x.valeurs[f.id] + ' jours' : 'Sans limite'))
          : ligne(x.nom, f => dire(x.valeurs[f.id]))
      ),
      choix = peut ? (e.superieures || []).map(id => formuleDe(a, id)).filter(Boolean) : [],
      fort = peut && suivante(a, e);
    return `<div class="fo-table"><table style="--n:${a.formules.length}"><thead><tr>${a.formules.map(f => `<th scope="col"${dela(f)}><span class="fo-table__titre">${esc(f.nom)}</span>${f.id === ici ? `<span class="fo-table__ici">${C.appli === 'buvette' ? 'Le club' : 'La tienne'}</span>` : ''}</th>`).join('')}</tr></thead><tbody>${prix.concat(droits).join('')}</tbody></table></div>${choix
      .slice()
      .sort((x, y) => (y === fort) - (x === fort))
      .map(f =>
        lien(
          f.prix.unique ? `Prendre un ${f.nom}, ${euros(f.prix.unique)}` : `Passer à ${f.nom}, ${parMois(f)}`,
          C.page('passer-' + f.id),
          f === fort ? 'principal' : 'surface'
        )
      )
      .join(
        ''
      )}${peut && e.gerer ? lien('Annuler l’abonnement', C.page('annuler'), 'discret') : ''}${C.connecte() ? '' : lien('Se connecter', C.connexion(), 'principal')}`;
  }

  /* ---------- changer ---------- */
  const dejaLa = () => etat('cocher', 'Rien à changer ici', '', lien('Voir la formule', C.page('formule')));
  const gere = e => C.appli !== 'buvette' || e.gere;
  const passer = id => () =>
    avec((e, a) => {
      const f = formuleDe(a, id);
      if (!f || !gere(e) || !(e.superieures || []).includes(id)) return dejaLa();
      const avant = formuleDe(a, e.formule || a.formules[0].id),
        jours = avant && avant.prix.mois ? Math.floor((30 * avant.prix.mois) / f.prix.mois) : 0;
      return (
        dit(f.prix.unique ? `${euros(f.prix.unique)}, une fois` : parMois(f), f.resume) +
        (e.gerer && e.achat && C.appli === 'buvette'
          ? dit(
              'Les jours payés comptent',
              `Le temps qui reste est converti au prix de ${f.nom} : 30 jours de ${avant.nom} donnent ${jours} jours de ${f.nom}.`
            )
          : '') +
        (e.gerer && e.achat && !e.grace
          ? dit(
              'Pense à annuler ' + formuleDe(a, e.achat.formule).nom,
              'L’ancien abonnement ne s’arrête pas tout seul : sans ça, les deux seraient prélevés.'
            )
          : '') +
        (f.prix.unique
          ? dit(
              'Rien à annuler',
              `Le Pass s’arrête tout seul au bout de ${a.comparatif.find(x => x.cle === 'jours').valeurs[id]} jours.`
            )
          : '') +
        lien('Continuer dans la boutique', e.boutique, 'principal', true) +
        lien('Garder ' + (avant ? avant.nom : 'ma formule'), C.page('formule')) +
        note('Tu paies dans la boutique, jamais ici.')
      );
    });
  const annee = () =>
    avec((e, a) => {
      const f = e.achat && formuleDe(a, e.achat.formule);
      if (!f || !f.prix.an || !gere(e)) return dejaLa();
      const x = new Date(e.achat.fin);
      x.setFullYear(x.getFullYear() + 1);
      return (
        dit(`${euros(f.prix.an)} par an`, `Au lieu de ${euros(12 * f.prix.mois)} en payant chaque mois.`) +
        dit(
          'Rien n’est perdu',
          `L’année s’ajoute après le ${date(e.achat.fin)} : ${C.appli === 'buvette' ? 'l’accès du club' : 'ton accès'} irait jusqu’au ${date(+x, true)}.`
        ) +
        dit(
          'Pense à annuler le mois',
          'L’abonnement au mois ne s’arrête pas tout seul : sans ça, les deux seraient prélevés.'
        ) +
        lien('Continuer dans la boutique', e.boutique, 'principal', true) +
        lien('Garder le mois', C.page('formule')) +
        note('Tu paies dans la boutique, jamais ici.')
      );
    });

  /* ---------- annuler ---------- */
  const annuler = () =>
    avec((e, a, d) => {
      if (!e.gerer || !e.achat || !gere(e))
        return etat('cocher', 'Rien à annuler', '', lien('Voir la formule', C.page('formule')));
      const nom = formuleDe(a, e.achat.formule).nom,
        fin = e.achat.fin,
        club = C.appli === 'buvette',
        libre = a.formules[0],
        limites = Object.fromEntries(a.comparatif.map(x => [x.cle, x.valeurs[libre.id]])),
        // un accès offert qui va plus loin prend la suite
        suite = d.admin || (e.offert && (!e.offert.fin || e.offert.fin > fin));
      return (
        (e.grace
          ? ''
          : dit('Jusqu’au ' + date(fin), `Rien ne change, ${club ? 'le club garde' : 'tu gardes'} ${nom}.`)) +
        (suite
          ? dit(
              'Ensuite',
              d.admin && !club
                ? 'Tout reste ouvert, parce que tu es administrateur.'
                : `L’accès offert prend la suite : ${accesDe(e.offert || { formule: e.formule, fin: 0 })}.`
            )
          : dit(
              `Du ${date(fin + JOUR)} au ${date(fin + GRACE * JOUR)}`,
              'Sept jours de plus, pour finir tranquillement.'
            ) +
            dit('Ensuite', `${club ? 'Le club passe' : 'Tu passes'} à ${libre.nom}. ${RESTE[C.appli][1](limites)}`)) +
        lien('Annuler dans la boutique', e.gerer, 'danger', true) +
        lien('Garder ' + nom, C.page('formule')) +
        note(
          `${club ? 'Le club pourra' : 'Tu pourras'} reprendre quand ${club ? 'il' : 'tu'} ${club ? 'veut' : 'veux'}.`
        )
      );
    });

  /* ---------- gestes ---------- */
  const GESTES = {
    relire: d => {
      LU.delete(d.u);
      C.redessiner();
    }
  };
  doc.addEventListener('click', ev => {
    const b = ev.target.closest('[data-fo]');
    if (!b || b.disabled || !GESTES[b.dataset.fo]) return;
    ev.preventDefault();
    window.Socle.geste(b, () => GESTES[b.dataset.fo](b.dataset, b));
  });

  /* les pages : { id: [nom, dessin, page mère] } */
  const PAGES = appli => ({
    formule: [
      appli === 'buvette' ? 'Formule du club' : 'Ma formule',
      () => (C.appli === 'vestiaire' ? vestiaire() : avec(page))
    ],
    ...(appli === 'vestiaire'
      ? {}
      : {
          comparer: ['Les formules', comparer, 'formule'],
          ...(appli === 'pista' ? { 'passer-pass': ['Prendre un Pass', passer('pass'), 'formule'] } : {}),
          ...(appli === 'buvette'
            ? {
                'passer-club': ['Passer à Club', passer('club'), 'formule'],
                'passer-clubplus': ['Passer à Club +', passer('clubplus'), 'formule']
              }
            : { 'passer-pro': ['Passer à Pro', passer('pro'), 'formule'] }),
          annee: ['Passer à l’année', annee, 'formule'],
          annuler: ['Annuler l’abonnement', annuler, 'formule']
        })
  });

  window.MaFormule = {
    brancher: c => (C = c),
    PAGES,
    valeur,
    admin,
    /* ce que partage administration.js */
    socle: {
      C: () => C,
      GESTES,
      P,
      esc,
      date,
      enJour,
      cap,
      demander,
      lire,
      LU,
      oublier,
      moi,
      adresseMoi,
      bloc,
      rangs,
      rang,
      lien,
      bouton,
      dit,
      note,
      etat,
      panne,
      attente
    }
  };
})();
