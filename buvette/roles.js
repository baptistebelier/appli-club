/* Nouvelle /Buvette — buvette/roles.js : les rôles du club, à côté des noms et dans Gérer le club.
   Les rôles et ce qu'ils ouvrent sont écrits une seule fois (regles.js, ROLES_CLUB) ; le serveur les contrôle.
   Seul un administrateur les change. Responsable de commission et capitaine se choisissent dans la même feuille :
   ils restent rangés dans la commission (resp) et dans l'équipe (cap). */
(function () {
  const BV = window.BV,
    D = BV.D,
    M = BV.M,
    P = BV.P,
    REG = window.REGLES,
    R = window.Reglages,
    esc = BV.esc;

  const ASPECT = {
      bureau: ['violet', 'cadenas'],
      president: ['bleu', 'club'],
      gerant: ['bleu', 'club'],
      secretaire: ['bleu', 'document'],
      tresorier: ['bleu', 'argent'],
      coach: ['orange', 'cours'],
      anim: ['rose', 'agenda'],
      bar: ['jaune', 'bar'],
      resp: ['vert', 'groupe'],
      cap: ['vert', 'trophee']
    },
    PERDU = {
      roles: 'les rôles',
      gestion: 'les réglages du club',
      adhesions: 'les adhésions',
      infos: 'les infos du club',
      tarifs: 'les tarifs',
      bar: 'le bar',
      publier: 'les publications du club',
      moderer: 'la modération',
      enseigner: 'les cours et les niveaux',
      liste: 'la liste des adhérents'
    };
  const role = id => REG.ROLES_CLUB.find(r => r.id === id);

  /* ---------- lire ---------- */
  M.nomsRoles = k => M.rolesDe(k).map(id => role(id).nom);
  /* responsables et capitaines : lus dans les commissions et les équipes, une seule fois par dessin */
  const charges = () =>
    D.uneFois('charges', () => {
      const o = {},
        plus = (k, x) => k && (o[k] = o[k] || []).push(x);
      D.liste('comm')
        .filter(c => !c.arch)
        .forEach(c => plus(c.resp, { type: 'resp', id: c.id, nom: BV.net(c.name) }));
      M.equipes().forEach(g => plus(g.cap, { type: 'cap', id: g.id, nom: BV.net(g.name) }));
      return o;
    });
  M.chargesDe = k => charges()[k] || [];
  /* ses rôles en étiquettes : { nom, coul, picto } */
  M.titresDe = k => {
    const l = M.rolesDe(k).map(id => ({ nom: role(id).nom, coul: ASPECT[id][0], picto: ASPECT[id][1] })),
      c = M.chargesDe(k),
      un = (type, nom) =>
        c.some(x => x.type === type) && l.push({ nom, coul: ASPECT[type][0], picto: ASPECT[type][1] });
    un('resp', 'Responsable de commission');
    // le club a peut-être déjà sa propre étiquette « Capitaine »
    if (!M.etiquettesDe(k).some(x => BV.plat(x.nom) === 'capitaine')) un('cap', 'Capitaine');
    return l;
  };
  /* à côté d'un nom : le rôle au club le plus parlant (la fonction plutôt que « Administrateur ») */
  BV.roleCourt = k => {
    const l = M.rolesDe(k),
      id = l.find(x => x !== 'bureau') || l[0];
    return id ? BV.htmlEtiquette({ nom: role(id).nom, coul: ASPECT[id][0], picto: ASPECT[id][1] }) : '';
  };

  /* ---------- la page Rôles ---------- */
  const ligne = k =>
    BV.ligne({
      a: 'rolesAdh',
      id: k,
      avant: BV.visage(k),
      titre: M.nom(k) + (k === D.moi ? ' (toi)' : ''),
      detail: M.chargesDe(k)
        .map(x => x.nom)
        .join(', '),
      plus: BV.rolesDe(k),
      chevron: false
    });
  BV.pageRoles = () => {
    const q = BV.plat(BV.F.gererRole),
      tous = M.adherents(),
      l = tous.filter(m => !q || BV.plat(M.nom(m.id)).includes(q)),
      avec = tous.filter(m => M.rolesDe(m.id).length || M.chargesDe(m.id).length),
      rang = m => REG.ROLES_CLUB.findIndex(r => M.rolesDe(m.id).includes(r.id));
    avec.sort((a, b) => (rang(a) < 0 ? 99 : rang(a)) - (rang(b) < 0 ? 99 : rang(b)));
    return `${R.bloc('L’équipe du club', BV.liste(avec.map(m => ligne(m.id))))}
      ${R.bloc(
        'Donner un rôle',
        `${BV.recherche('gererRole', 'Chercher un adhérent')}${
          l.length
            ? window.Repertoire.html(
                l.map(m => ({ nom: M.nom(m.id), html: ligne(m.id) })),
                { lettres: true }
              )
            : BV.etat('recherche', 'Rien trouvé', 'Essaie un autre nom.')
        }`
      )}
      ${R.bloc(
        'Ce que chaque rôle ouvre',
        BV.liste(
          REG.ROLES_CLUB.map(r => BV.ligne({ picto: ASPECT[r.id][1], titre: r.nom, detail: r.quoi })).concat(
            BV.ligne({ picto: 'groupe', titre: 'Responsable de commission', detail: 'Sa commission' }),
            BV.ligne({ picto: 'trophee', titre: 'Capitaine', detail: 'Son équipe et ses rencontres' })
          )
        )
      )}`;
  };

  /* ---------- la feuille d'une personne ---------- */
  const choix = (nom, titre, l) =>
    l.length
      ? `<div class="reglages__bloc"><h3 class="reglages__nom">${titre}</h3><div class="liste" role="group" aria-label="${titre}" data-coche-nom="${nom}">${l
          .map(
            x =>
              `<button class="ligne" type="button" data-bascule data-v="${esc(x.id)}" aria-pressed="${!!x.oui}"${x.fixe ? ' disabled' : ''}>${P(x.picto)}<span class="ligne__textes"><span class="ligne__titre">${esc(x.nom)}</span><span class="ligne__detail">${esc(x.detail)}</span></span>${P('cocher', 'bv-tag__oui')}</button>`
          )
          .join('')}</div></div>`
      : '';
  BV.A.rolesAdh = d => {
    if (!M.peut('roles')) return;
    const k = d.id,
      siens = M.rolesDe(k),
      moi = k === D.moi,
      tenu = (qui, mot) => (qui && qui !== k ? `${mot} : ${M.nom(qui)}` : qui ? 'C’est son rôle' : 'Personne encore');
    BV.feuille('Rôles de ' + BV.prenom(M.nom(k)), {
      nom: 'rolesAdh',
      id: k,
      bouton: 'Enregistrer',
      sous: 'Plusieurs rôles possibles',
      corps: `${choix(
        'roles',
        'Au club',
        REG.ROLES_CLUB.map(r => ({
          id: r.id,
          nom: r.nom,
          detail: moi && r.id === 'bureau' ? 'Un autre administrateur peut te le retirer' : r.quoi,
          picto: ASPECT[r.id][1],
          oui: siens.includes(r.id),
          fixe: moi && r.id === 'bureau'
        }))
      )}${choix(
        'comms',
        'Responsable de commission',
        D.liste('comm')
          .filter(c => !c.arch)
          .map(c => ({
            id: c.id,
            nom: BV.net(c.name),
            detail: tenu(c.resp, 'Responsable'),
            picto: 'groupe',
            oui: c.resp === k
          }))
      )}${choix(
        'caps',
        'Capitaine',
        M.equipes().map(g => ({
          id: g.id,
          nom: BV.net(g.name) || 'Équipe',
          detail: tenu(g.cap, 'Capitaine'),
          picto: 'trophee',
          oui: g.cap === k
        }))
      )}`
    });
  };
  const suite = l => (l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0]);
  BV.envoi('rolesAdh', async (v, f) => {
    const k = f.dataset.id,
      avant = M.rolesDe(k),
      roles = REG.rolesLire(v.roles),
      perdus = REG.rolesDroits(avant).filter(x => !REG.rolesDroits(roles).includes(x)),
      change = avant.join() !== roles.join();
    if (
      change &&
      perdus.length &&
      !(await BV.confirmer({
        titre: `Retirer des accès à ${BV.prenom(M.nom(k))} ?`,
        texte: `Fini pour cette personne : ${suite(perdus.map(x => PERDU[x]))}.`,
        oui: 'Retirer',
        danger: true
      }))
    )
      return;
    if (change) {
      if (D.mode === 'live') await D.duClub('role', { key: k, roles });
      else {
        D.fonctions = Object.assign({}, D.fonctions, { [k]: roles });
        D.roles[k] = REG.rolesNiveau(roles);
      }
    }
    D.liste('comm')
      .filter(c => !c.arch && (c.resp === k) !== v.comms.includes(c.id))
      .forEach(c =>
        D.modifier('comm', c.id, o => {
          o.resp = v.comms.includes(c.id) ? k : '';
          if (o.resp) o.mem = [...new Set((o.mem || []).concat(k))];
        })
      );
    M.equipes()
      .filter(g => (g.cap === k) !== v.caps.includes(g.id))
      .forEach(g => D.modifier('group', g.id, o => (o.cap = v.caps.includes(g.id) ? k : '')));
    if (change && D.mode === 'live') await D.synchroniser(true);
    BV.dire('Rôles enregistrés', [M.nom(k), M.nomsRoles(k).join(', ') || 'Adhérent'].join(' : '));
  });
})();
