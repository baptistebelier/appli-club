/* Nouvelle /Buvette — buvette/autocollants.js : les autocollants Kō (socle/autocollants.js) dans ses discussions. */
(function () {
  const BV = window.BV,
    D = BV.D;
  window.Autocollants.brancher({
    A: BV.A,
    P: BV.P,
    plat: BV.plat,
    pluriel: BV.pluriel,
    panneau: BV.panneau,
    id: 'bv-panneau',
    prefs: D.prefs,
    garderPref: D.garderPref,
    envoyer: (cid, ko, dit) => window.Discussion.envoyer(cid, { txt: dit, ko })
  });
})();
