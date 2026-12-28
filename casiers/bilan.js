/* /Vestiaire — casiers/bilan.js : ce que la semaine ou le mois raconte. */
(function () {
  const VE = window.VE,
    { D, A, V, esc } = VE;
  let vue = 'semaine';
  const compte = (c, l) => l.filter(d => V.fait(D.etat, c, d)).length;
  const EN_LETTRES = ['', 'Une', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix'];
  const lettres = n => EN_LETTRES[n] || VE.nombre(n);
  const casiers = jours => D.etat.casiers.filter(c => !V.enPause(c) || compte(c, jours));

  function semaine(auj) {
    const s = V.semaine(auj),
      avant = s.map(d => V.plus(d, -7)),
      l = casiers([...s, ...avant]),
      n = V.compte(D.etat, s),
      a = V.compte(D.etat, avant),
      reste = V.ecart(auj, s[6]),
      suite = reste === 0 ? '' : reste === 1 ? ', et il reste demain' : `, et il reste ${reste} jours`,
      phrase =
        n === a
          ? 'Autant que la semaine d’avant'
          : `${lettres(Math.abs(n - a))} de ${n > a ? 'plus' : 'moins'} que la semaine d’avant`,
      objectifs = l.filter(c => c.obj && !V.enPause(c));
    return (
      `<section class="ve-fonce"><p class="t-petit-fort t-second">Cases cochées</p><p class="ve-enorme">${n}</p><p class="t-petit t-second">${a ? phrase + suite : n ? 'Ta première semaine' + suite : 'Rien de coché pour l’instant' + suite}.</p></section>` +
      VE.projetsAvances(s, 'cette semaine') +
      VE.section(
        'Par casier',
        VE.liste(
          l.map(c => {
            const x = compte(c, s),
              e = x - compte(c, avant);
            return VE.ligne({
              avant: VE.tuile(c),
              titre: c.nom,
              detail: `${VE.pluriel(x, 'jour')}, ${e ? `${Math.abs(e)} de ${e > 0 ? 'plus' : 'moins'}` : 'autant qu’avant'}`,
              a: 'voirCasier',
              data: `data-id="${c.id}" data-rang="${c.id}"`,
              fin: VE.puce(`${x} sur ${c.jours.length}`)
            });
          })
        )
      ) +
      (objectifs.length
        ? VE.section(
            'Mes rythmes',
            VE.liste(
              objectifs.map(c => {
                const nom = `${VE.unite(c.obj.n, c.obj.u)} par ${c.obj.par === 's' ? 'semaine' : 'jour'}`;
                if (c.obj.par === 's') {
                  const t = V.total(D.etat, c, s);
                  return VE.ligne({
                    titre: nom,
                    detail: `${VE.nombre(t)} sur ${VE.nombre(c.obj.n)}`,
                    plus: VE.jauge(t / c.obj.n, c.c)
                  });
                }
                const passes = s.filter(d => d <= auj && V.attendu(D.etat, c, d)),
                  ok = passes.filter(d => V.atteint(D.etat, c, d)).length;
                return VE.ligne({
                  titre: nom,
                  detail: passes.length
                    ? `Tenu ${VE.pluriel(ok, 'jour')} sur ${passes.length}`
                    : 'Rien de prévu pour l’instant',
                  plus: VE.jauge(passes.length ? ok / passes.length : 0, c.c)
                });
              })
            )
          )
        : '')
    );
  }
  function mois(auj) {
    const jours = V.mois(auj),
      l = casiers(jours),
      debut =
        D.etat.casiers
          .map(c => V.cochesDe(D.etat, c)[0])
          .filter(Boolean)
          .sort()[0] || auj,
      passes = jours.filter(d => d <= auj && d >= debut),
      vides = passes.filter(d => d !== auj && !V.compte(D.etat, [d])).length,
      sem = [];
    jours.forEach(d => (V.rang(d) === 0 || !sem.length ? sem.push([d]) : sem[sem.length - 1].push(d)));
    const suite = V.serieGenerale(D.etat, auj).n;
    return (
      `<section class="ve-fonce"><p class="t-petit-fort t-second">Cases cochées</p><p class="ve-enorme">${V.compte(D.etat, jours)}</p>${VE.chiffres(
        [
          [suite, suite > 1 ? 'jours de suite' : 'jour de suite'],
          [vides, vides > 1 ? 'jours sans rien' : 'jour sans rien']
        ]
      )}</section>` +
      `<section class="carte ve-pile"><h2 class="t-section">Semaine par semaine</h2>${VE.barres(
        sem.map(s => ({
          n: V.compte(D.etat, s),
          nom: s.length > 1 ? `${+s[0].slice(8)}-${+s[s.length - 1].slice(8)}` : +s[0].slice(8),
          fort: s.includes(auj)
        }))
      )}</section>` +
      VE.projetsAvances(jours, 'ce mois-ci') +
      VE.section(
        'Par casier',
        VE.liste(
          l.map(c => {
            const base = passes.filter(d => V.attendu(D.etat, c, d)).length,
              n = compte(c, jours);
            return VE.ligne({
              avant: VE.tuile(c),
              titre: c.nom,
              detail: base ? `${VE.pluriel(n, 'jour')} sur ${base}` : 'Rien de prévu',
              plus: VE.jauge(base ? n / base : 0, c.c),
              a: 'voirCasier',
              data: `data-id="${c.id}" data-rang="${c.id}"`,
              chevron: false
            });
          })
        )
      )
    );
  }
  VE.ECRANS.bilan = {
    titre: () => ['Bilan', vue === 'semaine' ? 'Semaine du ' + VE.date.court(V.lundi(D.auj())) : VE.date.mois(D.auj())],
    corps() {
      if (!D.etat.casiers.length)
        return VE.vide(
          'je-regarde',
          'Pas encore de bilan',
          'Il se fait tout seul dès tes premières cases cochées.',
          VE.bouton('Créer un casier', 'nouveau', { genre: 'principal', picto: 'plus' })
        );
      return (
        VE.segments(
          'Période',
          [
            ['semaine', 'Semaine'],
            ['mois', 'Mois']
          ],
          vue,
          'vueBilan'
        ) +
        `<div class="ve-pile" data-periode="${vue}" data-genre="${vue}">${(vue === 'semaine' ? semaine : mois)(D.auj())}</div>`
      );
    }
  };
  A.vueBilan = d => {
    vue = d.v;
    VE.redessiner();
  };
})();
