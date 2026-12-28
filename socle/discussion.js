/* Socle — discussion.js : une discussion façon messagerie, la même dans /Buvette et /Dojo.
   Ce qu'on y voit : les bulles rangées par jour, les coches, les réactions, la réponse citée, « Léa écrit… ».
   Ce qu'on y fait : au doigt, glisser vers la droite pour répondre, glisser le sien vers la gauche pour voir qui l'a
   lu, appuyer longtemps pour les options ; à la souris, un clic ; au clavier, le bouton « Options » du message.

   Une discussion porte un nom (cid) : « c:<groupe> » (collection msg, ref c:…) ou « <privé>:<élève> » (collection
   suivi, to = l'élève), où <privé> est la lettre de l'appli. Les commentaires du mur (« p:… », « r:… ») se servent
   aussi des options, des gestes et du champ d'écriture.

   Chaque appli branche ses données : Discussion.brancher({
     A, D, prive, redessiner, dessiner, panneau, fermer, confirmer, dire, etat, nouvelId, plat, depuis, quand, iso,
     nom(k), visage(k, taille), fiche(k), estMien(k), equipe(), membres(cid) → [{ k, detail }], fil(cid),
     image(u), video(u), carte(txt), titres : { bilan, contenu }, partage : bouton « + » ou non, ferme(cid) → raison,
     aRecevoir() → [cid], luAilleurs(cid) → moment, lu(cid, at), signaler(id), commenter(cid), envoye(cid) }) */
(function () {
  const T = window.Textes,
    { esc, net, texte } = T,
    P = (nom, classe) => window.Socle.picto(nom, classe ? 'picto ' + classe : 'picto'),
    // la seule place des applis où des emojis sont permis
    REACTIONS = ['👍', '❤️', '😂', '🔥', '👏', '😮'],
    AUTRES =
      '😍 🥰 😘 😎 🤩 🥳 😁 😅 🤣 😉 😇 🤗 🤔 🙄 😴 😢 😭 😱 😡 🤯 🥵 🥶 💪 🙏 🤝 👌 ✌️ 🤞 👎 👀 💯 ✅ ❌ ⚡ 🎾 🏆 🥇 🎯 🚀 🎉 🍻 ☕ 🍕 ☀️ 🌧️ 💔'.split(
        ' '
      ),
    MODIFIABLE = 15 * 60e3; // on corrige son message pendant un quart d'heure
  let o = null,
    D = null,
    reponse = null, // le message auquel on répond
    ecrivent = {},
    cherche = { cid: '', mot: '' };

  /* ---------- d'où vient un message ---------- */
  const estPrive = cid => cid[0] === o.prive,
    idDe = cid => cid.slice(2),
    coll = cid => (estPrive(cid) ? 'suivi' : 'msg'),
    // le nom de la discussion dans les préférences, et pour le serveur (« s:<élève> » quelle que soit l'appli)
    repereDe = cid => (estPrive(cid) ? 'suivi-' + idDe(cid) : idDe(cid)),
    refDe = cid => (estPrive(cid) ? 's:' + idDe(cid) : cid),
    cleServeur = cid => (estPrive(cid) ? 's:' + idDe(cid) : idDe(cid));
  const lisible = (cid, m) => ({
    id: m.id,
    cid,
    by: m.by,
    at: m.at || 0,
    txt: (estPrive(cid) ? m.txt : m.x) || '',
    img: photoDe(m),
    ko: m.ko,
    rep: m.rep,
    reBy: m.reBy || {},
    mod: m.mod,
    k: m.k,
    url: m.url,
    re: m.re
  });
  const photoDe = m =>
    o.image(
      m.img ||
        (m.k !== 'video' && /^(\/medias\/|data:image\/)/.test(m.url || '') && !/\.(mp4|mov|webm)/i.test(m.url)
          ? m.url
          : '')
    );
  const trouver = id => {
    const m = D.get('msg', id);
    if (m) return lisible(m.ref || '', m);
    const s = D.get('suivi', id);
    return s ? lisible(o.prive + ':' + s.to, s) : null;
  };
  const prenom = k => (k === D.moi ? 'Toi' : net(o.nom(k)).trim().split(/\s+/)[0] || '');
  const prefs = () => D.get('prefs', D.moi) || {};
  const garderPref = change => D.modifier('prefs', D.moi, change);

  /* ---------- lu, reçu ---------- */
  const luAt = cid => Math.max(+((prefs().read || {})[repereDe(cid)] || 0), (o.luAilleurs && o.luAilleurs(cid)) || 0);
  /* « reçu » (dl) et « lu » (rdl) : jusqu'à quel message et à quelle heure ; les derniers repères de chaque discussion */
  const repere = (p, nom, cid, at) => {
    const id = repereDe(cid),
      l = ((p[nom] = p[nom] || {})[id] = p[nom][id] || []),
      garde = estPrive(cid) ? 8 : 30;
    if (at <= (l.length ? l[l.length - 1][0] : 0)) return;
    l.push([at, Date.now()]);
    if (l.length > garde) l.splice(0, l.length - garde);
  };
  const marquerLu = (cid, at) => {
    if (!at || luAt(cid) >= at) return;
    if (o.lu) o.lu(cid, at);
    setTimeout(() =>
      garderPref(p => {
        (p.read = p.read || {})[repereDe(cid)] = at;
        ['dl', 'rdl'].forEach(n => repere(p, n, cid, at));
      })
    );
  };
  const recuJusque = cid => {
    const l = (prefs().dl || {})[repereDe(cid)] || [];
    return Math.max(luAt(cid), l.length ? l[l.length - 1][0] : 0);
  };
  /* les messages arrivés sur cet appareil : leurs auteurs voient deux coches */
  const noterRecus = () => {
    const l = o
      .aRecevoir()
      .map(cid => [
        cid,
        Math.max(
          0,
          ...o
            .fil(cid)
            .filter(m => !o.estMien(m.by))
            .map(m => m.at || 0)
        )
      ])
      .filter(([cid, at]) => at > recuJusque(cid));
    if (l.length) garderPref(p => l.forEach(([cid, at]) => repere(p, 'dl', cid, at)));
  };
  /* où en est mon message */
  const statut = (cid, m) => {
    const jusque = r => (r || {})[cleServeur(cid)] >= m.at,
      tous = estPrive(cid) ? '' : ' par tous';
    if (D.enRoute(coll(cid), m.id)) return D.horsLigne ? 'Partira au retour du réseau' : 'Envoi…';
    return jusque(D.lus) ? 'Lu' + tous : jusque(D.recus) ? 'Reçu' + tous : 'Envoyé';
  };
  /* une coche envoyé, deux coches reçu, deux coches en couleur lu ; le mot reste pour les lecteurs d'écran */
  const coches = s =>
    !s
      ? ''
      : `<span class="di-coches"${/^Lu/.test(s) ? ' data-lu' : ''}>${P(/^(Envoi|Partira)/.test(s) ? 'horloge' : 'cocher')}${/^(Lu|Reçu)/.test(s) ? P('cocher') : ''}<span class="lecteur">${esc(s)}</span></span>`;

  /* ---------- les messages ---------- */
  const reactions = m => {
    const l = Object.values(m.reBy).filter(Boolean),
      u = [...new Set(l)];
    return u.length
      ? `<button class="di-reactions" type="button" data-a="optionsMsg" data-id="${esc(m.id)}" aria-label="Réactions">${u.map(x => esc(x)).join('')}${l.length > 1 ? `<b>${l.length}</b>` : ''}</button>`
      : '';
  };
  const photo = (src, par) =>
    `<button class="di-photo" type="button" data-a="voirPhoto" data-src="${esc(src)}" aria-label="${par ? 'Photo de ' + esc(par) : 'Agrandir la photo'}"><img src="${esc(src)}" alt="" loading="lazy"></button>`;
  const extrait = (m, n) => net(m.txt).slice(0, n) || (m.k === 'video' ? 'Vidéo' : 'Photo');
  const contenu = m => {
    const cite = m.rep && trouver(m.rep),
      sorte = m.k === 'video' ? (m.re ? 'Analyse vidéo' : 'Vidéo') : (o.titres || {})[m.k],
      ko = m.ko && window.Autocollants.dessin(m.ko),
      carte = !ko && o.carte && o.carte(m.txt),
      dit = ko ? '' : carte ? carte.reste : m.txt;
    return {
      ko: !!ko,
      html: `${cite ? `<span class="di-citation"><b>${esc(prenom(cite.by))}</b><span>${esc(extrait(cite, 80))}</span></span>` : ''}${sorte ? `<span class="t-petit-fort">${sorte}</span>` : ''}${m.img ? photo(m.img) : ''}${ko || ''}${carte ? carte.html : ''}${dit ? `<p>${texte(dit)}</p>` : ''}${m.url && !m.img ? o.video(m.url) : ''}`
    };
  };
  const heure = at => {
    const d = new Date(at),
      m = d.getMinutes();
    return `${d.getHours()}\u00a0h${m ? '\u00a0' + String(m).padStart(2, '0') : ''}`;
  };
  const jour = m => o.iso(new Date(m.at)),
    memeJour = (a, b) => !!a && !!b && jour(a) === jour(b),
    memeSuite = (a, b) => memeJour(a, b) && a.by === b.by && b.at - a.at < 6e5;
  const bulle = (m, avant, apres) => {
    const mien = o.estMien(m.by),
      groupe = !estPrive(m.cid),
      suite = memeSuite(avant, m),
      fin = !memeSuite(m, apres),
      c = contenu(m),
      lien = o.fiche(m.by),
      qui = o.visage(m.by, 32);
    return `<div class="di-message${mien ? ' di-message--moi' : ''}${suite ? ' di-message--suite' : ''}" data-m="${esc(m.id)}" data-options>${
      groupe && !mien
        ? !fin
          ? '<span class="di-message__qui"></span>'
          : lien
            ? `<a class="di-message__qui" href="${esc(lien)}" aria-label="${esc(o.nom(m.by))}">${qui}</a>`
            : `<span class="di-message__qui">${qui}</span>`
        : ''
    }<div class="di-message__corps"><div class="di-bulle${mien ? ' di-bulle--moi' : ''}${fin ? ' di-bulle--fin' : ''}${c.ko ? ' di-bulle--ko' : ''}">${groupe && !mien && !suite ? `<b class="di-bulle__nom">${esc(o.nom(m.by))}</b>` : ''}${c.html}<span class="di-bulle__heure">${m.mod ? 'modifié, ' : ''}${esc(heure(m.at))}${mien ? coches(statut(m.cid, m)) : ''}</span></div>${reactions(m)}<button class="bouton-picto di-message__plus" type="button" data-a="optionsMsg" data-id="${esc(m.id)}" aria-label="Options du message">${P('plusdoptions')}</button></div></div>`;
  };

  /* ---------- la discussion ouverte ----------
     haut : ce que l'appli pose au-dessus (le prochain rendez-vous) ; style : 'accent' met mes messages en couleur */
  let vus = { cid: '', at: 0 }; // où la lecture s'était arrêtée, tant que la discussion reste à l'écran
  const dessin = (cid, { haut = '', style = '', vide = 'Écris le premier.' } = {}) => {
    const tout = o.fil(cid).map(m => lisible(cid, m)),
      mot = cherche.cid === cid ? o.plat(cherche.mot) : '',
      l = mot ? tout.filter(m => o.plat(net(m.txt)).includes(mot)) : tout;
    if (vus.cid !== cid || !document.querySelector('.discussion')) vus = { cid, at: luAt(cid) };
    const neufs = vus.at ? l.filter(m => m.at > vus.at && !o.estMien(m.by)) : [];
    if (tout.length && document.visibilityState === 'visible') marquerLu(cid, tout[tout.length - 1].at);
    const e = ecrivent[refDe(cid)],
      ferme = o.ferme && o.ferme(cid),
      dit = html => `<p class="di-ecrit t-petit t-second"${html[1] ? ' role="status"' : ''}>${esc(html[0])}</p>`;
    return `<div class="discussion di-disc"${style ? ` data-style="${style}"` : ''} data-fil="${esc(cid)}">${
      cherche.cid === cid
        ? `<div class="di-chercher"><label class="recherche">${P('recherche')}<input type="search" placeholder="Chercher dans la discussion" value="${esc(cherche.mot)}" data-discussion-mot aria-label="Chercher dans la discussion"></label><button class="bouton-picto" type="button" data-a="chercherDans" data-id="${esc(cid)}" aria-label="Fermer la recherche">${P('fermer')}</button></div>`
        : ''
    }${haut}<div class="discussion__fil"><div class="di-echanges">${
      (D.plusAnciens || {})[cid]
        ? `<button class="bouton bouton--discret" type="button" data-a="messagesAnciens" data-ref="${esc(cid)}"><span class="bouton__nom">Messages plus anciens</span></button>`
        : ''
    }${
      l
        .map(
          (m, i) =>
            `${memeJour(l[i - 1], m) ? '' : `<p class="di-jour-fil">${esc(o.quand(jour(m)))}</p>`}${m === neufs[0] ? `<p class="discussion__neufs">${neufs.length > 1 ? neufs.length + ' nouveaux messages' : 'Nouveau message'}</p>` : ''}${bulle(m, l[i - 1], l[i + 1])}`
        )
        .join('') ||
      (mot
        ? o.etat('recherche', 'Rien trouvé', 'Essaie un autre mot.')
        : o.etat('message', 'Pas encore de message', vide))
    }</div></div>${e && e.at > Date.now() - 5000 ? dit([prenom(e.k) + ' écrit…', true]) : ''}${bandeau(cid)}${ferme ? dit([ferme]) : champ(cid, 'Ton message', o.partage)}</div>`;
  };

  /* ---------- écrire ---------- */
  /* « Réponse à Léa », au-dessus du champ */
  const bandeau = cid =>
    reponse && reponse.cid === cid
      ? `<div class="di-repond"><span><b>Réponse à ${esc(reponse.by === D.moi ? 'toi' : prenom(reponse.by))}</b><span>${esc(extrait(reponse, 60))}</span></span><button class="bouton-picto bouton-picto--plat" type="button" data-a="plusRepondre" aria-label="Ne plus répondre">${P('fermer')}</button></div>`
      : '';
  const champ = (cid, invite, partage) =>
    `<form class="di-composer" data-discuter="${esc(cid)}" data-brouillon="${esc(cid)}" autocomplete="off">${partage ? `<button class="bouton-picto bouton-picto--plat" type="button" data-a="partagerDans" data-id="${esc(cid)}" aria-label="Partager">${P('plus')}</button>` : ''}<span class="di-champ"><textarea class="di-saisie" name="txt" rows="1" maxlength="4000" placeholder="${esc(invite)}" aria-label="${esc(invite)}"></textarea><button class="bouton-picto bouton-picto--plat di-ko" type="button" data-a="autocollants" data-id="${esc(cid)}" aria-label="Envoyer un autocollant">${P('autocollant')}</button><label class="bouton-picto bouton-picto--plat di-joindre" aria-label="Joindre une photo">${P('photo')}<input type="file" data-discuter-photo accept="image/*"></label></span><button class="bouton-picto di-envoyer" type="submit" aria-label="Envoyer">${P('envoyer')}</button></form>`;
  /* un message part : { txt, img, ko }, et ce que l'appli ajoute */
  const envoyer = (cid, { txt = '', img, ko, ...plus }) => {
    const rep = reponse && reponse.cid === cid ? { rep: reponse.id } : {},
      at = Date.now();
    reponse = null;
    if (estPrive(cid))
      D.modifier('suivi', o.nouvelId('sv'), s =>
        Object.assign(
          s,
          { to: idDe(cid), by: D.moi, k: 'msg', txt, at, ...(img ? { url: img } : {}), ...(ko ? { ko } : {}) },
          rep,
          plus
        )
      );
    else
      D.modifier('msg', o.nouvelId('m'), m =>
        Object.assign(m, { ref: cid, by: D.moi, at, x: txt, ...(img ? { img } : {}), ...(ko ? { ko } : {}) }, rep, plus)
      );
    if (o.envoye) o.envoye(cid);
    window.Colonnes.bas();
  };
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-discuter]');
    if (!f || ev.defaultPrevented) return;
    ev.preventDefault();
    const z = f.querySelector('.di-saisie'),
      txt = z.value.trim();
    if (!txt) return;
    z.value = '';
    f.dataset.envoye = 0; // un second message peut suivre tout de suite
    envoyer(f.dataset.discuter, { txt });
    const n = visible();
    if (n) n.focus({ preventScroll: true });
  });
  /* le champ à l'écran : celui du panneau ouvert, sinon celui de la page */
  const visible = () => document.querySelector('.panneau[open] .di-saisie') || document.querySelector('.di-saisie');
  // Entrée envoie, Maj + Entrée va à la ligne (au clavier d'un ordinateur seulement)
  document.addEventListener('keydown', ev => {
    if (
      ev.key !== 'Enter' ||
      ev.shiftKey ||
      ev.isComposing ||
      !ev.target.matches('.di-composer .di-saisie') ||
      !matchMedia('(pointer: fine)').matches
    )
      return;
    ev.preventDefault();
    ev.target.form.requestSubmit();
  });
  const hauteur = z => {
    z.style.height = 'auto';
    z.style.height = Math.min(z.scrollHeight, 160) + 'px';
  };
  let ditA = 0;
  document.addEventListener('input', ev => {
    if (ev.target.matches('[data-discussion-mot]')) {
      cherche.mot = ev.target.value;
      const pos = ev.target.selectionStart;
      o.dessiner();
      const c = document.querySelector('[data-discussion-mot]');
      if (!c) return;
      c.focus({ preventScroll: true });
      return c.setSelectionRange(pos, pos);
    }
    if (!ev.target.matches('.di-saisie')) return;
    hauteur(ev.target);
    const cid = ev.target.form.dataset.discuter || '';
    if (D.mode !== 'live' || Date.now() - ditA < 3000 || !(cid[0] === 'c' || estPrive(cid))) return;
    ditA = Date.now();
    D.duClub('typing', { ref: refDe(cid) }).catch(() => {});
  });
  /* le direct : quelqu'un écrit */
  const ecrit = t => {
    if (!t || !o || t.key === D.moi) return;
    ecrivent = { [t.ref]: { k: t.key, at: Date.now() } };
    const d = document.querySelector('.di-disc');
    if (!d || refDe(d.dataset.fil) !== t.ref) return;
    o.redessiner();
    setTimeout(o.redessiner, 5200);
  };

  /* ---------- une photo : on la voit avant de l'envoyer, avec une légende ---------- */
  let choisie = null;
  document.addEventListener('change', async ev => {
    if (ev.target.dataset && ev.target.dataset.muet) return muet(ev.target.dataset.muet, !ev.target.checked);
    if (!ev.target.matches('[data-discuter-photo]')) return;
    const f = ev.target.files[0],
      form = ev.target.form,
      z = form.querySelector('.di-saisie');
    if (!f) return;
    ev.target.value = '';
    try {
      const data = await window.Appareil.image(f, { large: 1400, haut: 1400, type: 'image/jpeg' }),
        legende = z.value;
      z.value = '';
      hauteur(z);
      choisie = { cid: form.dataset.discuter, data };
      o.panneau(
        'Envoyer une photo',
        `<form class="di-envoi-photo" id="di-envoi-photo" autocomplete="off"><img class="di-photo-grande" src="${esc(data)}" alt="La photo choisie"><span class="di-champ"><textarea class="di-saisie" name="legende" rows="1" maxlength="4000" placeholder="Ajouter une légende" aria-label="Légende">${esc(legende)}</textarea></span></form>`,
        `<button class="bouton bouton--principal bouton--plein" type="submit" form="di-envoi-photo">${P('envoyer')}<span class="bouton__nom">Envoyer</span></button>`
      );
    } catch (e) {
      o.dire('Photo illisible', e.message, 'erreur');
    }
  });
  document.addEventListener('submit', async ev => {
    if (ev.target.id !== 'di-envoi-photo' || !choisie) return;
    ev.preventDefault();
    const f = ev.target,
      { cid, data } = choisie;
    window.Socle.envoyerForm(f, () => envoyerPhoto(f, cid, data));
  });
  async function envoyerPhoto(f, cid, data) {
    try {
      const img = D.mode === 'live' ? (await D.duClub('media', { data })).url : data;
      choisie = null;
      envoyer(cid, { txt: f.legende.value.trim(), img });
      o.fermer();
      if (cid[0] === 'p' && !document.querySelector('.di-composer') && o.commenter)
        setTimeout(() => o.commenter(cid), 300);
    } catch (e) {
      o.dire('Photo pas envoyée', e.message, 'erreur');
    }
  }

  /* ---------- les options d'un message ---------- */
  const ligne = (picto, titre, attr, detail = '') =>
    `<button class="ligne" type="button" ${attr}><span class="di-case">${P(picto)}</span><span class="ligne__textes"><span class="ligne__titre">${esc(titre)}</span>${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span></button>`;
  const emoji = (m, x) =>
    `<button type="button" data-a="reaction" data-fermer data-id="${esc(m.id)}" data-v="${x}" aria-pressed="${m.reBy[D.moi] === x}">${x}</button>`;
  const suivable = m => m.by === D.moi && (m.cid[0] === 'c' || estPrive(m.cid));
  const modifiable = m =>
    !!m && m.by === D.moi && !!m.txt && !m.ko && (!m.k || m.k === 'msg') && Date.now() - m.at < MODIFIABLE;
  const quiReagit = m => {
    const l = Object.entries(m.reBy).filter(([, x]) => x);
    return l.length
      ? `<p class="di-qui-reagit">${l.map(([k, x]) => `<span>${esc(x)} ${esc(prenom(k))}</span>`).join('')}</p>`
      : '';
  };
  const optionsMsg = d => {
    const m = trouver(d.id);
    if (!m) return;
    const l = (a, picto, titre, attr = '') => ligne(picto, titre, `data-a="${a}" data-id="${esc(m.id)}"${attr}`),
      F = ' data-fermer',
      mienne = m.reBy[D.moi],
      // ma réaction reste visible même si elle n'est pas parmi les six premières
      six = mienne && !REACTIONS.includes(mienne) ? [mienne].concat(REACTIONS.slice(0, 5)) : REACTIONS;
    o.panneau(
      'Message',
      `<div class="di-emojis" role="group" aria-label="Réagir">${six.map(x => emoji(m, x)).join('')}<button class="di-emojis__plus" type="button" data-a="autresReactions" data-id="${esc(m.id)}" aria-label="Plus de réactions">${P('plus')}</button></div>${quiReagit(m)}<div class="liste">${[
        l('repondre', 'repondre', 'Répondre', F),
        suivable(m) ? l('luPar', 'oeil', estPrive(m.cid) ? 'Reçu et lu' : 'Qui l’a reçu, qui l’a lu') : '',
        modifiable(m) ? l('modifierMsg', 'crayon', 'Modifier') : '',
        m.txt && !m.ko ? l('copierMsg', 'document', 'Copier le texte', F) : '',
        m.by === D.moi || (!estPrive(m.cid) && o.equipe())
          ? l('oterMessage', 'corbeille', 'Supprimer', F + ' data-danger')
          : o.signaler && !estPrive(m.cid)
            ? l('signalerMsg', 'attention', 'Signaler au bureau', F + ' data-danger')
            : ''
      ].join('')}</div>`
    );
  };
  const reaction = d => {
    const m = trouver(d.id);
    if (m)
      D.modifier(coll(m.cid), m.id, x => {
        x.reBy = x.reBy || {};
        if (x.reBy[D.moi] === d.v) delete x.reBy[D.moi];
        else x.reBy[D.moi] = d.v;
      });
  };
  const repondre = d => {
    reponse = trouver(d.id);
    if (!reponse) return;
    o.dessiner();
    const z = visible();
    if (z) z.focus();
    // le panneau des commentaires s'est effacé devant les options : le rouvrir sur la réponse
    else if (reponse.cid[0] === 'p' && o.commenter) setTimeout(() => o.commenter(reponse.cid), 300);
  };

  /* ---------- qui a reçu, qui a lu ---------- */
  // en démonstration, personne d'autre n'est là : une partie du groupe a lu
  const essai = m => {
    const l = estPrive(m.cid)
        ? [idDe(m.cid)].filter(k => k !== D.moi)
        : [...new Set(o.membres(m.cid).map(x => x.k))].filter(k => k !== D.moi),
      lu = /^Lu/.test(statut(m.cid, m)) ? l.length : Math.ceil(l.length / 2);
    return {
      read: l.slice(0, lu).map((key, i) => ({ key, at: m.at + (i + 1) * 4e5 })),
      delivered: l.slice(lu).map(key => ({ key, at: m.at + 6e4 })),
      waiting: []
    };
  };
  const personne = (k, detail) => {
    const h = o.fiche(k),
      dans = `${o.visage(k, 32)}<span class="ligne__textes"><span class="ligne__titre">${esc(o.nom(k))}</span>${detail ? `<span class="ligne__detail">${esc(detail)}</span>` : ''}</span>`;
    return h ? `<a class="ligne" href="${esc(h)}" data-fermer>${dans}</a>` : `<div class="ligne">${dans}</div>`;
  };
  const bloc = (titre, html) => `<section class="di-bloc"><h3>${esc(titre)}</h3>${html}</section>`;
  const luPar = async d => {
    const m = trouver(d.id);
    if (!m || !suivable(m)) return;
    const titre = 'Qui l’a lu';
    let r;
    if (D.mode !== 'live') r = essai(m);
    else if (D.enRoute(coll(m.cid), m.id))
      return o.panneau(titre, o.etat('horloge', 'Pas encore parti', 'Ton message partira dès le retour du réseau.'));
    else {
      o.panneau(titre, window.Socle.attendre('Chargement'));
      try {
        r = await D.duClub('msginfo?id=' + encodeURIComponent(m.id));
      } catch (e) {
        return o.panneau(titre, o.etat('horsligne', 'Pas de réponse', e.message, '', 'erreur'));
      }
    }
    const n = x => (x || []).length,
      tous = n(r.read) + n(r.delivered) + n(r.waiting),
      groupe = (nom, l) =>
        n(l)
          ? bloc(
              `${nom} · ${n(l)}`,
              `<div class="liste">${l.map(x => personne(x.key, x.at ? o.depuis(x.at) : '')).join('')}</div>`
            )
          : '',
      etat = n(r.read) === tous ? 'Lu par tous' : n(r.waiting) ? 'Envoyé' : 'Reçu par tous';
    o.panneau(
      titre,
      tous
        ? `<p class="di-etat-msg">${coches(etat)}<span aria-hidden="true">${etat === 'Lu par tous' ? etat : `Lu par ${n(r.read)} sur ${tous}`}</span></p>${groupe('Lu', r.read)}${groupe('Reçu, pas encore lu', r.delivered)}${groupe('Pas encore reçu', r.waiting)}`
        : `<p class="t-petit">${estPrive(m.cid) ? 'Personne n’a encore de compte /Buvette pour le lire.' : 'Personne d’autre dans cette discussion.'}</p>`
    );
  };

  /* ---------- modifier ---------- */
  const TROP_TARD = 'Un message se corrige pendant 15 minutes.';
  const modifierMsg = d => {
    const m = trouver(d.id);
    if (!modifiable(m)) return o.dire('Trop tard', TROP_TARD, 'erreur');
    o.panneau(
      'Modifier le message',
      `<form id="di-modifier" data-id="${esc(m.id)}" autocomplete="off"><span class="di-champ"><textarea class="di-saisie" name="txt" rows="4" maxlength="4000" required aria-label="Ton message">${esc(net(m.txt))}</textarea></span></form>`,
      `<button class="bouton bouton--principal bouton--plein" type="submit" form="di-modifier"><span class="bouton__nom">Enregistrer</span></button>`
    );
  };
  document.addEventListener('submit', ev => {
    if (ev.target.id !== 'di-modifier') return;
    ev.preventDefault();
    const m = trouver(ev.target.dataset.id),
      txt = ev.target.txt.value.trim();
    if (!txt) return;
    if (modifiable(m))
      D.modifier(coll(m.cid), m.id, x => Object.assign(x, { [estPrive(m.cid) ? 'txt' : 'x']: txt, mod: Date.now() }));
    else o.dire('Trop tard', TROP_TARD, 'erreur');
    o.fermer();
  });

  /* ---------- les infos d'une discussion : chercher, notifications, photos, membres ----------
     x : { nom, desc, plus : lignes de l'appli (HTML) } */
  const infos = (cid, x) => {
    const photos = o
        .fil(cid)
        .map(m => lisible(cid, m))
        .filter(m => m.img)
        .reverse(),
      gens = estPrive(cid) ? [] : o.membres(cid);
    o.panneau(
      x.nom,
      `${x.desc ? `<p class="t-corps t-second">${esc(x.desc)}</p>` : ''}<div class="liste">${ligne('recherche', 'Chercher dans la discussion', `data-a="chercherDans" data-id="${esc(cid)}" data-fermer`)}${x.plus || ''}</div>${
        estPrive(cid)
          ? ''
          : `<label class="ligne-reglage carte">${P('cloche')}<span class="ligne-reglage__nom">Notifications</span><span class="interrupteur"><input type="checkbox" role="switch" data-muet="${esc(idDe(cid))}"${estMuet(idDe(cid)) ? '' : ' checked'}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`
      }${
        photos.length
          ? bloc(
              'Photos',
              `<div class="di-galerie">${photos
                .slice(0, 12)
                .map(m => photo(m.img, o.nom(m.by)))
                .join('')}</div>`
            )
          : ''
      }${gens.length ? bloc(gens.length > 1 ? gens.length + ' membres' : '1 membre', `<div class="liste">${gens.map(g => personne(g.k, g.detail)).join('')}</div>`) : ''}`
    );
  };
  const estMuet = id => (prefs().mute || []).includes(id);
  const muet = (id, oui) => garderPref(p => (p.mute = (p.mute || []).filter(x => x !== id).concat(oui ? [id] : [])));

  /* ---------- les gestes ---------- */
  const SEUIL = 56, // au-delà, lâcher déclenche
    LONG = 420; // ms d'appui
  let g = null,
    avale = 0;
  const vibre = () => navigator.vibrate && navigator.vibrate(10);
  const bouge = (el, x) => (el.style.transform = x ? `translateX(${x}px)` : '');
  const finir = () => {
    if (!g) return;
    const { el, glisse, vers, pret, signe } = g;
    clearTimeout(g.t);
    delete el.dataset.tenu;
    if (signe) signe.remove();
    const id = el.dataset.m;
    g = null;
    if (!glisse) return;
    avale = performance.now();
    [...el.children].forEach(x => {
      x.style.transition = 'transform .22s cubic-bezier(.2,.9,.3,1)';
      bouge(x, 0);
      setTimeout(() => (x.style.transition = ''), 240);
    });
    if (pret) (vers === 'droite' ? repondre : luPar)({ id });
  };
  document.addEventListener('pointerdown', ev => {
    avale = 0;
    if (g) finir();
    const el = o && ev.pointerType !== 'mouse' && ev.isPrimary && ev.target.closest('[data-m][data-options]');
    if (!el || ev.target.closest('video, audio')) return;
    g = { el, id: ev.pointerId, x: ev.clientX, y: ev.clientY, m: trouver(el.dataset.m) };
    if (!g.m) return void (g = null);
    // un bouton ou une réaction gardent leur propre toucher
    if (ev.target.closest('button:not([data-a="voirPhoto"])')) return;
    el.dataset.tenu = '';
    g.t = setTimeout(() => {
      if (!g || g.glisse) return;
      delete el.dataset.tenu;
      g = null;
      avale = performance.now() + 1e4; // jusqu'au prochain toucher : le doigt est encore posé
      vibre();
      optionsMsg({ id: el.dataset.m });
    }, LONG);
  });
  document.addEventListener('pointermove', ev => {
    if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x,
      dy = ev.clientY - g.y;
    if (!g.glisse) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) return finir();
      if (Math.abs(dx) < 10) return;
      clearTimeout(g.t);
      delete g.el.dataset.tenu;
      g.vers = dx > 0 ? 'droite' : 'gauche';
      if (g.vers === 'gauche' && !suivable(g.m)) return finir();
      g.glisse = true;
      g.el.setPointerCapture(g.id);
      g.signe = document.createElement('span');
      g.signe.className = 'di-geste';
      g.signe.dataset.vers = g.vers;
      g.signe.setAttribute('aria-hidden', 'true');
      g.signe.innerHTML = P(g.vers === 'droite' ? 'repondre' : 'oeil');
      g.el.append(g.signe);
    }
    const sens = g.vers === 'droite' ? 1 : -1,
      loin = Math.max(0, dx * sens),
      x = Math.min(loin, SEUIL + (loin - SEUIL) * 0.25),
      pret = loin >= SEUIL;
    [...g.el.children].forEach(e => e !== g.signe && bouge(e, x * sens));
    g.signe.style.setProperty('--tire', Math.min(1, loin / SEUIL).toFixed(2));
    if (pret !== !!g.pret) {
      g.pret = pret;
      if (pret) g.signe.dataset.pret = '';
      else delete g.signe.dataset.pret;
      if (pret) vibre();
    }
  });
  document.addEventListener('pointerup', ev => g && ev.pointerId === g.id && finir());
  document.addEventListener('pointercancel', ev => {
    if (!g || ev.pointerId !== g.id) return;
    g.pret = false;
    finir();
  });
  // l'appui long d'Android ouvre aussi le menu du navigateur : le nôtre suffit
  document.addEventListener('contextmenu', ev => {
    const el = ev.target.closest && ev.target.closest('[data-m][data-options]');
    if (el && (g || avale)) ev.preventDefault();
  });
  document.addEventListener(
    'click',
    ev => {
      if (!ev.isTrusted || !avale || performance.now() - avale > 400) return;
      avale = 0;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true
  );
  /* à la souris, un clic sur la bulle ouvre les options ; un lien, une photo ou un bouton gardent leur geste */
  document.addEventListener('click', ev => {
    const z = o && ev.target.closest('[data-options] .di-bulle');
    if (!z || ev.pointerType === 'touch' || ev.target.closest('a, button, video, audio') || String(getSelection()))
      return;
    optionsMsg({ id: z.closest('[data-m]').dataset.m });
  });

  /* ---------- après chaque dessin de l'appli ---------- */
  let attend = 0;
  const apresDessin = () => {
    document.querySelectorAll('.di-composer .di-saisie').forEach(z => z.value && hauteur(z));
    if (!o || D.mode !== 'live' || attend) return;
    attend = setTimeout(() => {
      attend = 0;
      if (D.mode === 'live' && D.moi) noterRecus();
    }, 1500);
  };

  const brancher = port => {
    o = port;
    D = port.D;
    Object.assign(o.A, {
      optionsMsg,
      reaction,
      repondre,
      luPar,
      modifierMsg,
      autresReactions(d) {
        const m = trouver(d.id);
        if (m)
          o.panneau(
            'Réagir',
            `<div class="di-emojis di-emojis--tous" role="group" aria-label="Réagir">${REACTIONS.concat(AUTRES)
              .map(x => emoji(m, x))
              .join('')}</div>`
          );
      },
      plusRepondre() {
        reponse = null;
        o.redessiner();
      },
      copierMsg: d =>
        navigator.clipboard.writeText(net((trouver(d.id) || {}).txt)).then(
          () => window.Socle.message({ etat: 'reussi', titre: 'Texte copié', local: true }),
          () => o.dire('Copie impossible', '', 'erreur')
        ),
      signalerMsg: d => setTimeout(() => o.signaler(d.id), 250),
      async oterMessage(d) {
        const m = trouver(d.id);
        if (
          m &&
          (await o.confirmer({
            titre: 'Supprimer ce message ?',
            texte: 'Il disparaît pour tout le monde.',
            oui: 'Supprimer',
            danger: true
          }))
        )
          D.supprimer(coll(m.cid), m.id);
      },
      messagesAnciens: d => D.lireAnciens(d.ref).catch(e => o.dire('Pas de réseau', e.message, 'erreur')),
      voirPhoto: d => o.panneau('Photo', `<img class="di-photo-grande" src="${esc(d.src)}" alt="">`),
      chercherDans(d) {
        cherche = { cid: cherche.cid === d.id ? '' : d.id, mot: '' };
        o.dessiner();
        const z = document.querySelector('[data-discussion-mot]');
        if (z) z.focus({ preventScroll: true });
      }
    });
  };
  window.Discussion = {
    REACTIONS,
    brancher,
    dessin,
    champ,
    bandeau,
    envoyer,
    infos,
    ligne,
    coches,
    statut,
    luAt,
    marquerLu,
    estMuet,
    ecrit,
    apresDessin,
    reponse: () => reponse
  };
})();
