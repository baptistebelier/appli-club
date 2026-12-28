/* /Vestiaire — casiers/avancer.js : dire ce qui a avancé. Un seul panneau : les objectifs en haut, la quantité dessous.
   Il s'ouvre quand on coche un casier qui a des projets, ou depuis un objectif. Les calculs : avancer() dans regles.js. */
(function () {
  const VE = window.VE,
    { D, A, V, P, esc } = VE,
    $ = id => document.getElementById(id);
  const objectif = id => V.objectif(D.etat, id),
    objectifsDe = c => D.etat.projets.filter(p => p.casier === c.id).flatMap(p => p.objs),
    couleur = o => VE.couleurDe(V.projetDe(D.etat, o.id)),
    arrondi = n => Math.round(n * 10) / 10;

  /* ---------- ce que l'accueil, le calendrier et le bilan en disent ---------- */
  VE.notesDuJour = (c, d) =>
    objectifsDe(c)
      .map(o => [o, V.note(D.etat, o, d)])
      .filter(x => x[1]);
  /* « Dune, 394 sur 661 pages » ou « 3 objectifs en cours » */
  VE.enCours = c => {
    const l = V.proposes(D.etat, c.id);
    return !l.length
      ? ''
      : l.length > 1
        ? `${l.length} objectifs en cours`
        : `${l[0].nom}, ${VE.avancement(l[0]).replace('Pas', 'pas')}`;
  };
  /* dans le détail d'un jour : de quoi noter chaque objectif, ou corriger ce qui l'est déjà */
  VE.projetsANoter = (c, d) => {
    const l = [...new Set([...V.proposes(D.etat, c.id), ...VE.notesDuJour(c, d).map(x => x[0])])];
    return l.length
      ? VE.section(
          'Mes projets',
          VE.liste(
            l.map(o => {
              const n = V.note(D.etat, o, d);
              return VE.ligne({
                avant: VE.tuile({ c: c.c, p: o.p }),
                titre: o.nom,
                detail: n ? `${VE.ajout(n, o)} ce jour-là` : VE.avancement(o),
                a: n ? 'corriger' : 'avancerObjectif',
                data: `data-id="${o.id}" data-d="${d}"`
              });
            })
          )
        )
      : '';
  };
  A.avancerObjectif = d => VE.avancer({ oid: d.id, d: d.d });
  VE.projetsAvances = (jours, dit) => {
    const tous = D.etat.projets.flatMap(p => p.objs.map(o => [o, p])),
      l = tous.map(([o, p]) => [o, p, V.somme(D.etat, o, jours)]).filter(x => x[2] > 0),
      finis = tous.filter(([o]) => jours.includes(V.finLe(D.etat, o)));
    const ligne = (o, p, detail, fin) =>
      VE.ligne({
        avant: VE.tuile({ c: VE.couleurDe(p), p: o.p }),
        titre: o.nom,
        detail,
        a: 'voirObjectif',
        data: `data-id="${o.id}"`,
        fin
      });
    return (
      (l.length
        ? VE.section(
            'Mes projets ont avancé',
            VE.liste(
              l.map(([o, p, n]) =>
                ligne(
                  o,
                  p,
                  `+ ${VE.qte(n, o)}${VE.pourcent(o) ? ', ' + VE.pct(o) + ' % en tout' : `, ${VE.pct(o)} % du total`}`
                )
              )
            )
          )
        : '') +
      (finis.length
        ? VE.section('Atteint ' + dit, VE.liste(finis.map(([o, p]) => ligne(o, p, p.nom, P('cocher')))))
        : '')
    );
  };

  /* ---------- le panneau ---------- */
  let R = null; // { d, cid : le casier à cocher ou null, liste, sel, vals: { objectif: quantité à ajouter }, case: ouvert en cochant }
  VE.avancer = ({ cid = null, oid = null, d }) => {
    const p = oid && V.projetDe(D.etat, oid),
      c = p ? V.casierDe(D.etat, p) : V.casier(D.etat, cid),
      liste = oid ? [oid] : V.proposes(D.etat, cid).map(o => o.id);
    if (!liste.length || d > D.auj()) return;
    R = {
      d,
      cid: c && !V.enPause(c) && !V.fait(D.etat, c, d) ? c.id : null,
      liste,
      sel: liste[0],
      vals: {},
      case: !oid
    };
    peindre();
  };
  const position = o => o.mode === 'b';
  const pas = o => {
    if (VE.pourcent(o)) return [1, 5, 10];
    const t = o.total;
    if (t <= 12) return [1];
    if (t <= 60) return [1, 5];
    if (t <= 250) return [1, 5, 10];
    if (t <= 2000) return [5, 10, 20];
    const g = 10 ** Math.floor(Math.log10(t / 100));
    return [g, 2 * g, 5 * g];
  };
  const reste = o => Math.max(0, arrondi(o.total - V.ouEnEst(D.etat, o)));
  const aNoter = () => R.liste.filter(id => R.vals[id]);
  function apres(o) {
    const la = V.ouEnEst(D.etat, o),
      n = R.vals[o.id] || 0,
      va = Math.max(0, arrondi(la + n)),
      part = x => Math.min(100, (x / o.total) * 100),
      c = V.casierDe(D.etat, V.projetDe(D.etat, o.id)),
      texte = !n
        ? VE.pourcent(o)
          ? `Tu en es à ${VE.nombre(la)} %`
          : `${VE.nombre(la)} sur ${VE.qte(o.total, o)}`
        : position(o)
          ? `${VE.qte(Math.abs(n), o)} de ${n > 0 ? 'plus' : 'moins'} que la dernière fois`
          : `De ${VE.nombre(la)} à ${VE.nombre(va)} sur ${VE.qte(o.total, o)}`;
    return `<div class="ve-avant" ${VE.fond(couleur(o))}><b style="width:${part(Math.max(la, va))}%"></b><i style="width:${part(Math.min(la, va))}%"></i></div><p class="t-petit t-second">${esc(texte)}</p>${V.memeUnite(c, o) ? `<p class="t-petit t-second">${esc(`Compte aussi pour ton rythme : ${VE.unite(c.obj.n, c.obj.u)} par ${c.obj.par === 's' ? 'semaine' : 'jour'}.`)}</p>` : ''}`;
  }
  const montre = o =>
    position(o) ? Math.max(0, arrondi(V.ouEnEst(D.etat, o) + (R.vals[o.id] || 0))) : R.vals[o.id] || 0;
  const ecrit = n => String(n).replace('.', ',');
  const choisis = () =>
    R.liste
      .map(id => {
        const o = objectif(id),
          n = R.vals[id];
        return `<button class="ve-objchoix" type="button" role="radio" aria-checked="${id === R.sel}" data-a="choisirObjectif" data-v="${id}">${VE.tuile({ c: couleur(o), p: o.p })}<span>${esc(o.nom)}</span>${n ? `<b>${n > 0 ? '+ ' : '− '}${VE.nombre(Math.abs(n))}</b>` : ''}</button>`;
      })
      .join('');
  function peindre() {
    const o = objectif(R.sel),
      p = V.projetDe(D.etat, o.id),
      c = V.casier(D.etat, R.cid),
      der = V.notes(D.etat, o)
        .filter(d => d < R.d && V.note(D.etat, o, d) > 0)
        .pop(),
      u = VE.pourcent(o) ? '%' : o.pl,
      rapides = [
        ...pas(o).map(n => [`plus:${n}`, `+ ${VE.nombre(n)}`]),
        position(o)
          ? ['fini', 'Fini']
          : der && [
              `vaut:${V.note(D.etat, o, der)}`,
              `${V.ecart(der, R.d) === 1 ? 'La veille' : 'Dernière fois'} : ${VE.nombre(V.note(D.etat, o, der))}`
            ]
      ].filter(Boolean),
      curseur = VE.pourcent(o)
        ? `<input class="ve-curseur" id="ve-glisse" type="range" min="0" max="100" step="1" value="${montre(o)}" style="--v:${montre(o)}%" data-i="glisserAvance" aria-label="Où en es-tu, en pourcentage">`
        : '';
    VE.panneau(
      R.liste.length > 1 ? 'Qu’est-ce qui a avancé ?' : position(o) ? 'Où en es-tu ?' : `Combien de ${o.pl} ?`,
      (R.liste.length > 1
        ? `<div class="ve-objchoisis" role="radiogroup" aria-label="Objectif" id="ve-objs">${choisis()}</div>`
        : '') +
        `<div class="carte ve-pile" ${VE.fond(couleur(o))}><div class="ve-grandpas"><button class="bouton-picto" type="button" data-a="pasAvance" data-n="-1" aria-label="Moins">${P('moins')}</button><label><input id="ve-q" inputmode="decimal" autocomplete="off" maxlength="9" value="${ecrit(montre(o))}" data-i="saisirAvance" aria-label="${esc(`${o.nom}, en ${VE.pourcent(o) ? 'pourcentage' : o.pl}`)}"><span class="t-fort">${esc(u)}</span></label><button class="bouton-picto" type="button" data-a="pasAvance" data-n="1" aria-label="Plus">${P('plus')}</button></div>${curseur}<div class="ve-rapides">${rapides.map(([v, t]) => `<button class="ve-pas" type="button" data-a="rapideAvance" data-v="${v}">${t}</button>`).join('')}</div></div>` +
        `<div class="carte ve-pile ve-pile--serree" id="ve-apres">${apres(o)}</div>` +
        (R.case && c
          ? '<button class="ve-lien ve-lien--centre" type="button" data-a="cocherSansNoter">Cocher sans rien noter</button>'
          : ''),
      {
        sous: `${R.liste.length > 1 ? (c || V.casierDe(D.etat, p) || p).nom : `${o.nom}, dans ${p.nom}`}, ${VE.date.proche(R.d).toLowerCase()}`,
        pied: VE.bouton(c ? 'Noter et cocher' : 'Noter', 'garderAvance', { genre: 'principal' })
      }
    );
    $('ve-panneau').querySelector('[data-a="garderAvance"]').disabled = !aNoter().length;
  }
  /* la quantité change : on ne redessine que ce qui en dépend, le clavier et le doigt restent en place */
  function poser(n, sauf) {
    const o = objectif(R.sel),
      la = V.ouEnEst(D.etat, o),
      v = Math.min(VE.pourcent(o) ? 100 : 9999999, Math.max(0, o.v ? arrondi(n) : Math.round(n)));
    R.vals[o.id] = position(o) ? arrondi(v - la) : v;
    if (sauf !== 'champ') $('ve-q').value = ecrit(v);
    if ($('ve-glisse')) {
      if (sauf !== 'curseur') $('ve-glisse').value = v;
      $('ve-glisse').style.setProperty('--v', v + '%');
    }
    $('ve-apres').innerHTML = apres(o);
    if ($('ve-objs'))
      window.Socle.accorder(
        $('ve-objs'),
        `<div class="ve-objchoisis" role="radiogroup" aria-label="Objectif" id="ve-objs">${choisis()}</div>`
      );
    $('ve-panneau').querySelector('[data-a="garderAvance"]').disabled = !aNoter().length;
  }
  const lire = () => VE.lireNombre('ve-q', 9999999);
  A.choisirObjectif = d => {
    R.sel = d.v;
    peindre();
  };
  A.pasAvance = d => poser(lire() + +d.n * (objectif(R.sel).total > 2000 ? pas(objectif(R.sel))[0] : 1));
  A.saisirAvance = () => poser(lire(), 'champ');
  A.glisserAvance = d => poser(+d.valeur, 'curseur');
  A.rapideAvance = d => {
    const [k, n] = d.v.split(':'),
      o = objectif(R.sel);
    poser(k === 'plus' ? lire() + +n : k === 'fini' ? V.ouEnEst(D.etat, o) + reste(o) : +n);
  };
  A.cocherSansNoter = () => {
    const { cid, d } = R;
    VE.fermer();
    VE.changerCase(cid, d, d !== D.auj());
    VE.demanderHumeur(cid, d);
  };
  /* remet les jours et les notes comme avant ces changements */
  const photo = ops =>
    ops.map(o =>
      o.t === 'av'
        ? { ...o, n: V.note(D.etat, objectif(o.id), o.d) }
        : { ...o, v: V.valeur(D.etat, V.casier(D.etat, o.id), o.d) || null }
    );
  A.garderAvance = () => {
    const ids = aNoter(),
      { d, cid } = R;
    if (!ids.length) return;
    const t = new Date(),
      ici = d === D.auj(),
      finis = ids.filter(id => V.acheve(D.etat, objectif(id))),
      ops = V.avancer(D.etat, Object.fromEntries(ids.map(id => [id, R.vals[id]])), d, {
        cid,
        coche: !!cid,
        heure: ici ? t.getHours() + t.getMinutes() / 60 : null,
        a: ici ? t.getTime() : 0
      }),
      avant = photo(ops);
    if (!VE.tenter(ops)) return;
    VE.fermer();
    VE.vibre();
    VE.redessiner();
    const neufs = ids.filter(id => !finis.includes(id) && V.acheve(D.etat, objectif(id)));
    if (!neufs.length) {
      const premier = ids.find(id => R.vals[id] > 0);
      if (premier) VE.montrerAvance(objectif(premier), R.vals[premier]);
      VE.annulable(
        cid
          ? `${V.casier(D.etat, cid).nom}, c’est ${V.fait(D.etat, V.casier(D.etat, cid), d) ? 'coché' : 'noté'}`
          : 'C’est noté',
        ids.map(id => `${objectif(id).nom} : ${VE.ajout(R.vals[id], objectif(id))}`).join(', '),
        () => {
          VE.tenter(avant);
          VE.redessiner();
        }
      );
    }
    if (cid) VE.feter();
    neufs.forEach(VE.feterObjectif);
    if (cid) VE.demanderHumeur(cid, d);
  };

  /* ---------- corriger ou effacer un jour noté ---------- */
  let C = null;
  A.corriger = d => {
    const o = objectif(d.id),
      n = V.note(D.etat, o, d.d);
    C = { id: d.id, d: d.d };
    VE.panneau(
      VE.date.proche(d.d),
      `<div class="carte ve-pile"><div class="ve-grandpas"><button class="bouton-picto" type="button" data-a="pasCorrige" data-n="-1" aria-label="Moins">${P('moins')}</button><label><input id="ve-q" inputmode="decimal" autocomplete="off" maxlength="9" value="${ecrit(n)}" aria-label="${esc(o.nom)}"><span class="t-fort">${esc(VE.pourcent(o) ? '% ce jour-là' : o.pl)}</span></label><button class="bouton-picto" type="button" data-a="pasCorrige" data-n="1" aria-label="Plus">${P('plus')}</button></div></div>` +
        VE.liste([
          VE.ligne({
            avant: VE.case('corbeille'),
            titre: 'Effacer cette note',
            detail: V.casierDe(D.etat, V.projetDe(D.etat, o.id)) ? 'La case de ce jour reste cochée' : '',
            a: 'effacerNote',
            danger: true,
            chevron: false
          })
        ]),
      {
        sous: `${o.nom}, ${VE.date.court(d.d)}`,
        pied: VE.bouton('Enregistrer', 'garderCorrige', { genre: 'principal' })
      }
    );
  };
  A.pasCorrige = d => VE.poserNombre('ve-q', lire() + +d.n);
  const corriger = n => {
    const o = objectif(C.id),
      ecart = arrondi(n - V.note(D.etat, o, C.d)),
      fini = V.acheve(D.etat, o),
      ops = V.avancer(D.etat, { [C.id]: ecart }, C.d),
      avant = photo(ops);
    VE.fermer();
    if (!ops.length || !VE.tenter(ops)) return;
    VE.redessiner();
    if (!fini && V.acheve(D.etat, objectif(C.id))) return VE.feterObjectif(C.id);
    VE.annulable(n ? 'C’est corrigé' : 'Note effacée', o.nom, () => {
      VE.tenter(avant);
      VE.redessiner();
    });
  };
  A.garderCorrige = () => corriger(lire());
  A.effacerNote = () => corriger(0);
})();
