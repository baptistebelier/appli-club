/* Nouvelle /Dojo — dojo/places.js : les places d'une séance, y ajouter un élève, la partager par un lien (Figma 362:91, 363:6, 363:43).
   Un cours à date fixe porte ses places, son lien et ses élèves. Pour une date d'un groupe, c'est la séance qui les porte :
   seance.max, .lien, .plus (venus ce jour-là) et .out (retirés ce jour-là) ; le groupe et ses autres dates ne bougent pas.
   lien = { t (jeton), titre, prix (par élève), off (coupé) } ; l'inscription elle-même est au serveur (lib/reservation.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    R = window.REGLES,
    P = DJ.P,
    esc = DJ.esc,
    MAX = 60;

  /* ---------- ce que porte la séance ---------- */
  const porte = x => (x.g.once ? x.g : x.s) || {};
  const ecrire = (x, faire) =>
    x.g.once
      ? D.modifier(M.coll(x.g), x.g.id, faire)
      : D.modifier('seance', x.s ? x.s.id : x.id, s => {
          s.g = x.g.id;
          s.d = x.d;
          faire(s);
        });
  M.places = x => {
    const n = M.eleves(x.g).length,
      max = Math.max(n, +porte(x).max || +x.g.max || n, 1);
    return { n, max, libres: max - n };
  };
  M.lien = x => porte(x).lien || null;
  const passee = x => x.d < DJ.auj();
  const dites = p => (p.libres ? `${DJ.pluriel(p.libres, 'place libre', 'places libres')}` : 'Complet');
  const sur = p => `${DJ.pluriel(p.n, 'élève')} sur ${p.max}`;
  const garderMax = (x, v) => {
    const n = Math.min(MAX, Math.max(M.eleves(x.g).length, 1, Math.round(+v) || 1));
    ecrire(x, s => (s.max = n));
  };
  /* venu par le lien : l'enseignant le voit dans l'appel, et sait s'il a un pack à vérifier */
  M.parLien = (x, k) => (porte(x).dit || {})[k] || '';
  DJ.parLien = (x, k) => {
    const v = M.parLien(x, k);
    return !v
      ? ''
      : v === 'pack' && !M.reglement(x, k)
        ? 'Inscrit par le lien, dit avoir un pack'
        : 'Inscrit par le lien';
  };

  /* ---------- la carte de la fiche ---------- */
  const barres = p =>
    `<span class="dj-places__barres" aria-hidden="true">${
      p.max > 12
        ? `<i data-prise style="flex:${p.n}"></i>${p.libres ? `<i style="flex:${p.libres}"></i>` : ''}`
        : Array.from({ length: p.max }, (_, i) => `<i${i < p.n ? ' data-prise' : ''}></i>`).join('')
    }</span>`;
  DJ.cartePlaces = x => {
    if (x.annulee || x.g.nv) return ''; // un collectif ouvert aux inscriptions a déjà les siennes
    const p = M.places(x),
      l = M.lien(x),
      pas = (n, nom, picto, non) =>
        `<button class="bouton-picto" type="button" data-a="placesPas" data-id="${esc(x.id)}" data-n="${n}" aria-label="${nom}"${non ? ' disabled' : ''}>${P(picto)}</button>`;
    return `<section class="carte dj-places" aria-label="Places">
      <div class="dj-places__tete"><div class="dj-places__dit"><h2>${dites(p)}</h2><p class="t-petit t-second">${l && !l.off && !passee(x) ? `${p.n} sur ${p.max}, inscriptions ouvertes` : sur(p)}</p></div>${pas(-1, 'Une place de moins', 'moins', p.max <= Math.max(1, p.n))}<b class="dj-places__max" aria-label="${p.max} places au maximum">${p.max}</b>${pas(1, 'Une place de plus', 'plus', p.max >= MAX)}</div>
      ${barres(p)}
      <div class="dj-places__gestes"><button class="bouton bouton--surface" type="button" data-a="ajouterALaSeance" data-id="${esc(x.id)}">${P('plus')}<span class="bouton__nom">Ajouter</span></button>${
        passee(x)
          ? ''
          : `<button class="bouton bouton--principal" type="button" data-a="partagerSeance" data-id="${esc(x.id)}">${P('partager')}<span class="bouton__nom">Partager</span></button>`
      }</div>
    </section>`;
  };
  DJ.A.placesPas = d => {
    const x = M.trouver(d.id);
    if (x) garderMax(x, M.places(x).max + +d.n);
  };

  /* ---------- ajouter un élève ---------- */
  const sansAccent = s =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  DJ.A.ajouterALaSeance = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const deja = new Set(M.eleves(x.g)),
      l = M.mesEleves().filter(e => !deja.has(e.k)),
      p = M.places(x);
    DJ.panneau(
      'Ajouter un élève',
      `<form class="dj-feuille" data-form="ajoutSeance" data-id="${esc(x.id)}">
        ${
          l.length
            ? `<label class="recherche">${P('recherche')}<input type="search" placeholder="Chercher un élève" aria-label="Chercher un élève" data-cherche-ajout></label>
        <div class="dj-ajout" data-coche-nom="eleves">${l.map(e => `<button class="dj-ajout__eleve" type="button" aria-pressed="false" data-v="${esc(e.k)}" data-nom="${esc(sansAccent(e.n))}"><span>${esc(e.n)}</span>${P('cocher')}</button>`).join('')}</div><p class="t-petit t-second" data-aucun hidden>Personne à ce nom : ajoute un nouvel élève.</p>`
            : ''
        }
        <button class="dj-ajout__neuf" type="button" data-a="nouvelALaSeance"${l.length ? '' : ' hidden'}>${P('plus')}Un nouvel élève</button>
        <div data-neuf${l.length ? ' hidden' : ''}>${DJ.champ('nouveau', 'Prénom et nom', '', { max: 60 })}</div>
        ${
          x.g.once
            ? ''
            : `<div class="dj-question"><p class="t-petit-fort">Pour combien de temps ?</p>${DJ.segments(
                'portee',
                'Pour combien de temps',
                [
                  ['seance', 'Cette séance'],
                  ['groupe', 'Tout le groupe']
                ],
                'seance'
              )}</div>`
        }
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('plus')}<span class="bouton__nom">Ajouter</span></button></form>`,
      '',
      { sous: p.libres ? `${dites(p)} sur ${p.max}` : 'Complet : une place s’ajoute toute seule' }
    );
  };
  const nommer = f => {
    const v = DJ.lire(f),
      noms = (v.eleves || []).map(k => DJ.prenom(M.nom(k))).concat(v.nouveau ? DJ.prenom(v.nouveau) : []);
    // le bouton est au pied du panneau, hors de la feuille
    f.closest('.panneau').querySelector('[type=submit] .bouton__nom').textContent =
      noms.length > 1 ? `Ajouter ${noms.length} élèves` : `Ajouter ${noms[0] || ''}`.trim();
  };
  DJ.A.nouvelALaSeance = (d, b) => {
    const f = b.closest('form'),
      z = f.querySelector('[data-neuf]');
    b.hidden = true;
    z.hidden = false;
    z.querySelector('input').focus();
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.dj-ajout__eleve');
    if (!b) return;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
    nommer(b.closest('form'));
  });
  document.addEventListener('input', ev => {
    const f = ev.target.closest && ev.target.closest('[data-form="ajoutSeance"]');
    if (!f) return;
    if (!ev.target.matches('[data-cherche-ajout]')) return nommer(f);
    const q = sansAccent(ev.target.value.trim());
    let vus = 0;
    f.querySelectorAll('.dj-ajout__eleve').forEach(b => {
      b.hidden = !b.dataset.nom.includes(q) && b.getAttribute('aria-pressed') !== 'true';
      if (!b.hidden) vus++;
    });
    f.querySelector('[data-aucun]').hidden = vus > 0;
  });
  /* l'élève en plus se range à sa place ; les places suivent si la séance était pleine */
  M.ajouter = (x, l, groupe) => {
    const avant = M.eleves(x.g),
      neufs = l.filter(k => !avant.includes(k)),
      max = M.places(x).max;
    if (!neufs.length) return;
    const ranger = o =>
      neufs.forEach(k => {
        const c = M.estMembre(k) ? 'mem' : 'ext';
        o[c] = (o[c] || []).filter(y => y !== k).concat(k);
      });
    if (x.g.once || groupe)
      D.modifier(M.coll(x.g), x.g.id, g => {
        // seul jusqu'ici, il portait le règlement de tout le cours : ce règlement passe à son nom
        if (g.once && g.achat && avant.length === 1) {
          g.achatPar = Object.assign({ [avant[0]]: g.achat }, g.achatPar);
          delete g.achat;
        }
        ranger(g);
        if (+g.max && g.max < avant.length + neufs.length) g.max = avant.length + neufs.length;
      });
    if (!x.g.once)
      ecrire(x, s => {
        if (s.out) s.out = s.out.filter(k => !neufs.includes(k));
        if (s.out && !s.out.length) delete s.out;
        if (!groupe) s.plus = (s.plus || []).concat(neufs);
        if (!groupe || s.max) s.max = Math.max(max, avant.length + neufs.length);
      });
  };
  M.retirer = (x, k) =>
    ecrire(x, s => {
      ['mem', 'ext', 'plus'].forEach(c => {
        if (s[c]) s[c] = s[c].filter(y => y !== k);
      });
      if (s.plus && !s.plus.length) delete s.plus;
      if (s.dit) delete s.dit[k];
      if (!x.g.once && M.eleves(M.groupe(x.g.id)).includes(k)) s.out = (s.out || []).concat(k);
    });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form="ajoutSeance"]');
    if (!f) return;
    ev.preventDefault();
    const x = M.trouver(f.dataset.id),
      v = DJ.lire(f),
      l = (v.eleves || []).slice();
    if (!x) return DJ.fermerPanneau();
    if (v.nouveau) {
      const k = DJ.nouvelId('e');
      D.modifier('eleve', k, e => Object.assign(e, { n: v.nouveau, sport: x.g.sport || 'Padel', parents: [] }));
      l.push(k);
    }
    if (!l.length) return window.Socle.message({ etat: 'erreur', titre: 'Choisis au moins un élève' });
    M.ajouter(x, l, v.portee === 'groupe');
    DJ.fermerPanneau();
    window.Socle.message({
      etat: 'reussi',
      titre: l.length > 1 ? `${l.length} élèves ajoutés` : `${DJ.prenom(M.nom(l[0]))} est dans la séance`,
      detail: v.portee === 'seance' ? 'Pour cette séance seulement.' : ''
    });
  });
  DJ.A.retirerDeLaSeance = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    DJ.panneau(
      'Retirer un élève',
      `<div class="dj-ajout">${M.eleves(x.g)
        .map(
          k =>
            `<button class="dj-ajout__ligne" type="button" data-fermer data-a="retirerCetEleve" data-id="${esc(x.id)}" data-k="${esc(k)}"><span>${esc(M.nom(k))}</span>${P('fermer')}</button>`
        )
        .join('')}</div>`,
      '',
      { sous: x.g.once ? `${DJ.jourLong(x.d)}, ${x.h}` : `Seulement le ${DJ.jourLong(x.d).toLowerCase()}` }
    );
  };
  DJ.A.retirerCetEleve = async d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const ok = await DJ.confirmer({
      titre: `Retirer ${M.nom(d.k)} ?`,
      texte: `Sa place se libère.${x.g.once ? '' : ' Les autres séances du groupe ne changent pas.'} Un achat pris par le lien et pas encore réglé part aussi.`,
      oui: 'Retirer',
      danger: true
    });
    if (ok) M.retirer(M.trouver(d.id), d.k);
  };

  /* ---------- partager la séance ---------- */
  const jeton = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  /* ce que verront les autres : jamais le nom d'un élève (un cours réservé porte souvent le sien) */
  const titreDepart = x => {
    const nom = String(x.g.name || ''),
      theme = String((x.s && x.s.theme) || '').trim(),
      sien = M.eleves(x.g).some(k =>
        sansAccent(M.nom(k))
          .split(/\s+/)
          .some(m => m.length > 2 && sansAccent(nom).includes(m))
      );
    return (theme || (!nom || sien ? `Séance de ${String(x.g.sport || 'padel').toLowerCase()}` : nom)).slice(0, 60);
  };
  const prixDepart = x => {
    const n = M.places(x).max;
    return R.prixEleve(R.formuleDe(D.offres, n, R.durMin(x.dur), x.g.sport, ''), n) || 0;
  };
  DJ.adresseSeance = x =>
    `${location.origin}/s/${encodeURIComponent(D.club)}/${encodeURIComponent(x.g.once ? x.g.id : x.s ? x.s.id : x.id)}/${(M.lien(x) || {}).t || ''}`;
  const quand = (x, lien = ', ') => `${DJ.jourLong(x.d).toLowerCase()}${lien}${x.h.replace(/ /g, '\u00a0')}`;
  const club = () => (D.clubs.find(c => c.id === D.club) || {}).name || '';
  const apercu = (x, titre) => {
    const lieu = [club(), `avec ${M.nom(D.moi)}`].filter(Boolean).join(', ');
    return `<div class="dj-apercu" aria-hidden="true"><div class="dj-apercu__image"><b data-apercu="titre">${esc(titre)}</b><span>${esc(quand(x))}</span><small>${esc(lieu)}</small><i class="dj-apercu__balle"></i></div><div class="dj-apercu__texte"><b><span data-apercu="titre">${esc(titre)}</span>, ${esc(quand(x, ' à '))}</b><p>${esc(lieu)}. Inscris-toi en ligne.</p></div></div>`;
  };
  DJ.A.partagerSeance = d => {
    const x = M.trouver(d.id);
    if (!x) return;
    const l = M.lien(x),
      p = M.places(x),
      titre = l ? l.titre : titreDepart(x),
      dehors = DJ.champ('titre', 'Titre du lien', titre, { requis: true, max: 60 }),
      places = DJ.pas('max', 'Places au maximum', p.max, {
        de: Math.max(1, p.n),
        a: MAX,
        aide: p.n ? `${p.n} déjà ${p.n > 1 ? 'prises' : 'prise'}` : 'Aucune prise'
      }),
      prix = DJ.pas('prix', 'Prix par élève', l ? l.prix : prixDepart(x), {
        a: 1000,
        unite: '€',
        aide: 'Hors pack'
      });
    const pn = DJ.panneau(
      'Partager la séance',
      `<form class="dj-feuille" data-form="lienSeance" data-id="${esc(x.id)}">
        ${l ? `<label class="dj-ouvert"><span><b>Inscriptions ouvertes</b><small>Coupe-les : le lien dit « fermé »</small></span><span class="interrupteur"><input type="checkbox" role="switch" name="ouvert"${l.off ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>${places}${dehors}${prix}` : `${dehors}${places}${prix}<div class="dj-question"><p class="t-petit-fort">Ce que reçoit WhatsApp</p>${apercu(x, titre)}</div>`}
        <button class="bouton bouton--principal bouton--plein" type="submit">${P('partager')}<span class="bouton__nom">${l ? 'Renvoyer le lien' : 'Envoyer le lien'}</span></button>
        <button class="bouton bouton--surface bouton--plein" type="button" data-a="copierSeance">${P('lien')}<span class="bouton__nom">Copier le lien</span></button></form>`,
      '',
      { sous: l ? `${sur(p)}, ${dites(p).toLowerCase()}` : quand(x).replace(/^./, c => c.toUpperCase()) }
    );
    DJ.suivrePas(pn.querySelector('form'));
  };
  /* ce qui est réglé dans la feuille va dans la séance ; le jeton ne change jamais, un lien déjà envoyé reste bon */
  const garderLien = f => {
    const x = M.trouver(f.dataset.id),
      v = DJ.lire(f),
      l = M.lien(x);
    const titre = v.titre || (l && l.titre) || titreDepart(x),
      prix = Math.max(0, DJ.nombre(v.prix) || 0),
      n = Math.max(1, M.eleves(x.g).length),
      off = l ? !v.ouvert : false;
    ecrire(x, s => {
      s.max = Math.min(MAX, Math.max(n, Math.round(DJ.nombre(v.max)) || n));
      s.lien = Object.assign({ t: jeton() }, s.lien, { titre, prix });
      if (off) s.lien.off = true;
      else delete s.lien.off;
    });
    return M.trouver(f.dataset.id);
  };
  const feuille = ev => ev.target.closest && ev.target.closest('[data-form="lienSeance"]');
  document.addEventListener('input', ev => {
    const f = feuille(ev);
    if (f && ev.target.name === 'titre')
      f.querySelectorAll('[data-apercu="titre"]').forEach(z => (z.textContent = ev.target.value || 'Séance'));
  });
  /* déjà partagée : chaque réglage compte tout de suite */
  document.addEventListener('change', ev => {
    const f = feuille(ev);
    if (!f) return;
    DJ.suivrePas(f);
    if (M.lien(M.trouver(f.dataset.id))) garderLien(f);
  });
  const copier = async u => {
    try {
      await navigator.clipboard.writeText(u);
      window.Socle.message({ etat: 'reussi', titre: 'Lien copié', local: true });
    } catch (e) {
      window.Socle.message({ etat: 'erreur', titre: 'Copie impossible', detail: u });
    }
  };
  DJ.A.copierSeance = (d, b) => copier(DJ.adresseSeance(garderLien(b.closest('form'))));
  document.addEventListener('submit', async ev => {
    const f = feuille(ev);
    if (!f) return;
    ev.preventDefault();
    const x = garderLien(f),
      l = M.lien(x),
      url = DJ.adresseSeance(x);
    if (!navigator.share) return copier(url);
    try {
      await window.Socle.partager({ title: l.titre, text: `${l.titre}, ${quand(x)}. Inscris-toi ici :`, url });
      DJ.fermerPanneau();
    } catch (e) {
      if (e.name !== 'AbortError') copier(url);
    }
  });
})();
