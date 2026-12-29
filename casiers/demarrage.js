/* /Vestiaire — casiers/demarrage.js : le démarrage, une fois tous les écrans posés. */
(function () {
  const VE = window.VE,
    D = VE.D;
  VE.lireAdresse();
  VE.dessiner(true);
  window.Lancement.bientot(); // le squelette prend la suite si les données tardent
  // hors connexion et mises à jour. « connecte » reste faux : les rappels n'existent pas encore, aucun abonnement à prendre
  window.Appareil.demarrer({
    app: 'vestiaire',
    sw: /^https?:$/.test(location.protocol) ? 'sw.js?app=vestiaire' : '',
    connecte: () => false,
    ouvrir: () => {},
    redessiner: () => {}
  });
  D.demarrer().then(
    () => {
      VE.dessiner(true);
      window.Lancement.fini();
      D.lireAmis(); // lus d’avance : la page des amis est prête quand on y glisse
      if (!VE.premierLancement() || D.mode !== 'live') VE.lireInvitation();
    },
    e => {
      console.error(e);
      D.mode = 'erreur';
      D.erreur = e.message;
      VE.dessiner(true);
      window.Lancement.fini();
    }
  );
})();
