/* À coller sur un site (Shopify…) : <div data-avis="club/enseignant" data-format="bloc|citation|badge"></div> et ce fichier.
   Il ne lit rien sur la page qui l'accueille : il pose un cadre et suit sa hauteur. Le code vient de /Dojo, Réglages, Mes avis. */
(function () {
  const ici = document.currentScript,
    base = new URL('.', ici.src),
    cadres = [];
  const poser = () =>
    document.querySelectorAll('[data-avis]:not([data-avis-pose])').forEach(d => {
      const [c, k] = d.dataset.avis.split('/'),
        f = d.dataset.format || 'bloc',
        i = document.createElement('iframe');
      d.dataset.avisPose = '1';
      i.src = `${base.href}avis.html?c=${encodeURIComponent(c || '')}&k=${encodeURIComponent(k || '')}&f=${encodeURIComponent(f)}`;
      i.title = 'Avis d’élèves';
      i.style.cssText = 'display:block;width:100%;height:0;border:0;color-scheme:light;background:transparent';
      cadres.push(i);
      d.appendChild(i);
    });
  addEventListener('message', ev => {
    if (ev.origin !== base.origin || !ev.data || ev.data.avis !== 'hauteur') return;
    const i = cadres.find(x => x.contentWindow === ev.source);
    if (i) i.style.height = Math.min(6000, Math.max(0, +ev.data.h || 0)) + 'px';
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poser);
  else poser();
})();
