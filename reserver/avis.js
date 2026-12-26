/* La page affichée dans un autre site (avis.html) : un format, puis sa hauteur envoyée au cadre à chaque changement. */
(function () {
  const A = window.AvisEleves,
    q = new URLSearchParams(location.search),
    f = ['citation', 'badge'].includes(q.get('f')) ? q.get('f') : 'bloc',
    boite = document.getElementById('avis');
  document.documentElement.dataset.mode = 'jour'; // un site est clair, même le soir
  const mesurer = () =>
    parent.postMessage({ avis: 'hauteur', h: Math.ceil(boite.getBoundingClientRect().height) }, '*');
  new ResizeObserver(mesurer).observe(boite);
  (async () => {
    let d;
    try {
      d = q.get('demo')
        ? A.demo('Sarah Benali')
        : await fetch(
            `/api/public/avis?ou=site&nb=50&c=${encodeURIComponent(q.get('c') || '')}&k=${encodeURIComponent(q.get('k') || '')}`
          ).then(r => (r.ok ? r.json() : null));
    } catch (e) {
      d = null;
    }
    if (!d || !d.n) return mesurer(); // rien à montrer : le cadre reste invisible sur le site
    const page = /^https:\/\//.test(d.page || '') ? d.page : '',
      lien = (cls, corps) => {
        const a = document.createElement('a');
        Object.assign(a, { href: page, target: '_blank', rel: 'noopener', className: cls, innerHTML: corps });
        return a.outerHTML;
      },
      reserver = page ? lien('bouton bouton--principal', '<span class="bouton__nom">Réserver un cours</span>') : '';
    const dessiner = max => {
      boite.innerHTML =
        f === 'badge'
          ? page
            ? lien('av-badge-lien', A.badge(d))
            : A.badge(d)
          : f === 'citation'
            ? A.citation(d) + reserver
            : A.tickets(d, {
                max,
                lire: `<button class="bouton bouton--surface" type="button" data-tout><span class="bouton__nom">Lire les ${d.n} avis</span></button>`
              }) + reserver;
    };
    dessiner(3);
    boite.addEventListener('click', ev => {
      if (ev.target.closest('[data-tout]')) dessiner(50);
    });
  })();
})();
