/* Pages publiques de /Dojo — le ticket d'une séance partagée par un lien (Figma 363:390, 365:3, 365:45).
   Adresse : /s/<club>/<séance>/<jeton>. L'élève s'inscrit avec son compte ou un petit formulaire, et choisit lui-même comment il règle :
   la séance entre dans son pack ou son abonnement, ou elle est à part. Rien ne se paie ici ; aucun nom d'élève n'est montré. */
window.TicketSeance = function (O) {
  const { S, E, P, q, esc, $, jourLong, MOIS, JOURS, dt, maj, hTxt, euros, initiales, prenomDe } = O,
    { entete, page, charge, bouton, action, vide, champ, erreurChamp, appel } = O;
  let ecran = 'arrivee',
    fiche = '',
    fini = null;

  const min = h => {
    const m = /^(\d{1,2})\s*[h:]\s*(\d{0,2})/.exec(h || '') || [0, 12, 0];
    return +m[1] * 60 + (+m[2] || 0);
  };
  const duree = d => {
    const m = /(\d+)\s*h\s*(\d*)/.exec(d || '');
    return m ? +m[1] * 60 + (+m[2] || 0) : +(/(\d+)\s*min/.exec(d || '') || [0, 60])[1];
  };
  const court = d =>
    `${dt(d).getDate()} ${MOIS[dt(d).getMonth()].replace(/^(janv|févr|sept|oct|nov|déc|juil).+/, '$1.')}`;
  const prof = () => prenomDe(E.se.coach);
  const libres = () => Math.max(0, E.se.max - E.se.pris);
  const fiches = () => (E.moi && E.moi.verifie && E.moi.fiches) || [];
  const laFiche = () => fiches().find(f => f.id === fiche) || fiches()[0];

  /* ---------- le ticket ---------- */
  const ticket = tampon => {
    const s = E.se,
      n = libres(),
      t = min(s.h);
    return `<section class="rs-ticket"><div class="rs-ticket__date"><p>${esc(JOURS[dt(s.d).getDay()])}</p><b>${esc(court(s.d))}</b><p class="rs-ticket__heure">${esc(hTxt(t))} à ${esc(hTxt((t + duree(s.dur)) % 1440))}</p></div><div class="rs-ticket__talon">${tampon ? `<span class="rs-ticket__tampon">${P('cocher')}${esc(tampon)}</span>` : ''}<h1>${esc(s.titre)}</h1><p>${esc([s.lieu && s.lieu !== s.club ? s.lieu : '', s.club, s.coach ? 'avec ' + s.coach : ''].filter(Boolean).join(', '))}</p>${s.prix > 0 ? `<p class="rs-ticket__prix">${esc(euros(s.prix))} par élève</p>` : ''}${
      s.max > 12
        ? ''
        : `<span class="rs-ticket__places" aria-hidden="true">${Array.from({ length: s.max }, (_, i) => `<i${i < s.pris ? ' data-prise' : ''}></i>`).join('')}</span>`
    }<p class="rs-ticket__reste">${n ? `Il reste ${n} ${n > 1 ? 'places' : 'place'} sur ${s.max}` : `Complet : ${s.max} sur ${s.max}`}</p></div></section>`;
  };
  const deux = (corps, tampon) =>
    `<div class="rs-duo">${ticket(tampon)}<div class="rs-duo__suite">${corps}</div></div>`;
  const nu = () => {
    entete('', '');
    $('#rs-entete').hidden = true; // le ticket porte lui-même le titre
  };
  const mot = (titre, texte, plus = '') =>
    `<div class="rs-carte"><p class="rs-carte__titre">${esc(titre)}</p><p class="rs-texte">${esc(texte)}</p></div>${plus}`;

  /* ---------- comment tu règles ? ---------- */
  const choix = (v, titre, detail, coche) =>
    `<label class="rs-regle"><input type="radio" name="regle" value="${esc(v)}"${coche ? ' checked' : ''}><span><b>${esc(titre)}</b><small>${esc(detail)}</small></span></label>`;
  const aPart = coche =>
    choix(
      'seance',
      E.se.prix > 0 ? `À la séance, ${euros(E.se.prix)}` : 'À la séance',
      E.se.prix > 0 ? `À régler avec ${prof()}` : `Prix à voir avec ${prof()}`,
      coche
    );
  const comment = lignes =>
    `<fieldset class="rs-regles"><legend class="rs-section">Comment tu règles ?</legend>${lignes}</fieldset>`;
  const reste = p => (p.reste > 1 ? `il en reste ${p.reste}` : 'il en reste une');

  /* ---------- les écrans ---------- */
  function arrivee() {
    nu();
    page(
      deux(
        `${bouton('Je suis déjà élève', 'joueur', { classe: 'bouton--principal rs-large', a: 'tkEleve' })}${bouton('C’est ma première fois', 'plus', { classe: 'bouton--surface rs-large', a: 'tkNeuf' })}<p class="rs-texte rs-petit">Déjà élève : tu peux utiliser ton pack ou ton abonnement.</p>`
      ),
      'ticket'
    );
  }
  function regler() {
    const l = fiches(),
      f = laFiche();
    fiche = f.id;
    nu();
    const packs = f.packs || [],
      detail = f.inscrit
        ? 'Déjà inscrit à cette séance'
        : packs.length
          ? `${packs[0].nom} : ${reste(packs[0])}`
          : 'Pas de pack en cours';
    const qui =
      l.length > 1
        ? `<div class="rs-heures" role="group" aria-label="Pour qui ?">${l.map(x => `<button class="rs-heure" type="button" data-a="tkFiche" data-v="${esc(x.id)}" aria-pressed="${x.id === f.id}">${esc(prenomDe(x.nom))}</button>`).join('')}</div>`
        : '';
    page(
      deux(
        `<form class="rs-champs" id="f" novalidate>${qui}<div class="rs-carte rs-coach"><span class="avatar rs-avatar">${esc(initiales(f.nom))}</span><span class="ligne__textes"><span class="ligne__titre">${esc(f.nom)}</span><span class="ligne__detail">${esc(detail)}</span></span></div>${
          f.inscrit
            ? `<p class="rs-texte">Ta place est prise. Pour te retirer, ouvre le lien de ton e-mail de confirmation.</p>`
            : `${comment(
                packs
                  .map((p, i) =>
                    choix(
                      p.k,
                      p.t === 'abo' ? 'Avec mon abonnement' : 'Avec mon pack',
                      `${p.nom}, ${reste(p)}`,
                      i === 0
                    )
                  )
                  .join('') + aPart(!packs.length)
              )}${action(bouton('Je m’inscris', 'cocher', { classe: 'bouton--principal', type: 'submit' }))}`
        }<button class="rs-lien" type="button" data-a="autreAdresse">Ce n’est pas toi ? Changer de compte</button></form>`
      ),
      'ticket-regle'
    );
    $('#f').addEventListener('submit', ev => {
      ev.preventDefault();
      const r = ev.target.querySelector('[name=regle]:checked');
      if (!f.inscrit && r) envoyer(ev.target, { fiche: f.id, regle: r.value });
    });
  }
  function infos() {
    entete('Tes informations', `${jourLong(E.se.d)}, ${E.se.h}`, 'ticket');
    page(
      `<form class="rs-champs rs-infos" id="f" novalidate>${champ('prenom', 'Prénom', { auto: 'given-name' })}${champ('nom', 'Nom', { auto: 'family-name' })}${champ('email', 'E-mail', { type: 'email', auto: 'email', mode: 'email', valeur: (E.moi && E.moi.verifie && E.moi.email) || '' })}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', mode: 'tel' })}<input type="text" name="site" tabindex="-1" autocomplete="off" class="rs-cache" aria-hidden="true">${comment(aPart(true) + choix('pack', 'J’ai déjà un pack ou un abonnement', `${prof()} vérifie avant la séance`))}<label class="case"><input type="checkbox" name="accord"><span>J’accepte que ${esc(prof())} garde ces informations pour ses séances.</span></label><p class="rs-oubli" role="alert" hidden>Coche la case pour accepter.</p>${action(bouton('M’inscrire', 'cocher', { classe: 'bouton--principal', type: 'submit' }))}</form>`,
      'ticket-infos'
    );
    $('#f').addEventListener('submit', ev => {
      ev.preventDefault();
      const f = ev.target,
        v = n => f[n].value.trim();
      f.querySelectorAll('.champ[data-etat="erreur"]').forEach(c => delete c.dataset.etat);
      if (!v('prenom')) return erreurChamp(f, 'prenom', 'Écris ton prénom.');
      if (!v('nom')) return erreurChamp(f, 'nom', 'Écris ton nom.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')))
        return erreurChamp(f, 'email', 'Cette adresse ne semble pas complète.');
      if (v('tel').replace(/\D/g, '').length < 6) return erreurChamp(f, 'tel', 'Écris ton numéro de téléphone.');
      // le mot est posé sous la case : un message en bas la cacherait
      f.querySelector('.rs-oubli').hidden = f.accord.checked;
      if (!f.accord.checked) {
        f.accord.focus({ preventScroll: true });
        return f.accord.closest('.case').scrollIntoView({ block: 'center' });
      }
      envoyer(f, {
        prenom: v('prenom'),
        nom: v('nom'),
        email: v('email'),
        tel: v('tel'),
        site: v('site'),
        accord: true,
        regle: f.querySelector('[name=regle]:checked').value
      });
    });
  }
  async function envoyer(f, corps) {
    try {
      fini = await S.occupe(f.querySelector('[type=submit]'), () => appel('seance', { ...O.lien(), ...corps }));
    } catch (e) {
      S.message({ etat: 'erreur', titre: e.message });
      // une place prise entre-temps, une séance annulée : le ticket dit où ça en est
      if (e.statut === 400)
        await lire().then(
          () => (E.se.etat === 'ouvert' ? null : dessiner()),
          () => null
        );
      return;
    }
    E.se.pris = Math.min(E.se.max, E.se.pris + 1);
    ecran = 'fait';
    dessiner();
  }
  function fait() {
    nu();
    page(
      deux(
        `${mot('C’est noté', `${fini.regle}. La confirmation part à ${fini.mail}, avec le lien pour te désinscrire jusqu’à 24 h avant.`)}${bouton('Ajouter à mon agenda', 'agenda', { classe: 'bouton--surface rs-large', a: 'tkAgenda' })}`,
        'Inscrit'
      ),
      'ticket-fait'
    );
  }
  const FERMES = {
    complet: () => ['La séance est complète', `Contacte ${prof()} : une place peut se libérer.`],
    coupe: () => ['Inscriptions fermées', `Contacte ${prof()} pour une place.`],
    annule: () => ['Séance annulée', `${prof()} a annulé cette séance.`],
    passe: () => ['Séance passée', `Contacte ${prof()} pour la prochaine.`]
  };
  function dessiner() {
    if (ecran === 'fait') return fait();
    const x = FERMES[E.se.etat];
    if (x) {
      nu();
      return page(deux(mot(...x())), 'ticket');
    }
    if (ecran === 'infos') return infos();
    return fiches().length ? regler() : arrivee();
  }

  const CONNU = 'resa-ticket-connu';
  const lireConnu = () => {
    try {
      return localStorage.getItem(CONNU) === '1';
    } catch (e) {
      return false;
    }
  };
  const retenirConnu = oui => {
    try {
      if (oui) localStorage.setItem(CONNU, '1');
      else localStorage.removeItem(CONNU);
    } catch (e) {}
  };
  const lire = async () => {
    const u = new URLSearchParams(O.lien());
    E.se = await appel('seance?' + u);
    E.o = { coach: E.se.coach, club: E.se.club };
  };
  async function ouvrir(garde) {
    if (!garde) {
      nu();
      // déjà venu connecté sur cet appareil : le squelette est celui du choix du règlement
      const connu = lireConnu();
      charge(connu ? 'ticket-regle' : 'ticket', !connu);
    }
    try {
      await Promise.all([lire(), O.relireMoi()]);
      retenirConnu(E.se.etat === 'ouvert' && fiches().some(f => !f.inscrit));
    } catch (e) {
      if (garde) throw e;
      entete('Inscription', '');
      return page(vide('attention', 'Lien indisponible', e.message));
    }
    dessiner();
  }
  /* connecté : son pack l'attend ; connu de personne ici, le formulaire garde son adresse */
  const connecte = () => {
    ecran = fiches().length ? 'arrivee' : 'infos';
    dessiner();
  };
  function retrait() {
    entete('Me désinscrire', '');
    page(
      `${vide('agenda', 'Te retirer de cette séance ?', 'Gratuit jusqu’à 24 h avant. Ta place se libère, et ton enseignant est prévenu.')}${action(bouton('Me désinscrire', 'fermer', { classe: 'bouton--danger', a: 'tkRetrait' }))}`
    );
  }
  return {
    ouvrir,
    retrait,
    connecte,
    aller: () => {
      if (ecran === 'infos') ecran = 'arrivee';
      dessiner();
    },
    occupe: () => ecran === 'infos',
    A: {
      tkEleve: () => O.connexion(),
      tkNeuf: () => {
        ecran = 'infos';
        dessiner();
      },
      tkFiche: v => {
        fiche = v;
        dessiner();
      },
      tkAgenda: () => {
        const t = min(fini.h);
        O.agenda([{ d: fini.d, t, annuler: fini.annuler }], { nom: fini.titre, duree: duree(fini.dur) });
      },
      tkRetrait: async (v, a) => {
        try {
          const r = await S.occupe(a, () =>
            appel('seance-retrait', { c: q.get('c'), i: q.get('i'), k: q.get('k'), t: q.get('t') })
          );
          page(
            O.fait(
              r.deja ? 'Déjà fait' : 'C’est fait',
              r.deja ? 'Tu n’étais plus inscrit à cette séance.' : `Ta place est libérée. Ton enseignant est prévenu.`
            )
          );
        } catch (e) {
          S.message({ etat: 'erreur', titre: e.message });
        }
      }
    }
  };
};
