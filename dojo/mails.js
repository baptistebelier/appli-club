/* Nouvelle /Dojo — dojo/mails.js : les e-mails automatiques (Réglages › E-mails, Figma 210:399).
   Une page par groupe d'e-mails avec un interrupteur par ligne ; une page par e-mail (sujet, mot, quand) avec l'aperçu en direct,
   dessiné par le même fichier que l'envoi (club/mails.js) ; une page pour inviter ses élèves à créer leur compte.
   Serveur : /api/coach/mails (GET, POST), /mails/essai, /mails/invites, /mails/inviter (lib/mails-dojo.js). */
(function () {
  const DJ = window.DJ,
    D = DJ.D,
    M = DJ.M,
    P = DJ.P,
    esc = DJ.esc,
    R = window.Reglages,
    MAILS = window.MAILS,
    B = DJ.B;
  const dire = (etat, titre, detail) => window.Socle.message({ etat, titre, detail });
  const rate = e => dire('erreur', 'Pas fait', e.status ? e.message : 'Vérifie ta connexion, puis réessaie.');
  const demo = () => D.mode !== 'live';
  const E = { regl: null, invites: null, charge: false, chargeInv: false, rate: false, rateInv: false, envoi: '' };
  const DEMO_INVITES = [
    ['Camille Roux', 'pret'],
    ['Hugo Blanc', 'pret'],
    ['Inès Faure', 'invite'],
    ['Nathan Colin', 'sansMail']
  ].map(([nom, etat], i) => ({ c: 'demo', id: 'd' + i, nom, etat, mail: etat === 'sansMail' ? '' : 'exemple' }));
  const types = () => Object.keys(MAILS.TYPES);
  const regl = k => MAILS.reglage(E.regl, k);

  async function charger() {
    if (E.charge || E.regl) return;
    if (demo()) return void (E.regl = {});
    E.charge = true;
    E.rate = false;
    try {
      E.regl = (await D.api('/api/coach/mails')).reglages || {};
    } catch (e) {
      E.rate = true;
    }
    DJ.redessiner();
    E.charge = false;
  }
  async function chargerInvites(encore) {
    if (E.chargeInv || (E.invites && !encore)) return;
    if (demo()) return void (E.invites = DEMO_INVITES.slice());
    E.chargeInv = true;
    E.rateInv = false;
    try {
      E.invites = (await D.api('/api/coach/mails/invites')).eleves || [];
    } catch (e) {
      E.rateInv = true;
    }
    DJ.redessiner();
    E.chargeInv = false;
  }
  async function enregistrer(suivants) {
    E.regl = demo()
      ? MAILS.reglagesPropres(suivants)
      : (await D.api('/api/coach/mails', { reglages: suivants })).reglages;
  }
  const attente = () =>
    E.rate
      ? `<p class="t-corps">Impossible de lire ce réglage.</p><button class="bouton bouton--surface" type="button" data-a="relireMails"><span class="bouton__nom">Réessayer</span></button>`
      : window.Socle.attendre('Lecture de tes e-mails…');

  /* ---------- la page E-mails ---------- */
  const ligne = k => {
    const t = MAILS.TYPES[k],
      r = regl(k);
    return `<div class="ligne dj-mail"><a class="dj-mail__lien" href="#/reglage/mail-${k}"><span class="ligne__textes"><span class="ligne__titre">${esc(t.nom)}</span><span class="ligne__detail">${esc(t.quand(r.delai))}</span></span>${P('droite')}</a>${
      t.fixe
        ? ''
        : `<label class="interrupteur"><input type="checkbox" role="switch" data-mail-type="${k}" aria-label="Envoyer « ${esc(t.nom)} »"${r.on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></label>`
    }</div>`;
  };
  /* « Mes avis » : l'envoi automatique s'allume là où l'enseignant le cherche */
  DJ.envoiAuto = k => {
    charger();
    if (!E.regl) return '';
    const r = regl(k);
    return `<label class="ligne-reglage"><span class="ligne-reglage__nom"><b class="t-corps-fort">Envoi automatique</b><span class="t-petit t-second appareil__detail">Après ${r.delai} cours, le soir</span></span><span class="interrupteur"><input type="checkbox" role="switch" data-mail-type="${k}"${r.on ? ' checked' : ''}><span class="interrupteur__piste"><span class="interrupteur__bouton"></span></span></span></label>`;
  };
  DJ.pageMails = () => {
    charger();
    if (!E.regl) return attente();
    return `<p class="t-corps t-second">Ils partent tout seuls, à ton nom. Quand un élève répond, tu reçois sa réponse sur ton adresse e-mail.</p>${MAILS.GROUPES.map(
      ([g, nom]) => {
        const l = types().filter(k => MAILS.TYPES[k].g === g);
        return R.bloc(
          nom,
          (g === 'compte'
            ? R.rangs([
                R.rang({
                  picto: 'envoyer',
                  titre: 'Inviter mes élèves',
                  detail: 'Un bouton, et chacun reçoit son lien',
                  href: '#/reglage/invitations'
                })
              ])
            : '') + `<div class="liste rangs">${l.map(ligne).join('')}</div>`
        );
      }
    ).join('')}`;
  };
  DJ.resumeMails = () => {
    if (!E.regl) return '';
    const l = types().filter(k => !MAILS.TYPES[k].fixe),
      n = l.filter(k => regl(k).on).length;
    return n ? { reussi: DJ.pluriel(n, 'actif') } : 'Coupés';
  };
  document.addEventListener('change', async ev => {
    const i = ev.target.closest('[data-mail-type]');
    if (!i) return;
    const k = i.dataset.mailType,
      on = i.checked;
    try {
      if (!(await window.Socle.bascule(i, on => enregistrer({ ...E.regl, [k]: { ...(E.regl[k] || {}), on } })))) return;
      dire('reussi', `${MAILS.TYPES[k].nom} : ${on ? 'activé' : 'coupé'}`, '');
    } catch (e) {
      rate(e);
    }
    DJ.redessiner();
  });

  /* ---------- un e-mail : ses textes, son délai, son aperçu ---------- */
  const garde = k => 'mail-' + k;
  const saisie = (k, v) => ({
    ...(E.regl[k] || {}),
    sujet: v.sujet,
    mot: v.mot,
    ...(v.delai ? { delai: +v.delai } : {})
  });
  const apercu = (k, v) =>
    MAILS.exemple(
      k,
      { nom: M.nom(D.moi), reglages: MAILS.reglagesPropres({ ...E.regl, [k]: saisie(k, v) }) },
      {
        images: new URL('mails/', document.baseURI).href,
        mode: (document.querySelector('[data-mode]') || document.body).dataset.mode || 'jour'
      }
    );
  DJ.pageMail = k => {
    charger();
    if (!E.regl) return attente();
    const t = MAILS.TYPES[k],
      r = regl(k),
      v = R.valeurs(garde(k), { sujet: r.sujet, mot: r.mot, ...(t.delai ? { delai: String(r.delai) } : {}) }),
      m = apercu(k, v);
    return `<div class="dj-mail-page"><form class="reglages__bloc" data-garde="${garde(k)}" data-mail="${k}">
        ${DJ.champ('sujet', 'Sujet', v.sujet, { requis: true, max: 120 })}
        ${DJ.champ('mot', 'Ton mot', v.mot, { requis: true, long: true, lignes: 5 })}
        <div class="dj-mail__variables" role="group" aria-label="Ajouter dans ton mot">${Object.entries(MAILS.VARIABLES)
          .map(
            ([cle, nom]) =>
              `<button class="bouton bouton--surface" type="button" data-a="mailVariable" data-v="{${esc(cle)}}">${P('plus')}<span class="bouton__nom">${esc(nom)}</span></button>`
          )
          .join('')}</div>
        ${
          t.delai
            ? DJ.choix(
                'delai',
                'Quand',
                t.delai.choix.map(n => [String(n), t.quand(n)]),
                String(v.delai)
              )
            : `<p class="t-petit t-second">Quand : ${esc(t.quand(0).toLowerCase())}.</p>`
        }
        <button class="bouton bouton--surface" type="button" data-a="mailEssai" data-id="${k}">${P('envoyer')}<span class="bouton__nom">M’envoyer un essai</span></button>
        ${E.regl[k] && (E.regl[k].sujet || E.regl[k].mot) ? `<button class="bouton bouton--discret" type="button" data-a="mailDepart" data-id="${k}">${P('annuler')}<span class="bouton__nom">Remettre le texte de départ</span></button>` : ''}
        ${R.barre(garde(k))}
      </form>
      <section class="reglages__bloc dj-mail__apercu"><h3 class="reglages__nom">Aperçu</h3><p class="t-corps-fort" data-mail-sujet>${esc(m.subject)}</p><iframe title="Aperçu de l’e-mail" sandbox="allow-same-origin" tabindex="-1" srcdoc="${esc(m.html)}"></iframe></section></div>`;
  };
  const f = k => async v => {
    if (!v.sujet.trim() || !v.mot.trim()) throw new Error('Écris un sujet et un mot.');
    await enregistrer({ ...E.regl, [k]: saisie(k, v) });
    return {
      titre: 'E-mail enregistré',
      detail: demo() ? 'Démonstration : rien n’est envoyé.' : 'Il servira dès le prochain envoi.'
    };
  };
  Object.keys(MAILS.TYPES).forEach(k => R.garder(garde(k), f(k)));
  /* l'aperçu suit la frappe, et prend la hauteur de son contenu */
  let minuteur = 0;
  document.addEventListener('saisie', ev => {
    const k = ev.target.dataset.mail;
    if (!k) return;
    const page = ev.target.closest('.dj-mail-page'),
      v = ev.detail.v;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => {
      if (!page.isConnected) return;
      const m = apercu(k, v);
      page.querySelector('[data-mail-sujet]').textContent = m.subject;
      page.querySelector('iframe').srcdoc = m.html;
    }, 250);
  });
  document.addEventListener(
    'load',
    ev => {
      const c = ev.target;
      if (!c.matches || !c.matches('.dj-mail__apercu iframe') || !c.contentDocument) return;
      c.style.height = c.contentDocument.documentElement.scrollHeight + 'px';
    },
    true
  );
  /* jour ou nuit : l'aperçu suit l'appli */
  new MutationObserver(() => document.querySelector('.dj-mail__apercu') && DJ.redessiner()).observe(document, {
    attributes: true,
    attributeFilter: ['data-mode'],
    subtree: true
  });
  DJ.A.mailVariable = (d, a) => {
    const z = a.closest('form').querySelector('textarea[name="mot"]');
    z.setRangeText(a.dataset.v, z.selectionStart, z.selectionEnd, 'end');
    z.focus();
    z.dispatchEvent(new Event('input', { bubbles: true }));
  };
  DJ.A.mailEssai = async (d, a) => {
    const k = a.dataset.id,
      form = a.closest('form'),
      v = { sujet: form.sujet.value, mot: form.mot.value, delai: (DJ.lire(form) || {}).delai };
    if (demo()) return dire('info', 'Démonstration', 'Connecte-toi pour recevoir un essai.');
    try {
      const r = await window.Socle.occupe(a, () =>
        D.api('/api/coach/mails/essai', { type: k, reglages: { ...E.regl, [k]: saisie(k, v) } })
      );
      dire('reussi', 'Essai envoyé', `Regarde ta boîte : ${r.a}`);
    } catch (e) {
      rate(e);
    }
  };
  DJ.A.mailDepart = async (d, a) => {
    const k = a.dataset.id,
      { on, delai } = E.regl[k] || {};
    try {
      await enregistrer({ ...E.regl, [k]: { on, delai } });
      dire('reussi', 'Texte de départ remis', '');
    } catch (e) {
      rate(e);
    }
    DJ.redessiner();
  };
  DJ.A.relireMails = () => {
    E.rate = E.rateInv = false;
    DJ.redessiner();
  };

  /* ---------- inviter mes élèves ---------- */
  const ETATS = {
    pret: '',
    invite: 'Déjà invité, sans réponse',
    sansMail: 'Pas d’adresse e-mail sur sa fiche',
    refus: 'Ne veut plus d’invitation'
  };
  const lien = x => `#/eleve/${encodeURIComponent(x.id)}`;
  DJ.pageInvitations = () => {
    chargerInvites();
    if (!E.invites)
      return E.rateInv
        ? `<p class="t-corps">Impossible de lire tes élèves.</p><button class="bouton bouton--surface" type="button" data-a="relireMails"><span class="bouton__nom">Réessayer</span></button>`
        : window.Socle.attendre('Lecture de tes élèves…');
    const sans = E.invites.filter(x => x.etat !== 'compte'),
      prets = sans.filter(x => x.etat === 'pret'),
      avec = sans.filter(x => x.mail).length;
    if (!sans.length) return DJ.etat ? DJ.etat('reglages', 'Tout le monde a son compte', 'Rien à envoyer.') : '';
    const groupe = (titre, l) =>
      l.length
        ? R.bloc(
            `${titre} (${l.length})`,
            R.rangs(
              l.map(x =>
                R.rang({
                  avant: R.visage(x.nom),
                  titre: x.nom,
                  detail: ETATS[x.etat],
                  href: demo() ? '' : lien(x),
                  fleche: demo() ? '' : undefined
                })
              )
            )
          )
        : '';
    return `<section class="carte pile"><p class="t-carte">${DJ.pluriel(sans.length, 'élève n’a pas encore de compte', 'élèves n’ont pas encore de compte')}</p><p class="t-corps t-second">${avec} ${avec > 1 ? 'ont' : 'a'} une adresse e-mail. Chacun reçoit un lien pour choisir son mot de passe, puis retrouve ses formules et pose ses dates.</p>${
      prets.length
        ? `<button class="bouton bouton--principal" type="button" data-a="inviterTous">${P('envoyer')}<span class="bouton__nom">${prets.length > 1 ? `Inviter les ${prets.length} élèves` : 'Inviter cet élève'}</span></button>`
        : ''
    }</section>${groupe('À inviter', prets)}${groupe(
      'Déjà invités',
      sans.filter(x => x.etat === 'invite')
    )}${groupe(
      'Sans adresse e-mail',
      sans.filter(x => x.etat === 'sansMail')
    )}${groupe(
      'Refus',
      sans.filter(x => x.etat === 'refus')
    )}`;
  };
  /* la liste des noms est montrée avant l'envoi ; le serveur revérifie chaque élève */
  async function inviter(l, bouton) {
    if (!l.length) return;
    const noms = l.slice(0, 8).map(x => x.nom),
      reste = l.length - noms.length;
    const oui = await DJ.confirmer({
      titre: l.length > 1 ? `Écrire à ${l.length} élèves ?` : `Écrire à ${l[0].nom} ?`,
      texte:
        (l.length > 1 ? noms.join(', ') + (reste > 0 ? ` et ${reste} autres` : '') + '. ' : '') +
        'L’e-mail part tout de suite, avec un lien pour créer son compte.',
      oui: 'Envoyer',
      non: 'Pas maintenant'
    });
    if (!oui) return;
    if (demo()) return dire('info', 'Démonstration', 'Rien n’est envoyé.');
    try {
      const r = await window.Socle.occupe(bouton, () =>
        D.api('/api/coach/mails/inviter', { ids: l.map(x => ({ c: x.c, id: x.id })) })
      );
      if (r.envoyes) dire('reussi', DJ.pluriel(r.envoyes, 'invitation envoyée', 'invitations envoyées'), '');
      else dire('info', 'Rien à envoyer', 'Déjà invité aujourd’hui, ou compte déjà créé.');
    } catch (e) {
      rate(e);
    }
    chargerInvites(true);
  }
  DJ.A.inviterTous = (d, a) =>
    inviter(
      E.invites.filter(x => x.etat === 'pret'),
      a.isConnected ? a : null
    );
  /* sur la fiche d'un élève sans compte : l'inviter lui seul, ou d'abord écrire son e-mail */
  DJ.invitation = k => {
    if (M.estMembre(k)) return null;
    return (D.get('eleve', k) || {}).mail
      ? {
          detail: 'Pour retrouver ses séances et tes messages.',
          nom: 'Inviter à créer son compte',
          court: 'Inviter',
          attrs: `data-a="inviterEleve" data-k="${esc(k)}"`
        }
      : {
          detail: 'Il manque son e-mail pour l’inviter.',
          nom: 'Ajouter l’e-mail',
          court: 'Ajouter l’e-mail',
          attrs: `data-a="modifierEleve" data-id="${esc(k)}"`
        };
  };
  DJ.A.inviterEleve = (d, a) => {
    const k = a.dataset.k,
      e = D.get('eleve', k) || {};
    return inviter([{ c: D.club, id: k, nom: M.nom(k) || e.n }], a);
  };
})();
