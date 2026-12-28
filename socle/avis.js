/* Socle /RAM — socle/avis.js : le panneau des notifications, jour par jour (version A, choisie par Baptiste le 24/12/2026).
   Une notification : { at (ms ; absent = vrai en ce moment), cle, picto, titre, detail, a (action au toucher), d (ses données), reste (le panneau reste ouvert) }.
   Usage : const A = Avis.creer('dojo'); A.nouvelles(liste) ; A.panneau(liste) → { sous, outil, corps } ; A.lue(cle) ; A.toutLu(liste).
   Refermer le panneau vaut « tout lu » : creer('dojo', () => …) prévient l'appli, qui redessine sa cloche.
   Ce qui est lu est gardé sur l'appareil, club par club : x.club, le club d'une notification (Avis.clubDe(url)).
   A.autres(toutes, monClub, clubs) : une seule ligne par autre club où il y a du nouveau, sans son contenu. */
(function () {
  const esc = s =>
      String(s ?? '').replace(
        /[&<>"']/g,
        c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
      ),
    picto = (n, c) => window.Socle.picto(n, c),
    JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
    MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
    minuit = t => new Date(t).setHours(0, 0, 0, 0),
    // jours de calendrier entre deux dates (un changement d'heure ne compte pas)
    ecart = (a, b) => Math.round((minuit(b) - minuit(a)) / 864e5),
    heure = d => `${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`;

  /* sous quel titre la ranger, et quoi écrire à droite */
  function place(at, now) {
    if (!at) return ['Aujourd’hui', 'Maintenant'];
    const d = new Date(at),
      n = ecart(at, now),
      rang = (new Date(now).getDay() + 6) % 7; // lundi = 0
    if (n <= 0) return ['Aujourd’hui', heure(d)];
    if (n === 1) return ['Hier', heure(d)];
    if (n <= rang) return [JOURS[d.getDay()], heure(d)];
    if (n <= rang + 7) return ['La semaine dernière', JOURS[d.getDay()].slice(0, 3) + '.'];
    return ['Plus ancien', `${d.getDate()} ${MOIS[d.getMonth()]}`];
  }

  /* « Nouvelle réservation : Léa, ven. 8 janv. » → un titre court et son détail */
  function couper(txt) {
    const m = /^(.{3,44}?) : (.+)$/s.exec(txt || '');
    return m ? { titre: m[1], detail: m[2][0].toUpperCase() + m[2].slice(1) } : { titre: txt || '', detail: '' };
  }

  function creer(appli, vues) {
    const VU = appli + '-notif-vu',
      LUS = appli + '-notif-lus';
    const lire = () => {
      try {
        return {
          // première ouverture : ce qui a plus de deux jours n'est pas « nouveau » ; VU seul : la date d'avant les clubs séparés
          vu: club =>
            +localStorage.getItem(VU + '-' + (club || '')) || +localStorage.getItem(VU) || Date.now() - 2 * 864e5,
          lus: JSON.parse(localStorage.getItem(LUS) || '[]')
        };
      } catch (e) {
        return { vu: () => Date.now() - 2 * 864e5, lus: [] };
      }
    };
    const garder = (cle, v) => {
      try {
        localStorage.setItem(cle, v);
      } catch (e) {
        /* stockage interdit */
      }
    };
    const cleDe = x => String(x.cle || x.at),
      neuve = (x, { vu, lus }) => !(x.at && x.at <= vu(x.club)) && !lus.includes(cleDe(x));
    const ligne = (x, neuf, quand) => {
      const donnees = Object.entries(x.d || {})
          .map(([k, v]) => ` data-${k}="${esc(v)}"`)
          .join(''),
        b = x.a ? 'button' : 'div';
      return `<${b} class="avis__ligne"${x.a ? ` type="button"${x.reste ? '' : ' data-fermer'} data-a="${esc(x.a)}"${donnees}` : ''} data-avis="${esc(cleDe(x))}"${neuf ? ' data-neuve' : ''}><span class="avis__case">${picto(x.picto)}</span><span class="avis__textes"><span class="avis__titre">${esc(x.titre)}</span>${x.detail ? `<span class="avis__detail">${esc(x.detail)}</span>` : ''}</span><span class="avis__quand">${esc(quand)}${neuf ? '<span class="avis__point" role="img" aria-label="Nouvelle"></span>' : ''}</span></${b}>`;
    };
    const lue = cle => {
      const { lus } = lire();
      if (!lus.includes(cle)) garder(LUS, JSON.stringify(lus.concat(cle).slice(-200)));
    };
    // toucher une notification la marque comme lue, avant que l'écran où elle mène soit dessiné
    document.addEventListener(
      'click',
      e => {
        const l = e.target.closest && e.target.closest('button[data-avis]');
        if (l && l.closest(`[data-avis-de="${appli}"]`)) lue(l.dataset.avis);
      },
      true
    );
    const toutLu = (l, at = Date.now()) => {
      new Set(l.map(x => x.club || '')).forEach(c => garder(VU + '-' + c, String(at)));
      garder(LUS, JSON.stringify(l.filter(x => !x.at || x.at > at).map(cleDe)));
    };
    /* panneau refermé (croix, fond, retour, glissement) : ce qu'il montrait est vu. Ce qui arrive pendant qu'il est ouvert reste neuf. */
    const suivis = new WeakSet();
    let montre = null;
    const suivre = (l, at) => {
      montre = { l, at };
      queueMicrotask(() => {
        const d = document.querySelector(`dialog [data-avis-de="${appli}"]`)?.closest('dialog');
        if (!d || suivis.has(d)) return;
        suivis.add(d);
        d.addEventListener('close', () => {
          const m = montre;
          montre = null;
          if (!m || !m.l.some(x => (!x.at || x.at <= m.at) && neuve(x, lire()))) return;
          toutLu(m.l, m.at);
          if (vues) vues();
        });
      });
    };
    return {
      nouvelles: l => {
        const e = lire();
        return l.filter(x => neuve(x, e)).length;
      },
      autres: (l, ici, clubs) => {
        const e = lire();
        return clubs
          .filter(c => c.id !== ici)
          .map(c => {
            const neuves = l.filter(x => x.club === c.id && neuve(x, e));
            if (!neuves.length) return null;
            const at = Math.max(...neuves.map(x => x.at || 0));
            return {
              at,
              cle: `autre-${c.id}-${at}`,
              club: 'autre-' + c.id,
              picto: 'maison',
              titre: c.name,
              detail: `${neuves.length} nouveauté${neuves.length > 1 ? 's' : ''} dans ton autre club`,
              a: 'ouvrirClub',
              d: { id: c.id }
            };
          })
          .filter(Boolean);
      },
      lue,
      toutLu: l => toutLu(l),
      panneau: l => {
        const e = lire(),
          now = Date.now(),
          jours = [];
        let n = 0;
        suivre(l, now);
        l.slice()
          .sort((a, b) => (b.at || Infinity) - (a.at || Infinity) || 0)
          .forEach(x => {
            const [jour, quand] = place(x.at, now),
              neuf = neuve(x, e);
            if (neuf) n++;
            let j = jours.find(y => y.jour === jour);
            if (!j) jours.push((j = { jour, lignes: '' }));
            j.lignes += ligne(x, neuf, quand);
          });
        return {
          sous: n ? `${n} nouvelle${n > 1 ? 's' : ''}` : 'Tout est lu',
          outil: n
            ? `<button class="bouton bouton--surface bouton--petit" type="button" data-a="toutLu">${picto('cocher')}<span class="bouton__nom">Tout lu</span></button>`
            : '',
          corps: `<div class="avis" data-avis-de="${appli}">${jours
            .map(
              j => `<section><h3 class="avis__jour">${j.jour}</h3><div class="avis__bloc">${j.lignes}</div></section>`
            )
            .join('')}</div>`
        };
      }
    };
  }

  const clubDe = url => (/[?&]club=([\w-]+)/.exec(url || '') || [])[1] || '';

  window.Avis = { creer, couper, place, clubDe };
})();
