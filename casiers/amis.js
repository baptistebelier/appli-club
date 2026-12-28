/* /Vestiaire — casiers/amis.js : les amis (leurs séries seulement), l'invitation, et ce qu'on leur montre. */
(function () {
  const VE = window.VE,
    { D, A, V, esc } = VE;
  const COULEURS = V.COULEURS;
  const serie = s => (s.pause ? 'en pause' : s.n ? VE.pluriel(s.n, s.u) : 'série à reprendre');
  const detail = a =>
    !a.series.length
      ? 'Ne partage rien pour l’instant'
      : a.series.every(s => s.pause)
        ? 'En pause'
        : a.series
            .filter(s => !s.pause)
            .slice(0, 2)
            .map(s => `${s.nom}, ${serie(s)}`)
            .join(' · ');
  const partages = () => D.etat.casiers.filter(c => c.partage);

  VE.ECRANS.amis = {
    titre: () => ['Amis', 'Photo et séries partagées'],
    ouvrir: () => D.lireAmis(),
    corps() {
      const inviter = VE.bouton('Inviter un ami', 'inviter', { genre: 'principal', picto: 'plus' });
      if (!D.amis)
        return D.erreurAmis
          ? `<div class="carte ve-pile"><h2 class="t-section">Tes amis ne s’affichent pas</h2><p class="t-petit t-second">${esc(D.erreurAmis)}</p>${VE.bouton('Réessayer', 'relireAmis')}</div>`
          : window.Socle.attendre('Chargement de tes amis');
      const vu = partages().length
        ? ''
        : VE.section(
            'Ce que tu montres',
            VE.liste([
              VE.ligne({
                avant: VE.case('oeil'),
                titre: 'Tes amis ne voient encore rien',
                detail: 'Choisis les séries que tu veux leur montrer',
                a: 'partage'
              })
            ])
          );
      if (!D.amis.length)
        return (
          VE.vide(
            'high-five',
            'Ton vestiaire est à toi seul',
            'Invite un ami : il verra les séries que tu choisis, et vous pourrez vous encourager.',
            inviter
          ) + vu
        );
      return (
        VE.section(
          'Aujourd’hui',
          VE.liste(
            D.amis.map((a, i) =>
              VE.ligne({
                avant: VE.visage(a.nom, COULEURS[i % COULEURS.length], a.photo),
                titre: a.nom,
                detail: detail(a),
                a: 'ami',
                data: `data-id="${esc(a.id)}"`,
                fin: a.encourage
                  ? VE.puce('Encouragé')
                  : a.series.some(s => !s.pause)
                    ? VE.bouton('Encourager', 'encourager', { petit: true, data: `data-id="${esc(a.id)}"` })
                    : '<span></span>'
              })
            )
          )
        ) +
        vu +
        inviter
      );
    }
  };
  A.relireAmis = (d, b) => window.Socle.occupe(b, () => D.lireAmis());
  A.encourager = async (d, b) => {
    if (!VE.connecte('encourager tes amis')) return;
    const a = D.amis.find(x => x.id === d.id);
    try {
      await window.Socle.occupe(b, () => D.api('/encourager', { id: a.id }));
      a.encourage = true;
      VE.dire(`${a.nom} saura que tu penses à sa série`);
    } catch (x) {
      VE.dire('Pas envoyé', x.message, 'erreur');
    }
    VE.redessiner();
  };
  A.ami = d => {
    const a = D.amis.find(x => x.id === d.id);
    if (!a) return;
    VE.panneau(
      a.nom,
      (a.series.length
        ? VE.liste(a.series.map(s => VE.ligne({ avant: VE.tuile(s), titre: s.nom, detail: VE.grand(serie(s)) })))
        : '<div class="carte"><p class="t-petit t-second">Rien de partagé pour l’instant.</p></div>') +
        `<button class="bouton maintenir bouton--plein" type="button" data-ami="${esc(a.id)}" data-fait="Un instant…">Maintiens pour retirer cet ami</button>`
    );
  };
  document.addEventListener('maintenu', async e => {
    const id = e.target.dataset.ami;
    if (!id) return;
    if (!VE.connecte('gérer tes amis')) return VE.fermer();
    try {
      await window.Socle.tenir(e.target, D.api('/retirer', { id }));
      D.amis = D.amis.filter(a => a.id !== id);
      D.etat.amis = D.amis.map(a => a.id);
      VE.dire('Ami retiré', 'Vous ne voyez plus vos séries.');
    } catch (x) {
      VE.dire('Pas retiré', x.message, 'erreur');
    }
    if (e.target.isConnected) VE.fermer();
    VE.redessiner();
  });

  /* ---------- inviter : un lien à envoyer soi-même ---------- */
  A.inviter = async () => {
    if (!VE.connecte('inviter un ami')) return;
    const p = VE.panneau('Inviter un ami', `<div data-attend>${window.Socle.attendre('Préparation du lien', 2)}</div>`),
      zone = p.querySelector('[data-attend]'),
      la = () => zone.isConnected && p.open && p.dataset.sortie === undefined;
    try {
      const { jeton } = await D.api('/invitation');
      if (!la()) return;
      const url = `${location.origin}/vestiaire/?ami=${encodeURIComponent(jeton)}`;
      VE.panneau(
        'Inviter un ami',
        `<p>Envoie-lui ce lien. Il marche trente jours, avec un compte de n’importe laquelle de nos applis.</p><div class="champ"><label class="champ__boite"><span class="champ__contenu"><input class="champ__saisie" id="ve-lien" readonly value="${esc(url)}"><span class="champ__nom">Lien d’invitation</span></span></label></div>${navigator.share ? VE.bouton('Envoyer le lien', 'envoyerLien', { genre: 'principal', picto: 'partager' }) : ''}${VE.bouton('Copier le lien', 'copierLien', { genre: navigator.share ? 'surface' : 'principal' })}`
      );
    } catch (x) {
      if (la()) VE.fermer();
      VE.dire('Pas d’invitation', x.message, 'erreur');
    }
  };
  const lien = () => document.getElementById('ve-lien').value;
  A.envoyerLien = () =>
    window.Socle.partager({ title: '/Vestiaire', text: 'Rejoins-moi dans /Vestiaire :', url: lien() }).then(
      VE.fermer,
      () => {}
    );
  A.copierLien = async () => {
    try {
      await navigator.clipboard.writeText(lien());
      VE.fermer();
      window.Socle.message({ etat: 'reussi', titre: 'Lien copié', detail: 'Colle-le dans un message.', local: true });
    } catch (x) {
      document.getElementById('ve-lien').select();
      VE.dire('Copie-le à la main', 'Le lien est sélectionné.', 'info');
    }
  };

  /* ---------- arriver par l'invitation d'un ami ---------- */
  const jeton = () => new URLSearchParams(location.search).get('ami');
  const oublier = () => history.replaceState(history.state, '', location.pathname + location.hash);
  VE.lireInvitation = async () => {
    const t = jeton();
    if (!t) return;
    if (D.mode !== 'live')
      return VE.panneau(
        'Un ami t’invite',
        `<p>Connecte-toi pour ouvrir ton vestiaire et retrouver le sien. Un compte /Buvette, /Dojo ou /Pista marche aussi ici.</p><a class="bouton bouton--principal bouton--plein" href="${esc(D.adresseConnexion())}">Se connecter</a>`
      );
    try {
      const i = await D.api('/invitation?t=' + encodeURIComponent(t));
      if (i.moi || i.deja) {
        oublier();
        return VE.dire(
          i.moi ? 'C’est ta propre invitation' : `${i.nom} est déjà dans tes amis`,
          i.moi ? 'Envoie-la à un ami.' : '',
          'info'
        );
      }
      VE.panneau(
        `${i.nom} t’invite`,
        `<p>Vous verrez vos noms, vos photos de profil et les séries que chacun choisit de montrer. Rien d’autre.</p>${VE.bouton('Devenir amis', 'accepterAmi', { genre: 'principal' })}<button class="bouton bouton--surface bouton--plein" type="button" data-a="refuserAmi">Non merci</button>`
      );
    } catch (x) {
      oublier();
      VE.dire('Invitation impossible', x.message, 'erreur');
    }
  };
  A.refuserAmi = () => {
    oublier();
    VE.fermer();
  };
  A.accepterAmi = async (d, b) => {
    try {
      const { nom } = await window.Socle.occupe(b, () => D.api('/amis', { jeton: jeton() }));
      oublier();
      VE.fermer();
      D.lire().then(VE.redessiner, () => {}); // accepté : la liste se complète derrière
      VE.dire(`${nom} et toi, c’est fait`, 'Choisis les séries que tu lui montres.');
      VE.feter();
      VE.aller('amis');
      VE.tope();
    } catch (x) {
      VE.dire('Pas encore amis', x.message, 'erreur');
    }
  };

  /* ---------- ce que voient mes amis ---------- */
  VE.partageDit = () => {
    const l = partages();
    return !l.length
      ? 'Rien pour l’instant'
      : l.length === 1
        ? `La série de ${l[0].nom}`
        : `Les séries de ${l.length} casiers`;
  };
  A.partage = () =>
    VE.panneau(
      'Ce que voient mes amis',
      D.etat.casiers.length
        ? VE.liste(
            D.etat.casiers.map(c =>
              VE.ligne({
                avant: VE.tuile(c),
                titre: c.nom,
                fin: VE.interrupteur(`Montrer la série de ${c.nom}`, c.partage, 'partager', `data-id="${c.id}"`)
              })
            )
          )
        : '<div class="carte"><p class="t-petit t-second">Crée d’abord un casier.</p></div>',
      { sous: 'Ta photo, le nom du casier et sa série, jamais tes jours ni tes notes' }
    );
  A.partager = d => {
    VE.tenter({ t: 'casier', c: { ...V.casier(D.etat, d.id), partage: d.on } });
    VE.redessiner();
  };
})();
