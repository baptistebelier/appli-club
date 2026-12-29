/* Écran de lancement, voir socle/lancement.css. Seul script chargé avant la page : il doit rester très court.
   1. le jour ou la nuit choisis dans l'appli valent dès le premier affichage ;
   2. Lancement.fini() retire l'écran dès que l'appli est prête, deux secondes au plus après son démarrage ;
   3. sur iPhone et iPad, l'image que le système montre avant la page est dessinée ici, à la taille exacte de l'écran. */
(function () {
  const doc = document,
    racine = doc.documentElement,
    appli = racine.dataset.app;
  try {
    const m = localStorage.getItem(appli + '-mode');
    if (m === 'jour' || m === 'nuit') racine.dataset.mode = m;
  } catch (e) {
    /* stockage interdit : le mode de l'appareil */
  }
  /* un seul logo par ouverture : pas d'écran de lancement quand l'appli vient de se recharger pour une mise à jour (socle/appareil.js) */
  try {
    if (sessionStorage.getItem('relance')) racine.dataset.sansLancement = '';
    sessionStorage.removeItem('relance');
  } catch (e) {
    /* stockage interdit : l'écran s'affiche */
  }
  const NUIT = {
    pista: ['#4a1625', '#f3e6e9', '#e07b92'],
    dojo: ['#332a4a', '#bedb75'],
    buvette: ['#1c3357', '#86a4d5'],
    vestiaire: ['#54373d', '#ffcfb6']
  };
  const JOUR = {
    pista: ['#74102a', '#f6dde3', '#ff3d6b'],
    dojo: ['#e0f50a', '#1b2206'],
    buvette: ['#2467d6', '#f3f5fa'],
    vestiaire: ['#fbcdb3', '#3b2720']
  };
  const ecran = () => doc.getElementById('lancement'),
    mesures = (l, h) => {
      const petit = Math.min(l, h),
        grand = petit >= 600;
      return {
        cote: Math.min(petit * (grand ? 0.46 : 0.66), 400),
        nom: grand ? Math.min(petit * 0.075, 64) : 36,
        haut: h * (grand ? 0.5 : 0.48)
      };
    };

  /* iPhone et iPad, appli installée : le téléphone montre d'abord l'image dessinée plus bas, sur tout l'écran. L'écran de
     lancement prend exactement cette place et ces couleurs, en mesures fixes : depuis iOS 26, la page naît trop courte puis
     s'agrandit (vu sur la vidéo de Baptiste), et tout ce qui se calait sur elle descendait d'un cran. Avant iOS 26, la page
     commence sous la barre de l'heure : on remonte d'autant. Ce que fait ce téléphone est retenu d'une ouverture à l'autre. */
  const debut = performance.now(),
    VU = 650,
    PLEIN = 'lancement-plein';
  let barre = null,
    retenir = () => {};
  if (navigator.standalone === true && !('sansLancement' in racine.dataset)) {
    const [p, g] = [screen.width, screen.height].sort((x, y) => x - y),
      debout = matchMedia('(orientation: portrait)').matches,
      l = debout ? p : g,
      h = debout ? g : p;
    const [fond, logo, accent] = (matchMedia('(prefers-color-scheme: dark)').matches ? NUIT : JOUR)[appli];
    // une fenêtre d'iPad plus petite que l'écran garde la mise en page ordinaire
    if (Math.abs(innerWidth - l) < 2) {
      let plein = CSS.supports('animation-timeline', 'scroll()') ? '1' : '0';
      try {
        plein = localStorage.getItem(PLEIN) || plein;
        retenir = () => Math.abs(innerWidth - l) < 2 && localStorage.setItem(PLEIN, innerHeight >= h - 1 ? '1' : '0');
      } catch (e) {
        /* stockage interdit : la version du système suffit */
      }
      const m = mesures(l, h),
        px = {
          haut: plein === '1' ? 0 : Math.min(0, innerHeight - h),
          h,
          cote: m.cote,
          nom: m.nom,
          bas: h - m.haut - m.cote / 2,
          'bas-nom': h * 0.055 + m.nom * 0.074
        };
      Object.entries(px).forEach(([k, v]) => racine.style.setProperty('--l-' + k, v.toFixed(2) + 'px'));
      racine.dataset.lancementCale = '';
    }
    const c = { fond, logo, accent: accent || logo };
    Object.entries(c).forEach(([k, v]) => racine.style.setProperty('--l-' + k, v));
    racine.style.colorScheme = fond === JOUR[appli][0] ? 'light' : 'dark'; // ni gris ni blanc avant la première image
    barre = doc.querySelector('meta[name="theme-color"]') || doc.createElement('meta');
    barre.dataset.avant = barre.content || '';
    barre.name = 'theme-color';
    barre.content = fond;
    if (!barre.isConnected) doc.head.append(barre);
  }

  /* Le logo s'en va quand l'appli est vraiment dessinée dessous : on laisse passer deux images, sinon le dessin de la page
     mange le fondu et le logo saute. Ce qui entre sur la page est déjà à sa place quand on la découvre. */
  let part = false;
  function fini() {
    const el = ecran();
    if (!el || part) return;
    part = true;
    if ('sansLancement' in racine.dataset) return el.remove();
    let pret = false;
    const partir = () => {
      if (pret) return;
      pret = true;
      doc.getAnimations().forEach(a => {
        const c = a.effect && a.effect.target,
          t = a.effect && a.effect.getComputedTiming();
        if (!c || el.contains(c) || !t || !Number.isFinite(t.endTime)) return;
        try {
          a.finish();
        } catch (e) {
          /* déjà terminée */
        }
      });
      requestAnimationFrame(() => {
        el.dataset.parti = '';
        racine.style.colorScheme = '';
        setTimeout(retenir, 1500);
        if (barre) {
          if (appli === 'vestiaire') barre.content = getComputedStyle(racine).getPropertyValue('--c-background').trim();
          else if (barre.dataset.avant) barre.content = barre.dataset.avant;
          else barre.remove();
        }
        setTimeout(() => el.remove(), appli === 'vestiaire' ? 600 : 320); // là, il s'ouvre comme une porte (casiers/vivant.css)
      });
    };
    // installée, le logo reste au moins le temps d'être vu : plus court, c'est un éclair. Les touchers passent à travers
    const encore = barre ? Math.max(0, VU - (performance.now() - debut)) : 0;
    setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(partir)), encore);
    setTimeout(partir, encore + 400); // page en arrière-plan : aucune image ne passe
  }
  window.Lancement = { fini, bientot: () => setTimeout(fini, 2000) };

  /* ---------- l'image de lancement d'iOS : lue par Safari au moment d'« Ajouter à l'écran d'accueil » ---------- */
  function image(l, h, traits, titre, [fond, logo, accent]) {
    const r = window.devicePixelRatio || 1,
      c = doc.createElement('canvas'),
      x = c.getContext('2d'),
      { cote, nom, haut } = mesures(l, h);
    c.width = Math.round(l * r);
    c.height = Math.round(h * r);
    x.scale(r, r);
    x.fillStyle = fond;
    x.fillRect(0, 0, l, h);
    x.fillStyle = logo;
    x.font = `400 ${nom}px Anton, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillText(titre, l / 2, h * 0.945 - nom * 0.2);
    x.translate((l - cote) / 2, haut - cote / 2);
    x.scale(cote / 40, cote / 40);
    traits.forEach(([d, a]) => {
      x.fillStyle = a ? accent : logo;
      x.fill(new Path2D(d));
    });
    return c.toDataURL('image/png');
  }
  async function imagesIos(traits, titre) {
    await doc.fonts.load('400 36px Anton', titre).catch(() => 0);
    const l = Math.min(screen.width, screen.height),
      h = Math.max(screen.width, screen.height);
    [
      ['portrait', l, h],
      ['landscape', h, l]
    ].forEach(([sens, a, b]) =>
      [
        ['light', JOUR],
        ['dark', NUIT]
      ].forEach(([mode, t]) => {
        const lien = doc.createElement('link');
        lien.rel = 'apple-touch-startup-image';
        lien.media = `screen and (orientation: ${sens}) and (prefers-color-scheme: ${mode})`;
        lien.href = image(a, b, traits, titre, t[appli]);
        doc.head.append(lien);
      })
    );
  }
  window.Lancement.imagesIos = imagesIos;
  // `standalone` n'existe que sur iPhone et iPad ; faux = ouvert dans Safari, donc pas encore installé
  if (navigator.standalone === false)
    doc.addEventListener('DOMContentLoaded', () => {
      const el = ecran();
      if (!el) return;
      const titre = el.textContent,
        traits = [...el.querySelectorAll('path')].map(p => [p.getAttribute('d'), p.classList.contains('accent')]);
      window.addEventListener('load', () => setTimeout(() => imagesIos(traits, titre).catch(() => 0), 1500));
    });
})();
