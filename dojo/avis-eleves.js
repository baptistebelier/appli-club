/* Nouvelle /Dojo — dojo/avis-eleves.js : « Mes avis » (Réglages, Figma 216:2) : les chiffres, puis chaque avis avec répondre, mettre
   en avant, masquer un texte en disant pourquoi ; où ils s'affichent ; le code à coller sur un site.
   Serveur : /api/coach/avis (lib/avis.js). Un avis ne se supprime pas et une note ne se change pas. */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages,
    A = window.AvisEleves,
    S = window.Socle;
  const E = { d: null, charge: false, rate: false, format: 'bloc' };
  const demo = () => D.mode !== 'live';
  const rate = e =>
    S.message({
      etat: 'erreur',
      titre: 'Pas fait',
      detail: e.status ? e.message : 'Vérifie ta connexion, puis réessaie.'
    });
  async function charger(encore) {
    if (E.charge || (E.d && !encore)) return;
    if (demo()) {
      const x = A.demo(M.nom(D.moi));
      return void (E.d = Object.assign(x, {
        site: new URL('.', document.baseURI).href,
        reglages: { fiche: true, resa: true, site: true, google: '' }
      }));
    }
    E.charge = true;
    E.rate = false;
    try {
      E.d = await D.api('/api/coach/avis');
    } catch (e) {
      E.rate = true;
    }
    DJ.redessiner();
    E.charge = false;
  }
  /* une action, puis tout revient du serveur ; en démonstration, sur place */
  async function agir(b) {
    if (!demo()) return void (E.d = await D.api('/api/coach/avis', b));
    const a = E.d.l.find(x => x.id === b.id);
    if (b.quoi === 'repondre') a.rep = b.texte;
    if (b.quoi === 'avant') a.av = b.oui;
    if (b.quoi === 'masquer') Object.assign(a, { motif: b.motif, av: false });
    if (b.quoi === 'reglages') E.d.reglages = b.reglages;
  }
  const attente = () =>
    E.rate
      ? `<p class="t-corps">Impossible de lire tes avis.</p><button class="bouton bouton--surface" type="button" data-a="relireAvisEleves"><span class="bouton__nom">Réessayer</span></button>`
      : S.attendre('Lecture de tes avis…');
  DJ.A.relireAvisEleves = () => {
    charger(true);
    DJ.redessiner();
  };
  const rond = (nom, picto, a, id, plus = '') =>
    `<button class="bouton-picto bouton-picto--creux" type="button" data-a="${a}" data-id="${esc(id)}" aria-label="${nom}" title="${nom}"${plus}>${P(picto)}</button>`;
  const pied = a =>
    `<div class="av-gestes"><button class="bouton bouton--discret bouton--petit" type="button" data-a="repondreAvis" data-id="${esc(a.id)}">${P('repondre')}<span class="bouton__nom">${a.rep ? 'Ma réponse' : 'Répondre'}</span></button>${
      a.motif
        ? rond('Remettre le texte', 'annuler', 'remettreAvis', a.id)
        : a.txt
          ? rond('Mettre en avant', 'etoile', 'avantAvis', a.id, ` aria-pressed="${!!a.av}"`) +
            rond('Signaler', 'attention', 'signalerAvis', a.id)
          : ''
    }</div>`;
  const inter = (k, nom, detail) =>
    `<label class="ligne-reglage"><span class="ligne-reglage__nom"><b class="t-corps-fort">${nom}</b>${detail ? `<span class="t-petit t-second appareil__detail">${detail}</span>` : ''}</span><span class="interrupteur"><input type="checkbox" role="switch" data-avis-ou="${k}"${E.d.reglages[k] ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;

  DJ.pageAvis = () => {
    charger();
    if (!E.d) return attente();
    const d = E.d,
      v = R.valeurs('avis-google', { google: d.reglages.google });
    const demander = `<a class="bouton bouton--principal bouton--plein" href="#/reglage/avis-demande">${P('envoyer')}<span class="bouton__nom">Demander un avis</span></a><div class="reglages__groupe">${DJ.envoiAuto('avis')}</div>`;
    return `${
      d.n
        ? `<div class="av-pile">${A.bilan(d)}${demander}<div class="av-carte av-liste">${d.l.map(a => A.rangee(a, M.nom(D.moi).split(' ')[0], pied(a))).join('')}</div></div>`
        : DJ.etat(
            'etoile',
            'Pas encore d’avis',
            'Tes élèves notent tes cours depuis /Buvette, ta page de réservation ou l’e-mail de demande.'
          ) + demander
    }${R.bloc(
      'Où ils s’affichent',
      `<div class="reglages__groupe">${inter('fiche', 'Sur ma fiche enseignant')}${inter('resa', 'Sur ma page de réservation')}${inter('site', 'Sur mon site', 'Avec le code à copier')}</div>${R.rangs(
        [
          R.rang({
            picto: 'lien',
            titre: 'Le code pour mon site',
            detail: 'Shopify ou un autre site',
            href: '#/reglage/avis-site'
          })
        ]
      )}`
    )}<form class="reglages__bloc" data-garde="avis-google"><h3 class="reglages__nom">Mes avis Google</h3>${DJ.champ('google', 'Lien de ma fiche Google', v.google, { type: 'url', aide: 'Facultatif. Proposé à l’élève une fois son avis envoyé.' })}${R.barre('avis-google')}</form>${A.regle()}`;
  };
  DJ.resumeAvis = () => (E.d && E.d.n ? `${E.d.moyenne.toLocaleString('fr-FR')} sur 5` : '');

  /* ---------- demander un avis (Figma 342:96) : l'enseignant coche, l'e-mail part tout de suite ----------
     Serveur : /api/coach/mails/avis (lib/mails-dojo.js), qui revérifie chaque élève : une demande par mois au plus. */
  const Q = { l: null, choix: null, charge: false, rate: false };
  const cleDe = x => x.c + '/' + x.id;
  async function lireDemandes(encore) {
    if (Q.charge || (Q.l && !encore) || (Q.rate && !encore)) return;
    if (demo()) {
      return void (Q.l = M.mesEleves()
        .map((e, i) => ({
          c: D.club,
          id: e.k,
          nom: M.nom(e.k),
          cours: M.historique(e.k).length,
          etat: ['pret', 'pret', 'pret', 'demande', 'sansMail'][i % 5],
          le: DJ.plus(DJ.auj(), -4)
        }))
        .filter(x => x.cours));
    }
    Q.charge = true;
    Q.rate = false;
    try {
      Q.l = (await D.api('/api/coach/mails/avis')).eleves || [];
    } catch (e) {
      Q.rate = true;
    }
    DJ.redessiner();
    Q.charge = false;
  }
  const ilYa = le => {
    const n = Math.round((DJ.date(DJ.auj()) - DJ.date(le)) / 864e5);
    return n <= 0 ? 'Demandé aujourd’hui' : n === 1 ? 'Demandé hier' : `Demandé il y a ${n} jours`;
  };
  const DITS = {
    pret: x => DJ.pluriel(x.cours, 'cours', 'cours'),
    demande: x => ilYa(x.le),
    sansMail: () => 'Pas d’adresse e-mail',
    refus: () => 'Ne veut plus de demande'
  };
  const prets = () => Q.l.filter(x => x.etat === 'pret');
  const choisis = () => prets().filter(x => !Q.choix || Q.choix.has(cleDe(x)));
  DJ.pageDemandeAvis = () => {
    lireDemandes();
    if (!Q.l)
      return Q.rate
        ? `<p class="t-corps">Impossible de lire tes élèves.</p><button class="bouton bouton--surface" type="button" data-a="relireDemandes"><span class="bouton__nom">Réessayer</span></button>`
        : S.attendre('Lecture de tes élèves…');
    const rang = { pret: 0, demande: 1, sansMail: 2, refus: 3 },
      l = Q.l
        .filter(x => x.etat !== 'donne')
        .sort((a, b) => rang[a.etat] - rang[b.etat] || b.cours - a.cours || a.nom.localeCompare(b.nom, 'fr')),
      p = prets().length,
      n = choisis().length;
    if (!l.length)
      return DJ.etat(
        'etoile',
        Q.l.length ? 'Tout le monde a donné son avis' : 'Personne à qui demander',
        Q.l.length ? 'Rien à envoyer.' : 'Un élève peut noter tes cours après sa première séance.'
      );
    return `<p class="t-corps t-second">Ceux qui n’ont pas encore donné leur avis.</p>${
      p > 1
        ? `<button class="bouton bouton--discret bouton--petit dj-tous" type="button" data-a="tousAvis"><span class="bouton__nom">${n === p ? 'Tout décocher' : 'Tout cocher'}</span></button>`
        : ''
    }<div class="reglages__groupe dj-a-demander">${l
      .map(
        x =>
          `<label class="case"${x.etat === 'pret' ? '' : ' data-non'}><span class="ligne__textes"><b class="t-corps-fort">${esc(x.nom)}</b><span class="t-petit t-second">${DITS[x.etat](x)}</span></span><input type="checkbox" data-demande="${esc(cleDe(x))}"${x.etat !== 'pret' ? ' disabled' : !Q.choix || Q.choix.has(cleDe(x)) ? ' checked' : ''}></label>`
      )
      .join(
        ''
      )}</div><button class="bouton bouton--principal bouton--plein" type="button" data-a="demanderAvis"${n ? '' : ' disabled'}>${P('envoyer')}<span class="bouton__nom">${n ? `Envoyer à ${DJ.pluriel(n, 'élève')}` : 'Coche un élève'}</span></button><a class="bouton bouton--surface bouton--plein" href="#/reglage/mail-avis"><span class="bouton__nom">Voir l’e-mail</span></a><p class="t-petit t-second">Une demande par élève et par mois, au plus.</p>`;
  };
  document.addEventListener('change', ev => {
    const i = ev.target.closest('[data-demande]');
    if (!i) return;
    Q.choix = Q.choix || new Set(prets().map(cleDe));
    Q.choix[i.checked ? 'add' : 'delete'](i.dataset.demande);
    DJ.redessiner();
  });
  DJ.A.tousAvis = () => {
    Q.choix = choisis().length === prets().length ? new Set() : null;
    DJ.redessiner();
  };
  DJ.A.relireDemandes = () => {
    lireDemandes(true);
    DJ.redessiner();
  };
  async function demander(l, bouton) {
    if (!l.length) return;
    const noms = l.slice(0, 8).map(x => x.nom),
      reste = l.length - noms.length,
      oui = await DJ.confirmer({
        titre: l.length > 1 ? `Écrire à ${l.length} élèves ?` : `Demander son avis à ${l[0].nom} ?`,
        texte: `${l.length > 1 ? `${noms.join(', ')}${reste > 0 ? ` et ${DJ.pluriel(reste, 'autre')}` : ''}. ` : ''}L’e-mail part tout de suite : une étoile à toucher, un mot s’il veut.`,
        oui: 'Envoyer',
        non: 'Pas maintenant'
      });
    if (!oui) return;
    if (demo()) return S.message({ etat: 'info', titre: 'Démonstration', detail: 'Rien n’est envoyé.' });
    try {
      const r = await S.occupe(bouton, () =>
        D.api('/api/coach/mails/avis', { ids: l.map(x => ({ c: x.c, id: x.id })) })
      );
      S.message(
        r.envoyes
          ? { etat: 'reussi', titre: DJ.pluriel(r.envoyes, 'demande envoyée', 'demandes envoyées') }
          : { etat: 'info', titre: 'Rien à envoyer', detail: 'Déjà demandé ce mois-ci, ou avis déjà donné.' }
      );
      Q.choix = null;
    } catch (e) {
      rate(e);
    }
    lireDemandes(true);
  }
  DJ.A.demanderAvis = (d, a) => demander(choisis(), a.isConnected ? a : null);
  /* sur la fiche d'un élève : où en est son avis */
  const sien = k => {
    lireDemandes();
    return (Q.l || []).find(x => x.c === D.club && x.id === k);
  };
  DJ.avisDe = k => {
    const x = sien(k);
    return !x ? '' : x.note ? `${x.note} sur 5` : x.etat === 'demande' ? ilYa(x.le) : '';
  };
  DJ.avisADemander = k => {
    const x = sien(k);
    return x && x.etat === 'pret' ? DJ.prenom(x.nom) : '';
  };
  DJ.A.demanderSonAvis = (d, a) => demander([sien(a.dataset.k)].filter(Boolean), a);

  /* ---------- le code pour un site ---------- */
  const FORMATS = [
    ['bloc', 'Grand bloc'],
    ['citation', 'Citation'],
    ['badge', 'Badge']
  ];
  const cle = () => `${D.club}/${D.moi}`;
  const code = () =>
    `<div data-avis="${cle()}" data-format="${E.format}"></div>\n<script src="${E.d.site}avis-site.js" async></script>`;
  DJ.pageAvisSite = () => {
    charger();
    if (!E.d) return attente();
    const u = `avis.html?f=${E.format}&${demo() ? 'demo=1' : `c=${encodeURIComponent(D.club)}&k=${encodeURIComponent(D.moi)}`}`;
    return `<p class="t-corps t-second">Il se met à jour tout seul à chaque nouvel avis.</p><div class="segments" role="radiogroup" aria-label="Format">${FORMATS.map(
      ([k, n]) =>
        `<button class="segment" type="button" role="radio" aria-checked="${k === E.format}" data-a="formatAvis" data-v="${k}">${n}</button>`
    ).join('')}</div>${
      E.d.n
        ? `<iframe class="av-cadre" title="Aperçu des avis" src="${esc(u)}" data-avis-cadre></iframe>`
        : '<p class="t-corps">L’aperçu arrive avec ton premier avis. D’ici là, rien ne s’affiche sur ton site.</p>'
    }${R.bloc(
      'Le code à coller',
      `<pre class="av-code" tabindex="0">${esc(code())}</pre><button class="bouton bouton--principal bouton--plein" type="button" data-a="copierCodeAvis">${P('document')}<span class="bouton__nom">Copier le code</span></button><p class="t-petit t-second">Dans Shopify : Boutique en ligne, Personnaliser, Ajouter une section, Liquid personnalisé, puis colle le code.</p>`
    )}`;
  };
  DJ.A.formatAvis = d => {
    E.format = d.v;
    DJ.redessiner();
  };
  DJ.A.copierCodeAvis = async () => {
    try {
      await navigator.clipboard.writeText(code());
      S.message({ etat: 'reussi', titre: 'Code copié', local: true });
    } catch (e) {
      S.message({ etat: 'erreur', titre: 'Copie impossible', detail: 'Sélectionne le code et copie-le à la main.' });
    }
  };
  window.addEventListener('message', ev => {
    const c = document.querySelector('[data-avis-cadre]');
    if (c && ev.source === c.contentWindow && ev.data && ev.data.avis === 'hauteur')
      c.style.height = Math.min(6000, +ev.data.h || 0) + 'px';
  });

  /* ---------- gestes ---------- */
  const faire = async (bouton, b, titre) => {
    try {
      await S.occupe(bouton, () => agir(b));
    } catch (e) {
      return rate(e);
    }
    DJ.fermerPanneau();
    DJ.redessiner();
    if (titre) S.message({ etat: 'reussi', titre });
  };
  const un = id => E.d.l.find(x => x.id === id);
  DJ.A.avantAvis = (d, a) => {
    const oui = !un(d.id).av;
    return faire(a, { quoi: 'avant', id: d.id, oui }, oui ? 'Avis mis en avant' : 'Avis remis à sa place');
  };
  DJ.A.remettreAvis = (d, a) => faire(a, { quoi: 'masquer', id: d.id, motif: '' }, 'Texte affiché de nouveau');
  DJ.A.repondreAvis = d => {
    const a = un(d.id),
      p = DJ.panneau(
        `Répondre à ${a.p || 'cet élève'}`,
        `${A.rangee({ ...a, rep: '' }, '')}${DJ.champ('reponse', 'Ta réponse', a.rep || '', { long: true, lignes: 4, max: 600 })}`,
        `<button class="bouton bouton--principal bouton--plein" type="button" data-ok>${P('envoyer')}<span class="bouton__nom">Publier ma réponse</span></button>${a.rep ? '<button class="bouton bouton--discret bouton--plein" type="button" data-retirer><span class="bouton__nom">Retirer ma réponse</span></button>' : ''}`,
        { sous: 'Visible de tous, sous son avis' }
      ),
      envoyer = (b, texte) =>
        faire(b, { quoi: 'repondre', id: d.id, texte }, texte ? 'Réponse publiée' : 'Réponse retirée');
    p.querySelector('[data-ok]').onclick = ev => {
      const texte = p.querySelector('[name="reponse"]').value.trim();
      if (!texte) return S.message({ etat: 'erreur', titre: 'Écris ta réponse.' });
      envoyer(ev.currentTarget, texte);
    };
    if (a.rep) p.querySelector('[data-retirer]').onclick = ev => envoyer(ev.currentTarget, '');
  };
  DJ.A.signalerAvis = d => {
    const p = DJ.panneau(
      'Masquer ce texte',
      `<p class="t-corps">Seulement s’il dépasse les limites. Le motif s’affiche à la place du texte, et la note compte toujours.</p><div class="liste">${A.MOTIFS.map(([k, n]) => `<button class="ligne" type="button" data-motif="${k}"><span class="ligne__textes"><span class="ligne__titre">${n}</span></span>${P('droite', 'ligne__chevron')}</button>`).join('')}</div>`,
      '',
      { sous: 'Un avis négatif reste affiché : réponds-lui plutôt' }
    );
    p.querySelectorAll('[data-motif]').forEach(b => {
      b.onclick = () => faire(b, { quoi: 'masquer', id: d.id, motif: b.dataset.motif }, 'Texte masqué');
    });
  };
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-avis-ou]');
    if (!i) return;
    try {
      await S.bascule(i, on => agir({ quoi: 'reglages', reglages: { ...E.d.reglages, [i.dataset.avisOu]: on } }));
    } catch (e) {
      rate(e);
    }
  });
  R.garder('avis-google', async v => {
    await agir({ quoi: 'reglages', reglages: { ...E.d.reglages, google: v.google.trim() } });
    return { titre: v.google.trim() ? 'Lien enregistré' : 'Lien retiré' };
  });
})();
