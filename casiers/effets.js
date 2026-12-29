/* /Vestiaire — casiers/effets.js : la boîte à outils des animations est commune (socle/effets.js) ; ici, les couleurs de /Vestiaire. */
(function () {
  'use strict';
  const fx = (window.VE.fx = window.Socle.fx);
  fx.couleurs = ['bleu', 'peche', 'lilas', 'lagon', 'vert'].map(k => `var(--k-${k})`).concat('var(--c-primary)');
})();
