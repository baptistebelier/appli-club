/* =========================================================================
   /Dojo — les e-mails envoyés aux élèves et à l'enseignant (Figma 202:2, style A « Le billet », choisi le 26/12/2026)
   Un seul fichier pour le serveur (require : envoi) et pour /Dojo (window.MAILS : aperçu en direct dans les Réglages) :
   ce qu'on voit à l'écran est exactement ce qui part.
   - TYPES : chaque e-mail automatique, son sujet, son mot et son délai par défaut ; l'enseignant peut les changer ;
   - reglagesPropres : ce que l'enseignant a enregistré, nettoyé ;
   - billet : l'apparence (tableaux et styles en ligne, 600 px, jour et nuit, version texte jointe) ;
   - une fonction par e-mail : elle rend { subject, html, text, from?, replyTo?, ics? }.
   Rien ici ne lit de donnée ni n'envoie quoi que ce soit (lib/mail.js envoie, lib/resa-mails.js décide quand et à qui).
   ========================================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MAILS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SIGNES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => SIGNES[c]);
  const maj = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
  const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
  const prenomDe = n =>
    String(n || '')
      .trim()
      .split(/\s+/)[0];
  const euros = n => String(Math.round(+n * 100) / 100).replace('.', ',') + ' €';

  /* ---------- dates et heures ---------- */
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'],
    MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const estDate = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
  const dateDe = d => new Date(d + 'T12:00:00Z');
  const long = d =>
    estDate(d)
      ? dateDe(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
      : '';
  const court = d => (estDate(d) ? `${JOURS[dateDe(d).getUTCDay()]} ${+d.slice(8)} ${MOIS[+d.slice(5, 7) - 1]}` : '');
  const minutes = h => {
    const m = String(h || '').match(/(\d+) h(?: ?(\d+))?/);
    return m ? +m[1] * 60 + (+m[2] || 0) : null;
  };
  const duree = d => {
    const h = minutes(d),
      m = String(d || '').match(/^\s*(\d+) ?min/);
    return h != null ? h : m ? +m[1] : 0;
  };
  const heureTxt = m => `${Math.floor(m / 60) % 24} h${m % 60 ? ' ' + (m % 60 < 10 ? '0' : '') + (m % 60) : ''}`;
  const plage = (h, dur) =>
    minutes(h) != null && duree(dur) ? `${h} à ${heureTxt(minutes(h) + duree(dur))}` : h || '';

  /* ---------- les e-mails automatiques ---------- */
  const GROUPES = [
    ['cours', 'Autour d’un cours'],
    ['compte', 'Créer son compte'],
    ['lien', 'Garder le lien']
  ];
  /* h : heures avant le cours ; j : jours. fixe : pas d'interrupteur (c'est toi qui le lances). */
  const TYPES = {
    confirmation: {
      g: 'cours',
      nom: 'Cours confirmé',
      quand: () => 'Tout de suite',
      sujet: 'Cours confirmé : {jour} à {heure}',
      mot: 'Salut {prénom}, c’est noté : on se retrouve {jour} à {heure}.'
    },
    rappel: {
      g: 'cours',
      nom: 'C’est demain',
      delai: { cle: 'h', choix: [48, 24, 3], unite: 'h', defaut: 24 },
      quand: v => `${v} h avant`,
      sujet: '{quand}, {heure} : ton cours avec {moi}',
      mot: 'Salut {prénom}, on se voit {quand}. Arrive cinq minutes avant pour t’échauffer.'
    },
    reporte: {
      g: 'cours',
      nom: 'Cours reporté',
      quand: () => 'Dès que ça change',
      sujet: 'Cours reporté au {jour}',
      mot: 'Salut {prénom}, {moi} déplace ton cours au {jour}, à {heure}.'
    },
    annule: {
      g: 'cours',
      nom: 'Cours annulé',
      quand: () => 'Dès que ça change',
      sujet: 'Cours annulé : {jour}',
      mot: 'Salut {prénom}, le cours du {jour} n’aura pas lieu.'
    },
    mot: {
      g: 'cours',
      nom: 'Le mot de la séance',
      quand: () => 'Quand tu écris un bilan',
      sujet: 'Le mot de {moi} sur ta séance',
      mot: 'Salut {prénom}, voici ce que je retiens de ta séance.'
    },
    avis: {
      g: 'cours',
      nom: 'Demande d’avis',
      coupe: true, // l'enseignant l'active quand il veut : une seule demande par élève, la même pour tous
      delai: { cle: 'n', choix: [1, 3, 5], unite: 'cours', defaut: 3 },
      quand: v => `Après ${v} cours, une seule fois`,
      sujet: '{prénom}, tu en penses quoi ?',
      mot: 'On a déjà joué {nombre} cours ensemble ! Touche une étoile, ajoute un mot si tu veux.'
    },
    invitation: {
      g: 'compte',
      nom: 'Crée ton compte',
      fixe: true,
      quand: () => 'Avec ton bouton',
      sujet: '{moi} t’ouvre ton espace',
      mot: 'Salut {prénom}, crée ton compte avec cette adresse : tu retrouves tes formules et tu poses toi-même tes prochaines dates.'
    },
    relance: {
      g: 'compte',
      nom: 'Petit rappel',
      quand: () => '3 jours après, une seule fois',
      sujet: 'Ton espace t’attend, {prénom}',
      mot: 'Salut {prénom}, ton espace est prêt : il te reste juste à choisir ton mot de passe.'
    },
    bienvenue: {
      g: 'compte',
      nom: 'Bienvenue',
      quand: () => 'Dès que le compte est créé',
      sujet: 'Bienvenue, {prénom}',
      mot: 'Salut {prénom}, ton compte est prêt. Tu peux poser tes prochaines dates quand tu veux.'
    },
    pack: {
      g: 'lien',
      nom: 'Pack bientôt fini',
      quand: () => 'À une séance de la fin',
      sujet: 'Plus qu’une séance dans ton pack',
      mot: 'Salut {prénom}, il te reste une séance. Reprends un pack maintenant pour garder ton créneau.'
    },
    place: {
      g: 'lien',
      nom: 'Une place pour toi',
      quand: () => 'Dès qu’une place se libère',
      sujet: 'Une place se libère : {jour}',
      mot: 'Salut {prénom}, le créneau que tu attendais est libre. Le premier qui réserve l’a.'
    },
    reprise: {
      g: 'lien',
      nom: 'On reprend ?',
      coupe: true,
      quand: () => 'Après 30 jours sans cours',
      sujet: 'On reprend, {prénom} ?',
      mot: 'Salut {prénom}, ça fait un mois ! Voici mes prochains créneaux libres.'
    },
    reglement: {
      g: 'lien',
      nom: 'Règlement à faire',
      coupe: true,
      quand: () => '7 jours après le cours',
      sujet: 'Un règlement à faire : {montant}',
      mot: 'Salut {prénom}, il reste ce cours à régler. Si c’est déjà fait, réponds-moi et je le note.'
    },
    semaine: {
      g: 'lien',
      nom: 'Ta semaine',
      pourMoi: true,
      quand: () => 'Pour toi, dimanche à 18 h',
      sujet: 'Ta semaine : {cours}',
      mot: 'Salut {moi}, voilà ce qui t’attend.'
    }
  };
  const texte = (v, n) =>
    String(v == null ? '' : v)
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .trim()
      .slice(0, n);
  /* ce que l'enseignant a réglé : seulement ce qui diffère du départ, pour que les textes de départ puissent s'améliorer */
  function reglagesPropres(src) {
    const out = {};
    for (const [k, t] of Object.entries(TYPES)) {
      const s = (src && src[k]) || {},
        r = {},
        sujet = texte(s.sujet, 120).replace(/\n/g, ' '),
        mot = texte(s.mot, 600);
      if (!t.fixe && typeof s.on === 'boolean' && s.on === !!t.coupe) r.on = s.on;
      if (sujet && sujet !== t.sujet) r.sujet = sujet;
      if (mot && mot !== t.mot) r.mot = mot;
      if (t.delai && t.delai.choix.includes(+s.delai) && +s.delai !== t.delai.defaut) r.delai = +s.delai;
      if (Object.keys(r).length) out[k] = r;
    }
    return out;
  }
  /* le réglage en vigueur d'un e-mail : { on, sujet, mot, delai } */
  function reglage(regl, k) {
    const t = TYPES[k],
      r = (regl && regl[k]) || {};
    return {
      on: t.fixe ? true : typeof r.on === 'boolean' ? r.on : !t.coupe,
      sujet: r.sujet || t.sujet,
      mot: r.mot || t.mot,
      delai: t.delai ? r.delai || t.delai.defaut : 0
    };
  }
  /* {prénom} sans prénom connu : le mot et l'espace d'avant disparaissent (« Salut, … ») */
  const remplir = (s, v) =>
    maj(
      (v.prénom ? String(s) : String(s).replace(/,? ?\{prénom\}/g, ''))
        .replace(/ ?\{(prénom|moi|jour|heure|quand|cours|montant|nombre)\}/g, (m, k) =>
          v[k] ? (m[0] === ' ' ? ' ' : '') + v[k] : ''
        )
        .replace(/^\s*[,:]\s*/, '')
        .trim()
    );
  const VARIABLES = { prénom: 'Son prénom', moi: 'Ton prénom', jour: 'La date', heure: 'L’heure' };

  /* ---------- l'apparence : le billet ---------- */
  const IMAGES = 'https://dojo.riseandmove.fr/mails/';
  const JOUR = {
    fond: '#F0EEF4',
    carte: '#FFFFFF',
    tete: '#2A2140',
    surTete: '#FFFFFF',
    accent: '#C6FF34',
    surAccent: '#1B1626',
    texte: '#1B1626',
    doux: '#5F596B',
    filet: '#CFCAD9',
    lien: '#6A3FC4',
    relief: '#1B1626'
  };
  const NUIT = {
    fond: '#14121A',
    carte: '#1D1A26',
    tete: '#33294D',
    surTete: '#E6E8EB',
    accent: '#BEDB75',
    surAccent: '#1B1626',
    texte: '#E6E8EB',
    doux: '#A9A4B5',
    filet: '#3A3548',
    lien: '#B69AF0',
    relief: '#7FAE00'
  };
  const COURANT = "'Work Sans',Arial,Helvetica,sans-serif",
    TITRE = "Anton,'Arial Narrow',Impact,Arial,sans-serif";
  const reglesNuit = n =>
    `.fond{background:${n.fond} !important}.carte{background:${n.carte} !important}.tete{background:${n.tete} !important}.st{color:${n.surTete} !important}
 .date{background:${n.accent} !important}.tx{color:${n.texte} !important}.dx{color:${n.doux} !important}.fl{border-color:${n.filet} !important}
 .lk{color:${n.lien} !important}.bt{background:${n.accent} !important;border-color:${n.relief} !important;box-shadow:4px 4px 0 ${n.relief} !important}`;

  /* Gmail sur téléphone, la nuit, ignore nos couleurs de nuit et inverse lui-même celles du jour (vu par Baptiste le 27/12/2026 :
     en-tête lavande, bouton vert sombre). Il ne touche ni aux dégradés ni aux modes de fusion : le fond est donc peint en dégradé d'une
     seule couleur, et le texte posé dessus passe par trois calques qui le rendent blanc (clair) ou noir (fonce), inversé ou non :
     l'écart entre le texte et son fond (di), le reste de gris effacé (bu, dg), puis la pose sur la couleur (ec, mu).
     « u + .corps » n'existe que dans Gmail ; ailleurs, ces calques ne font rien. */
  const GMAIL = {
    css: `u + .corps .ec{background-image:linear-gradient(#ccc,#ccc);mix-blend-mode:screen}u + .corps .bu{background:#000;mix-blend-mode:color-burn}
 u + .corps .mu{background-image:linear-gradient(#333,#333);mix-blend-mode:multiply}u + .corps .dg{background:#fff;mix-blend-mode:color-dodge}
 u + .corps .di{background:#000;mix-blend-mode:difference;color:#fff !important}u + .corps .di *{color:#fff !important}`,
    peint: v => `background:${v};background-image:linear-gradient(${v},${v})`,
    clair: h => `<div class="ec"><div class="bu"><div class="di">${h}</div></div></div>`,
    fonce: h =>
      `<span class="mu" style="display:block"><span class="dg" style="display:block"><span class="di" style="display:block">${h}</span></span></span>`
  };

  /* o : { titre, sous, d (la date mise en avant), ko, paras [html], recap [[nom, valeur]], etoiles [adresses], cta { url, label },
     liens [{ url, label }], note, precis, pourquoi, exp, images, mode ('jour' ou 'nuit' : aperçu forcé) } */
  function billet(o) {
    const c = JOUR,
      images = o.images || IMAGES,
      rows = (o.recap || []).filter(r => r && r[1] != null && String(r[1]).trim() !== ''),
      paras = (o.paras || []).filter(Boolean),
      liens = (o.liens || []).filter(l => l && l.url),
      cta = o.cta && o.cta.url ? o.cta : null,
      exp = o.exp || '/Dojo',
      pied = `${exp === '/Dojo' ? 'Envoyé par /Dojo' : `Envoyé par ${exp} avec /Dojo`}`,
      pourquoi = o.pourquoi || 'Tu reçois cet e-mail car ton adresse est liée à un cours ou à un compte /RAM.';
    const police = f =>
      `@font-face{font-family:'${f[0]}';font-weight:${f[1]};src:url('${images}${f[2]}.woff2') format('woff2')}`;
    const p = t =>
      `<p class="tx" style="margin:0 0 16px;font-family:${COURANT};font-size:16px;line-height:1.5;color:${c.texte}">${t}</p>`;
    const [js, jn, jm] = estDate(o.d) ? court(o.d).split(' ') : [];
    const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="${o.mode === 'nuit' ? 'dark' : o.mode === 'jour' ? 'light' : 'light dark'}"><meta name="supported-color-schemes" content="light dark"><title>${esc(o.titre)}</title>
<style>
${[
  ['Anton', 400, 'anton'],
  ['Work Sans', 400, 'work-sans-400'],
  ['Work Sans', 600, 'work-sans-600']
]
  .map(police)
  .join('\n')}
${o.mode === 'jour' ? '' : o.mode === 'nuit' ? reglesNuit(NUIT) : `@media (prefers-color-scheme:dark){${reglesNuit(NUIT)}}`}
${GMAIL.css}
@media only screen and (max-width:620px){
 .w{width:100% !important}.pd{padding-left:20px !important;padding-right:20px !important}.h1{font-size:26px !important}.bord{padding:12px 8px !important}
}
</style></head>
<body class="corps fond" style="margin:0;padding:0;background:${c.fond}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${c.fond}">${esc(o.precis || o.titre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="fond" style="background:${c.fond}"><tr><td align="center" class="bord" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="w carte" style="width:600px;max-width:600px;background:${c.carte};border-radius:24px">
<tr><td class="tete pd" bgcolor="${c.tete}" style="${GMAIL.peint(c.tete)};border-radius:24px;padding:20px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
${jn ? `<td width="66" valign="middle" style="width:66px;padding-right:14px"><table role="presentation" width="66" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" class="date" bgcolor="${c.accent}" style="${GMAIL.peint(c.accent)};border-radius:12px;padding:8px 4px;color:${c.surAccent};font-family:${COURANT};font-size:13px;line-height:1.3;font-weight:600;text-transform:uppercase">${GMAIL.fonce(`${js}<br><span style="font-family:${TITRE};font-size:28px;line-height:1.2;font-weight:400">${jn}</span><br>${jm}`)}</td></tr></table></td>` : ''}
<td valign="middle">${GMAIL.clair(`<h1 class="h1 st" style="margin:0;font-family:${TITRE};font-weight:400;font-size:30px;line-height:1.15;text-transform:uppercase;color:${c.surTete}">${esc(o.titre)}</h1>${o.sous ? `<p class="st" style="margin:0;padding:4px 0 0;font-family:${COURANT};font-size:16px;line-height:1.35;font-weight:600;color:${c.surTete}">${esc(o.sous)}</p>` : ''}`)}</td>
<td width="72" align="right" valign="middle" style="width:72px;padding-left:8px"><img src="${images}${o.ko || 'trop-content'}.png" width="72" height="72" alt="" style="display:block;width:72px;height:72px;border:0"></td>
</tr></table></td></tr>
<tr><td class="pd" style="padding:24px 28px 28px">${paras.map(p).join('')}
${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px">${rows.map(([l, v], i) => `<tr><td class="dx fl" style="padding:11px 12px 11px 0;${i ? `border-top:1px solid ${c.filet};` : ''}font-family:${COURANT};font-size:14px;line-height:1.4;color:${c.doux}" valign="top">${esc(l)}</td><td class="tx fl" align="right" style="padding:10px 0;${i ? `border-top:1px solid ${c.filet};` : ''}font-family:${COURANT};font-size:16px;line-height:1.4;font-weight:600;color:${c.texte};word-break:break-word" valign="top">${esc(v)}</td></tr>`).join('')}</table>` : ''}
${o.etoiles ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 20px"><tr>${o.etoiles.map((u, i) => `<td style="padding:0 4px"><a href="${esc(u)}"><img src="${images}etoile.png" width="48" height="48" alt="${i + 1}/5" style="display:block;width:48px;height:48px;border:0"></a></td>`).join('')}</tr></table>` : ''}
${cta ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 ${liens.length || o.note ? 20 : 4}px"><tr><td style="padding-right:4px"><a class="bt" href="${esc(cta.url)}" style="display:block;padding:14px 12px;${GMAIL.peint(c.accent)};border:2px solid ${c.relief};border-radius:14px;box-shadow:4px 4px 0 ${c.relief};font-family:${COURANT};font-weight:600;font-size:16px;line-height:1.3;text-align:center;text-decoration:none;color:${c.surAccent}">${GMAIL.fonce(esc(cta.label))}</a></td></tr></table>` : ''}
${liens.map(l => `<p style="margin:0;padding:6px 0;font-family:${COURANT};font-size:15px;line-height:1.5;text-align:center"><a class="lk" href="${esc(l.url)}" style="color:${c.lien};font-weight:600;text-decoration:none">${esc(l.label)}</a></p>`).join('')}
${o.note ? `<p class="dx" style="margin:12px 0 0;font-family:${COURANT};font-size:14px;line-height:1.5;color:${c.doux}">${esc(o.note)}</p>` : ''}</td></tr></table>
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="w" style="width:600px;max-width:600px"><tr><td class="dx pd" align="center" style="padding:16px 28px 8px;font-family:${COURANT};font-size:12px;line-height:1.5;color:${c.doux}">${esc(pied)}<br>${esc(pourquoi)}</td></tr></table>
</td></tr></table></body></html>`;
    const nu = x =>
      String(x)
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&(amp|lt|gt|quot|#39);/g, m => Object.keys(SIGNES).find(k => SIGNES[k] === m));
    const text = [
      [o.titre, estDate(o.d) ? long(o.d) : '', o.sous].filter(Boolean).join(', '),
      '',
      ...paras.flatMap(x => [nu(x), '']),
      ...(rows.length ? [...rows.map(([l, v]) => `${l} : ${v}`), ''] : []),
      ...(o.etoiles ? [...o.etoiles.map((u, i) => `${i + 1}/5 : ${u}`), ''] : []),
      ...(cta ? [`${cta.label} : ${cta.url}`] : []),
      ...liens.map(l => `${l.label} : ${l.url}`),
      ...(o.note ? ['', o.note] : []),
      '',
      '-- ' + pied,
      pourquoi
    ].join('\n');
    return { html, text };
  }

  /* ---------- un e-mail ----------
     x.profil : l'enseignant { nom, prenom, mail, reglages } ; ses élèves voient son nom et leur réponse lui arrive.
     x.apercu : { images, mode } dans /Dojo. x.ag : { google, ics } (lib/mail.js, agenda). */
  function ecrire(type, x, o) {
    const pr = x.profil || {},
      moi = pr.prenom || prenomDe(pr.nom) || x.coach || '',
      v = {
        prénom: x.first,
        moi: moi || 'ton enseignant',
        jour: x.jour || long(x.d),
        heure: x.heure,
        ...(o.vars || {})
      },
      r = type ? reglage(pr.reglages, type) : { sujet: o.sujet, mot: o.mot },
      nom = String(pr.nom || '')
        .replace(/[\r\n<>"]/g, ' ')
        .trim(),
      a = x.apercu || {};
    return {
      subject: remplir(r.sujet, v).replace(/[\r\n]+/g, ' '),
      ...(nom && !o.pourMoi ? { from: nom } : {}),
      ...(pr.mail && !o.pourMoi ? { replyTo: pr.mail } : {}),
      ...(o.ics ? { ics: o.ics } : {}),
      ...billet({
        ...o,
        paras: [
          ...remplir(r.mot, v)
            .split(/\n{2,}/)
            .map(t => esc(t).replace(/\n/g, '<br>')),
          ...(o.suite || [])
        ],
        exp: o.pourMoi ? '/Dojo' : nom || '/Dojo',
        images: a.images,
        mode: a.mode
      })
    };
  }
  const ecrireA = x => {
    const pr = x.profil || {};
    return pr.mail
      ? { url: 'mailto:' + pr.mail, label: `Écrire à ${pr.prenom || prenomDe(pr.nom) || x.coach || 'ton enseignant'}` }
      : null;
  };
  const agendaDe = x => (x.ag ? { url: x.ag.google, label: 'Ajouter à Google Agenda' } : null);
  const NOTE_ICS = 'Le fichier joint « cours.ics » ajoute aussi ce cours à Apple Calendrier ou Outlook.';
  const tarif = (prix, couvert) =>
    +prix > 0
      ? euros(prix)
      : couvert === 'abo'
        ? 'Compris dans ton abonnement'
        : couvert === 'pack'
          ? 'Compris dans ton pack'
          : '';
  const COURS = 'Tu reçois cet e-mail car ce cours est à ton nom, ou à celui de ton enfant.';
  const phrase = s => `<strong>${esc(s)}</strong>`;

  const M = {
    /* ----- autour d'un cours ----- */
    resaMail: x =>
      ecrire('confirmation', x, {
        titre: 'Cours confirmé',
        sous: x.d ? plage(x.heure, x.duree) : `${x.jour}, ${x.heure}`,
        d: x.d,
        ko: 'pret-a-jouer',
        precis: [x.nom, x.lieu].filter(Boolean).join(', '),
        recap: [
          ['Cours', [x.nom, x.duree].filter(Boolean).join(', ')],
          ['Lieu', x.lieu],
          ['Tarif', tarif(x.prix, x.couvert)]
        ],
        cta: agendaDe(x) || { url: x.page, label: 'Voir mes cours' },
        liens: [
          x.lien && { url: x.lien, label: 'Annuler ce cours' },
          x.ag && x.page && { url: x.page, label: 'Voir mes cours et mes formules' }
        ],
        note: `Tu peux annuler toi-même jusqu’à 24 h avant.${x.ag ? ' ' + NOTE_ICS : ''}`,
        ics: x.ag && x.ag.ics,
        pourquoi: 'Tu reçois cet e-mail car une réservation a été faite avec ton adresse.'
      }),
    rappelMail: x => {
      const h = x.avant || 24,
        quand = h === 48 ? 'après-demain' : h === 3 ? 'tout à l’heure' : 'demain';
      return ecrire('rappel', x, {
        titre: h === 48 ? 'C’est après-demain' : h === 3 ? 'C’est bientôt' : 'C’est demain',
        sous: plage(x.heure, x.duree),
        d: x.d,
        ko: 'quelle-heure',
        precis: [x.nom, x.lieu].filter(Boolean).join(', '),
        vars: { quand },
        recap: [
          ['Cours', [x.nom, x.duree].filter(Boolean).join(', ')],
          ['Lieu', x.lieu]
        ],
        cta: x.present ? { url: x.present, label: 'Je serai là' } : agendaDe(x),
        liens: [x.absent && { url: x.absent, label: 'Un empêchement ? Préviens-moi' }, x.present && agendaDe(x)],
        note: x.ag ? NOTE_ICS : '',
        ics: x.ag && x.ag.ics,
        pourquoi: COURS
      });
    },
    reporteMail: x =>
      ecrire('reporte', x, {
        titre: x.d === x.avantD ? 'Nouvelle heure' : 'Cours reporté',
        sous: plage(x.heure, x.duree),
        d: x.d,
        ko: 'a-plus',
        precis: `Avant : ${court(x.avantD)}, ${x.avantH}. Ça te va ?`,
        recap: [
          ['Cours', x.nom],
          ['Avant', `${maj(court(x.avantD))}, ${x.avantH}`],
          ['Maintenant', `${maj(court(x.d))}, ${x.heure}`],
          ['Lieu', x.lieu]
        ],
        cta: x.present ? { url: x.present, label: 'Ça me va' } : agendaDe(x),
        liens: [
          x.page
            ? { url: x.page, label: 'Choisir une autre date' }
            : x.absent && { url: x.absent, label: 'Je ne peux pas venir' },
          x.present && agendaDe(x)
        ],
        note: x.ag ? NOTE_ICS : '',
        ics: x.ag && x.ag.ics,
        pourquoi: COURS
      }),
    annuleMail: x =>
      ecrire('annule', x, {
        titre: 'Cours annulé',
        sous: maj([long(x.d), x.heure].filter(Boolean).join(', ')),
        ko: 'annule',
        precis: x.pack ? 'Ta séance retourne dans ton pack.' : x.nom,
        suite: x.pack ? ['Ta séance n’est pas décomptée : elle retourne dans ton pack.'] : [],
        recap: [
          ['Cours', x.nom],
          ['Reste dans ton pack', x.pack && x.reste > 0 ? pluriel(x.reste, 'séance', 'séances') : '']
        ],
        cta: x.page ? { url: x.page, label: 'Choisir une autre date' } : ecrireA(x),
        liens: [x.page && ecrireA(x)],
        pourquoi: COURS
      }),
    retabliMail: x =>
      ecrire('', x, {
        sujet: 'Cours rétabli : {jour} à {heure}',
        mot: 'Salut {prénom}, finalement le cours du {jour} a bien lieu, à {heure}.',
        titre: 'Cours rétabli',
        sous: plage(x.heure, x.duree),
        d: x.d,
        ko: 'pret-a-jouer',
        recap: [
          ['Cours', x.nom],
          ['Lieu', x.lieu]
        ],
        cta: x.present ? { url: x.present, label: 'Je serai là' } : agendaDe(x),
        liens: [x.present && agendaDe(x)],
        ics: x.ag && x.ag.ics,
        pourquoi: COURS
      }),
    /* plusieurs changements d'un coup : les phrases des notifications, l'une sous l'autre */
    seanceChangeMail: x => {
      const l = (x.lignes || []).filter(Boolean);
      return ecrire('', x, {
        sujet: l.length === 1 ? l[0] : 'Changements dans tes cours',
        mot: `Salut {prénom}, voici ce qui change dans ${l.length > 1 ? 'tes cours' : 'ton cours'}.`,
        titre: l.length > 1 ? 'Tes cours changent' : 'Ton cours change',
        ko: 'quelle-heure',
        suite: [l.map(phrase).join('<br>')],
        cta: x.lien ? { url: x.lien, label: 'Voir mon agenda' } : null,
        pourquoi: COURS
      });
    },
    motMail: x =>
      ecrire('mot', x, {
        titre: 'Ta séance',
        sous: maj(long(x.d)),
        ko: 'new-balls',
        precis: String(x.bilan || '').slice(0, 90),
        suite: [`« ${esc(x.bilan).replace(/\n/g, '<br>')} »`],
        recap: [
          ['Cours', x.nom],
          ['Travaillé', x.theme]
        ],
        cta: x.suivi ? { url: x.suivi, label: 'Voir mon suivi' } : { url: x.page, label: 'Réserver la suite' },
        liens: [x.suivi && x.page && { url: x.page, label: 'Réserver la suite' }],
        pourquoi: COURS
      }),
    /* la même demande pour tous, une seule fois ; la note n'ouvre jamais un chemin différent */
    avisMail: x =>
      ecrire('avis', x, {
        titre: 'Ton avis compte',
        sous: 'Trente secondes',
        ko: 'merci',
        precis: 'Une étoile à toucher, un mot si tu veux.',
        vars: { nombre: String(x.nombre || 3) },
        etoiles: x.etoiles,
        recap: [['Affiché avec', 'Ton prénom']],
        liens: [{ url: x.stop, label: 'Ne plus me demander' }],
        pourquoi: x.demande
          ? 'Tu reçois cet e-mail car ton enseignant te demande ton avis.'
          : 'Tu reçois cet e-mail une seule fois, car tu as pris des cours.'
      }),
    /* ----- créer son compte ----- */
    invitationMail: x =>
      ecrire(x.relance ? 'relance' : 'invitation', x, {
        titre: 'Crée ton compte',
        sous: 'Une minute, c’est gratuit',
        ko: x.relance ? 'quelle-heure' : 'emoji-salut',
        precis: 'Tes formules, tes dates, tes cours au même endroit.',
        recap: [
          ['Ton adresse', x.adresse],
          ['À poser', x.aPoser > 0 ? pluriel(x.aPoser, 'séance', 'séances') : '']
        ],
        cta: { url: x.lien, label: 'Créer mon compte' },
        liens: [{ url: x.pasMoi, label: 'Ce n’est pas moi' }],
        note: 'Le lien est personnel et marche pendant 30 jours.',
        pourquoi: 'Tu reçois cet e-mail car ton enseignant a noté ton adresse pour tes cours.'
      }),
    bienvenueMail: x =>
      ecrire('bienvenue', x, {
        titre: 'Bienvenue',
        sous: 'Ton espace est ouvert',
        ko: 'trop-content',
        precis: 'Tes formules, tes dates, tes cours au même endroit.',
        recap: [
          ['Ton adresse', x.adresse],
          ['À poser', x.aPoser > 0 ? pluriel(x.aPoser, 'séance', 'séances') : ''],
          ['Premier créneau libre', x.creneau]
        ],
        cta: { url: x.page, label: 'Poser mes dates' },
        liens: [x.buvette && { url: x.buvette, label: 'Ouvrir /Buvette, l’appli du club' }],
        pourquoi: 'Tu reçois cet e-mail car un compte /RAM vient d’être créé avec ton adresse.'
      }),
    accesResaMail: x =>
      ecrire('', x, {
        sujet: 'Ton accès pour réserver un cours',
        mot: 'Salut {prénom}, voici ton lien pour te connecter et choisir ton mot de passe. Il sert pour toutes les applis /RAM et pour réserver avec {moi}.',
        titre: 'Ton accès',
        sous: 'Valable une heure',
        ko: 'emoji-salut',
        cta: { url: x.link, label: 'Choisir mon mot de passe' },
        note: 'Le lien ne marche qu’une fois. Si tu n’as rien demandé, ignore ce message : rien ne change.'
      }),
    codeResaMail: x =>
      ecrire('', x, {
        sujet: 'Ton code pour réserver',
        mot: 'Salut {prénom}, recopie ce code sur la page de réservation pour retrouver tes formules et poser tes dates.',
        titre: 'Ton code',
        sous: 'Valable dix minutes',
        ko: 'je-reserve',
        suite: [
          `<span style="display:block;text-align:center;font-size:36px;line-height:1.3;letter-spacing:6px;font-weight:600">${esc(String(x.code).replace(/(\d{3})(\d{3})/, '$1 $2'))}</span>`
        ],
        note: 'Il marche une seule fois. Ne le donne à personne. Si tu n’as rien demandé, ignore ce message : rien ne change.'
      }),
    confirmationMail: x =>
      ecrire('', x, {
        sujet: 'Confirme ton adresse pour réserver',
        mot: 'Salut {prénom}, pour retrouver tes cours et réserver avec {moi}, confirme que cette adresse est bien la tienne.',
        titre: 'Confirme ton adresse',
        sous: 'Valable une heure',
        ko: 'emoji-salut',
        cta: { url: x.link, label: 'Confirmer mon adresse' },
        note: 'Le lien ne marche qu’une fois. Si tu n’as rien demandé, ignore ce message : rien ne change.'
      }),
    /* ----- séances collectives, par le lien d'inscription ----- */
    inscriptionMail: x => {
      const attend = x.statut === 'wait',
        ok = x.statut === 'ok';
      return ecrire('', x, {
        sujet: `Inscription : ${x.titre}, {jour} à {heure}`,
        mot: attend
          ? 'Salut {prénom}, tu es sur la liste d’attente. Tu reçois un e-mail si une place se libère.'
          : ok
            ? 'Salut {prénom}, c’est validé : ta place est réservée.'
            : 'Salut {prénom}, ton inscription est notée. Elle est validée dès que le minimum de joueurs est atteint.',
        titre: attend ? 'Liste d’attente' : ok ? 'Inscription validée' : 'Inscription notée',
        sous: x.d ? plage(x.heure, x.duree) : `${x.jour}, ${x.heure}`,
        d: x.d,
        ko: attend ? 'je-regarde' : 'pret-a-jouer',
        recap: [
          ['Séance', x.titre],
          ['Enseignant', x.coach],
          ['Lieu', x.lieu],
          ['Tarif', x.tarif]
        ],
        cta: attend ? null : agendaDe(x),
        liens: [{ url: x.lien, label: 'Me désinscrire' }],
        note: x.ag && !attend ? NOTE_ICS : '',
        ics: attend ? null : x.ag && x.ag.ics,
        pourquoi: 'Tu reçois cet e-mail car une inscription a été faite avec ton adresse.'
      });
    },
    desinscriptionMail: x =>
      ecrire('', x, {
        sujet: `Désinscription : ${x.titre}, {jour} à {heure}`,
        mot: 'Salut {prénom}, c’est noté : ta place est libérée.',
        titre: 'Désinscription',
        sous: maj(`${x.jour}, ${x.heure}`),
        ko: 'a-plus',
        recap: [
          ['Séance', x.titre],
          ['Enseignant', x.coach]
        ],
        pourquoi: 'Tu reçois cet e-mail car une désinscription a été faite avec ton lien.'
      }),
    placeLibreMail: x =>
      ecrire('', x, {
        sujet: `Une place s’est libérée : ${x.titre}, {jour} à {heure}`,
        mot: 'Salut {prénom}, bonne nouvelle : une place s’est libérée et elle est pour toi.',
        titre: 'Tu as ta place',
        sous: x.d ? x.heure : maj(`${x.jour}, ${x.heure}`),
        d: x.d,
        ko: 'incroyable',
        recap: [
          ['Séance', x.titre],
          ['Enseignant', x.coach]
        ],
        cta: x.lien ? { url: x.lien, label: 'Me désinscrire' } : null,
        note: 'Tu ne peux plus venir ? Désinscris-toi avec le lien de ton e-mail d’inscription, pour laisser ta place.',
        pourquoi: 'Tu reçois cet e-mail car tu étais sur une liste d’attente.'
      }),
    /* l'élève annule lui-même */
    annulationMail: x =>
      ecrire('', x, {
        sujet: 'Cours annulé : {jour} à {heure}',
        mot: 'Salut {prénom}, c’est noté : ton cours est annulé.',
        titre: 'C’est annulé',
        sous: maj(`${x.jour}, ${x.heure}`),
        ko: 'a-plus',
        recap: [
          ['Cours', x.nom],
          ['Enseignant', x.coach]
        ],
        cta: x.page ? { url: x.page, label: 'Choisir une autre date' } : null,
        pourquoi: 'Tu reçois cet e-mail car une annulation a été faite avec ton lien.'
      }),
    /* ----- garder le lien ----- */
    packMail: x =>
      ecrire('pack', x, {
        titre: 'Plus qu’une séance',
        sous: x.nom,
        ko: 'je-me-prepare',
        precis: 'Reprends-en un pour garder ton créneau.',
        recap: [
          ['Faites', `${x.faites} sur ${x.total}`],
          ['Ton créneau', x.creneau]
        ],
        cta: x.page ? { url: x.page, label: 'Reprendre un pack' } : ecrireA(x),
        liens: [{ url: x.stop, label: 'Ne plus me proposer' }],
        pourquoi: 'Tu reçois cet e-mail car ton pack se termine.'
      }),
    placeMail: x =>
      ecrire('place', x, {
        titre: 'Une place pour toi',
        sous: x.heure,
        d: x.d,
        ko: 'new-balls',
        precis: 'Le premier qui réserve l’a.',
        cta: { url: x.lien, label: 'Réserver ce créneau' },
        pourquoi: 'Tu reçois cet e-mail car tu as demandé à être prévenu.'
      }),
    repriseMail: x =>
      ecrire('reprise', x, {
        titre: 'On reprend ?',
        sous: x.creneaux.length > 1 ? `${x.creneaux.length} créneaux libres` : 'Un créneau libre',
        ko: 'pret-a-jouer',
        precis: 'Mes prochains créneaux libres.',
        recap: x.creneaux.map(c => [maj(court(c.d)), c.h]),
        cta: { url: x.page, label: 'Choisir un créneau' },
        liens: [{ url: x.stop, label: 'Ne plus me proposer' }],
        pourquoi: 'Tu reçois cet e-mail car tu as déjà pris des cours.'
      }),
    reglementMail: x =>
      ecrire('reglement', x, {
        titre: `${euros(x.montant)} à régler`,
        sous: `Cours du ${long(x.d)}`,
        ko: 'a-plus',
        precis: `Pour ton cours du ${long(x.d)}.`,
        vars: { montant: euros(x.montant) },
        recap: [
          ['Cours', x.nom],
          ['Montant', euros(x.montant)]
        ],
        cta: ecrireA(x),
        pourquoi: COURS
      }),
    /* ----- pour l'enseignant ----- */
    semaineMail: x =>
      ecrire('semaine', x, {
        pourMoi: true,
        titre: 'Ta semaine',
        sous: x.periode,
        ko: 'trop-content',
        precis: x.premier || '',
        vars: { cours: pluriel(x.cours, 'cours', 'cours') },
        recap: [
          ['Cours', String(x.cours)],
          ['Premier cours', x.premier],
          ['Bilans à écrire', String(x.bilans)],
          ['À encaisser', euros(x.encaisser)]
        ],
        cta: { url: x.lien, label: 'Ouvrir mon planning' },
        pourquoi: 'Tu reçois cet e-mail chaque dimanche. Il se coupe dans /Dojo, Réglages, E-mails.'
      }),
    resaCoachMail: x =>
      ecrire('', x, {
        pourMoi: true,
        sujet: `Nouvelle réservation : ${x.eleve}, {jour} à {heure}`,
        mot: `Salut {moi}, ${x.eleve} vient de réserver sur ta page. Le cours est dans ton planning.`,
        titre: 'Nouvelle réservation',
        sous: x.d ? plage(x.heure, x.duree) : maj(`${x.jour}, ${x.heure}`),
        d: x.d,
        ko: 'jarrive',
        recap: [
          ['Élève', x.eleve],
          ['Contact', x.contact],
          ['Cours', [x.nom, x.duree].filter(Boolean).join(', ')],
          ['Lieu', x.lieu],
          ['Tarif', tarif(x.prix, x.couvert).replace('ton', 'son')]
        ],
        cta: { url: x.lien, label: 'Ouvrir mon planning' },
        pourquoi: 'Tu reçois cet e-mail car un élève a réservé sur ta page.'
      }),
    inscriptionCoachMail: x => {
      const dit =
        x.statut === 'wait' ? 'Sur la liste d’attente' : x.statut === 'ok' ? 'Validée' : 'En attente du minimum';
      return ecrire('', x, {
        pourMoi: true,
        sujet: `Inscription : ${x.eleve}, ${x.titre}, {jour} à {heure}`,
        mot: `Salut {moi}, nouvelle inscription de ${x.eleve} par ton lien.`,
        titre: 'Nouvelle inscription',
        sous: x.d ? x.heure : maj(`${x.jour}, ${x.heure}`),
        d: x.d,
        ko: 'jarrive',
        recap: [
          ['Élève', x.eleve],
          ['Contact', x.contact],
          ['Séance', x.titre],
          ['Inscription', dit]
        ],
        cta: { url: x.lien, label: 'Ouvrir /Dojo' },
        pourquoi: 'Tu reçois cet e-mail car ton lien d’inscription a servi.'
      });
    },
    desinscriptionCoachMail: x =>
      ecrire('', x, {
        pourMoi: true,
        sujet: `Désinscription : ${x.eleve}, ${x.titre}, {jour} à {heure}`,
        mot: `Salut {moi}, ${x.eleve} ne vient plus : sa place est libre.`,
        titre: 'Désinscription',
        sous: maj(`${x.jour}, ${x.heure}`),
        ko: 'a-plus',
        recap: [
          ['Élève', x.eleve],
          ['Séance', x.titre]
        ],
        cta: { url: x.lien, label: 'Ouvrir /Dojo' },
        pourquoi: 'Tu reçois cet e-mail car une place s’est libérée par ton lien.'
      }),
    annulationCoachMail: x =>
      ecrire('', x, {
        pourMoi: true,
        sujet: `Annulation : ${x.eleve}, {jour} à {heure}`,
        mot: `Salut {moi}, ${x.eleve} a annulé son cours. Le créneau est de nouveau libre.`,
        titre: 'Un élève annule',
        sous: maj(`${x.jour}, ${x.heure}`),
        ko: 'annule',
        recap: [
          ['Élève', x.eleve],
          ['Cours', x.nom]
        ],
        cta: { url: x.lien, label: 'Ouvrir mon planning' },
        pourquoi: 'Tu reçois cet e-mail car un élève a annulé un cours réservé sur ta page.'
      })
  };

  /* ---------- un exemple de chaque e-mail automatique, avec un élève inventé : l'aperçu et « M'envoyer un essai » ---------- */
  function exemple(type, profil, apercu) {
    const moi = (profil && (profil.prenom || prenomDe(profil.nom))) || 'Sarah',
      u = 'https://dojo.riseandmove.fr/',
      x = {
        profil: { nom: moi, prenom: moi, ...(profil || {}) },
        apercu,
        first: 'Léa',
        nom: 'Cours individuel',
        d: '2026-11-24',
        heure: '18 h',
        duree: '1 h',
        lieu: 'En salle',
        coach: moi,
        page: u,
        lien: u,
        stop: u,
        present: u,
        absent: u,
        ag: { google: u }
      };
    const regl = reglage(profil && profil.reglages, type);
    const F = {
      confirmation: () => M.resaMail({ ...x, prix: 45 }),
      rappel: () => M.rappelMail({ ...x, avant: regl.delai }),
      reporte: () => M.reporteMail({ ...x, d: '2026-11-26', avantD: '2026-11-24', avantH: '18 h' }),
      annule: () => M.annuleMail({ ...x, pack: true, reste: 4 }),
      mot: () =>
        M.motMail({
          ...x,
          suivi: u,
          theme: 'Volée de revers',
          bilan: 'Ta volée de revers a passé un cap. La prochaine fois, on enchaîne avec la bandeja.'
        }),
      avis: () => M.avisMail({ ...x, nombre: regl.delai, etoiles: [u, u, u, u, u] }),
      invitation: () => M.invitationMail({ ...x, adresse: 'lea@exemple.test', aPoser: 3, pasMoi: u }),
      relance: () => M.invitationMail({ ...x, relance: true, adresse: 'lea@exemple.test', aPoser: 3, pasMoi: u }),
      bienvenue: () => M.bienvenueMail({ ...x, adresse: 'lea@exemple.test', aPoser: 3, creneau: 'Jeu. 26 nov., 12 h' }),
      pack: () => M.packMail({ ...x, nom: 'Pack 5 séances', faites: 4, total: 5, creneau: 'Mardi, 18 h' }),
      place: () => M.placeMail(x),
      reprise: () =>
        M.repriseMail({
          ...x,
          creneaux: [
            { d: '2026-12-01', h: '18 h' },
            { d: '2026-12-03', h: '12 h' },
            { d: '2026-12-05', h: '10 h' }
          ]
        }),
      reglement: () => M.reglementMail({ ...x, montant: 45 }),
      semaine: () =>
        M.semaineMail({
          ...x,
          periode: 'Du 23 au 29 novembre',
          cours: 14,
          premier: 'Lundi, 9 h, Hugo',
          bilans: 2,
          encaisser: 135
        })
    };
    return F[type]();
  }

  return {
    GMAIL,
    TYPES,
    GROUPES,
    VARIABLES,
    IMAGES,
    reglagesPropres,
    reglage,
    remplir,
    billet,
    exemple,
    long,
    court,
    ...M
  };
});
