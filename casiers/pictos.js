/* /Vestiaire — casiers/pictos.js : les pictogrammes et les unités des projets et des objectifs.
   Un picto : [clé, 'Nom, mots pour le chercher']. Une unité : [au singulier, au pluriel, 1 si elle accepte une virgule]. */
(function () {
  const VE = window.VE;
  Object.assign(window.SoclePictos, {
    'dossier': ['M3 6H10L12 8.5H21V19H3Z'],
    'marque': ['M6 3H18V21L12 16L6 21Z'],
    'cahier': ['M6 3H19V21H6ZM3 7H8M3 12H8M3 17H8M12 8H16'],
    'diplome': ['M12 4L22 9L12 14L2 9ZM6 11V16C9 19 15 19 18 16V11M22 9V15'],
    'ampoule': ['M9 17H15M10 21H14M9 17C9 14 6 13 6 9A6 6 0 0 1 18 9C18 13 15 14 15 17'],
    'langue': ['M4 4H20V16H12L7 20V16H4ZM9 13L12 7L15 13M10 11H14'],
    'calcul': [
      'M5 3H19V21H5ZM8.5 7.5H15.5M8.5 12V12.1M12 12V12.1M15.5 12V12.1M8.5 16.5V16.6M12 16.5V16.6M15.5 16.5V16.6'
    ],
    'globe': ['M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12ZM3 12H21M12 3C8 8 8 16 12 21C16 16 16 8 12 3'],
    'journal': ['M4 5H17V19H6A2 2 0 0 1 4 17ZM17 9H21V17A2 2 0 0 1 19 19H17M7.5 9H13.5M7.5 13H13.5'],
    'chaussure': ['M3 7V19H21V15C17 15 14 13 13 7L10 9.500L7 7ZM3 15.500H14'],
    'velo': [
      'M2.5 16A3.5 3.5 0 1 0 9.5 16A3.5 3.5 0 1 0 2.5 16ZM14.5 16A3.5 3.5 0 1 0 21.5 16A3.5 3.5 0 1 0 14.5 16ZM6 16L9 9H15L18 16M9 9L12 16L15 9M7.5 6H10L9 9M15 9L14 5H17'
    ],
    'nage': [
      'M3 19C5 17 7 17 9 19C11 21 13 21 15 19C17 17 19 17 21 19M4 14L10 10L15 14M10 10L7 6.500L13 5M16 10A2 2 0 1 0 20 10A2 2 0 1 0 16 10Z'
    ],
    'haltere': ['M3 9.500V14.500M6.500 6V18M17.500 6V18M21 9.500V14.500M6.500 12H17.500'],
    'montagne': ['M2 20L9 7L13.500 15L16.500 11L22 20Z'],
    'ballon': [
      'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12ZM12 8L16 11L14.500 15.500H9.500L8 11ZM12 8V3M16 11L20.500 9.500M14.500 15.500L17 19.500M9.500 15.500L7 19.500M8 11L3.500 9.500'
    ],
    'basket': [
      'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12ZM3 12H21M12 3V21M6 5.500C9 9 9 15 6 18.500M18 5.500C15 9 15 15 18 18.500'
    ],
    'neige': [
      'M12 3V21M4.200 7.500L19.800 16.500M19.800 7.500L4.200 16.500M9.500 4.500L12 7L14.500 4.500M9.500 19.500L12 17L14.500 19.500'
    ],
    'chrono': ['M5 14A7 7 0 1 0 19 14A7 7 0 1 0 5 14ZM12 14V10.500M9.500 3H14.500M12 3V7M18 7.500L19.500 6'],
    'medaille': ['M8 3L12 10L16 3M6.5 15.5A5.5 5.5 0 1 0 17.5 15.5A5.5 5.5 0 1 0 6.5 15.5Z'],
    'cible': ['M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12ZM7 12A5 5 0 1 0 17 12A5 5 0 1 0 7 12ZM12 12V12.1'],
    'route': ['M8 3L4 21M16 3L20 21M12 4V6.500M12 10.500V13.500M12 17.500V21'],
    'drapeau': ['M5 21V4H19L16 8.500L19 13H5'],
    'pomme': [
      'M12 8C9 5 4 7 4 12C4 17 8 21 10 21C11 21 11 20 12 20C13 20 13 21 14 21C16 21 20 17 20 12C20 7 15 5 12 8ZM12 8C12 5 13 3 15 3'
    ],
    'carotte': [
      'M14.500 9.500C11.500 6.500 8 8.500 7 12L4 20L12 17C15.500 16 17.500 12.500 14.500 9.500ZM14.500 9.500L20.500 3.500M15 4V9H20'
    ],
    'casserole': ['M4 10H17V17A2 2 0 0 1 15 19H6A2 2 0 0 1 4 17ZM17 12.500H22M7.500 3V6M10.500 3V6M13.500 3V6'],
    'tasse': ['M4 9H16V16A4 4 0 0 1 12 20H8A4 4 0 0 1 4 16ZM16 11H18A2.500 2.500 0 0 1 18 16H16M8 3V5.500M12 3V5.500'],
    'verre': ['M6 4H18L16.500 20H7.500ZM6.600 10H17.400'],
    'balance': ['M4 4H20V20H4ZM7.500 9.500A5.500 5.500 0 0 1 16.500 9.500L14 12.500H10Z'],
    'pilule': ['M5 13L13 5A4.240 4.240 0 0 1 19 11L11 19A4.240 4.240 0 0 1 5 13ZM9 9L15 15'],
    'lit': [
      'M3 6V19M3 16H21V19M21 16V12.500A2.500 2.500 0 0 0 18.500 10H10V16M5.3 12A1.2 1.2 0 1 0 7.7 12A1.2 1.2 0 1 0 5.3 12Z'
    ],
    'pinceau': ['M20.500 3.500L11 13M13 15.500L8.500 11C6 11.500 5 13 5 16C5 18 4 19 3 20C8 21 13 20 13 15.500'],
    'film': ['M3 5H21V19H3ZM7.500 5V19M16.500 5V19M3 12H7.500M16.500 12H21'],
    'note': [
      'M9 18V5L20 3V16M4 18A2.5 2.5 0 1 0 9 18A2.5 2.5 0 1 0 4 18ZM15 16A2.5 2.5 0 1 0 20 16A2.5 2.5 0 1 0 15 16Z'
    ],
    'guitare': [
      'M20 4L13 11M18 2.500L21.500 6M13.500 10.500C11.500 8 8.500 8.500 8.500 11.500C4 11 2 15.500 5 19C8.500 22 13 20 12.500 15.500C15.500 15.500 16 12.500 13.500 10.500ZM8.5 15.5V15.6'
    ],
    'piano': ['M3 5H21V19H3ZM9 5V13M15 5V13M9 13V19M15 13V19'],
    'micro': ['M9 6A3 3 0 0 1 15 6V11A3 3 0 0 1 9 11ZM5 11A7 7 0 0 0 19 11M12 18V21'],
    'casque': ['M4 15V12A8 8 0 0 1 20 12V15M4 14H7.500V20H4ZM16.500 14H20V20H16.500Z'],
    'ciseaux': [
      'M3.5 6A2.5 2.5 0 1 0 8.5 6A2.5 2.5 0 1 0 3.5 6ZM3.5 18A2.5 2.5 0 1 0 8.5 18A2.5 2.5 0 1 0 3.5 18ZM8 7.500L20 18.500M8 16.500L20 5.500'
    ],
    'puzzle': ['M4 8H8.500A2.500 2.500 0 1 1 13.500 8H18V12A2.500 2.500 0 1 1 18 17V21H4Z'],
    'manette': [
      'M8 7H16A4.500 4.500 0 0 1 20.500 11.500V14.500A2.500 2.500 0 0 1 16 16L15 14.500H9L8 16A2.500 2.500 0 0 1 3.500 14.500V11.500A4.500 4.500 0 0 1 8 7ZM8.500 9.300V12.300M7 10.800H10M16 11V11.1'
    ],
    'des': ['M4 4H20V20H4ZM8.5 8.5V8.6M15.5 8.5V8.6M12 12V12.1M8.5 15.5V15.6M15.5 15.5V15.6'],
    'cle': ['M4 8A4 4 0 1 0 12 8A4 4 0 1 0 4 8ZM11 11L20 20M16.500 16.500L19 14'],
    'marteau': ['M13 8L4 17L7 20L16 11M9.500 5L19 14.500L21.500 12L15 4Z'],
    'plante': ['M12 21V11M12 15C8 15 5 13 5 9C9 9 12 11 12 15ZM12 11C12 7 15 4 19 4C19 8 16 11 12 11ZM7 21H17'],
    'arbre': ['M12 3L6 10.500H9L4 17H20L15 10.500H18ZM12 17V21'],
    'valise': ['M3 8H21V20H3ZM9 8V4H15V8M8 8V20M16 8V20'],
    'avion': [
      'M12 3C10.500 3 10.500 5 10.500 9L3 14V16L10.500 14V18L8 20V21H16V20L13.500 18V14L21 16V14L13.500 9C13.500 5 13.500 3 12 3Z'
    ],
    'voiture': ['M3 16.500V12L5.500 6.500H18.500L21 12V16.500ZM3 12H21M6 16.500V19.500M18 16.500V19.500'],
    'train': [
      'M6 3H18V17H6ZM6 10.500H18M8 17L5 21M16 17L19 21M9.5 13.7V13.799999999999999M14.5 13.7V13.799999999999999'
    ],
    'ordinateur': ['M5 5H19V15H5ZM2 19H22'],
    'code': ['M8 7L3 12L8 17M16 7L21 12L16 17M13.500 5L10.500 19'],
    'mallette': ['M3 8H21V19H3ZM9 8V5H15V8M3 13H21'],
    'cadeau': [
      'M5 11.500V21H19V11.500M3 7.500H21V11.500H3ZM12 7.500V21M12 7.500C8 7.500 6.500 3 9.500 3C11.500 3 12 7.500 12 7.500C12 7.500 12.500 3 14.500 3C17.500 3 16 7.500 12 7.500'
    ],
    'panier': ['M2 4H5L8 16H18L20.500 8H6M9.5 20V20.1M16.5 20V20.1'],
    'patte': [
      'M12 12C9 12 7 15 7 17.500C7 20.500 10 20 12 19C14 20 17 20.500 17 17.500C17 15 15 12 12 12ZM5 11V12M9.500 6V8M14.500 6V8M19 11V12'
    ],
    'flamme': [
      'M12 3C13 7 18 9 18 14.500A6 6 0 0 1 6 14.500C6 11.500 8 10.500 8 8C10 9 10 10 10.500 11.500C12 9.500 12 6 12 3Z'
    ],
    'eclair': ['M13 3L5 14H11L10 21L19 10H13Z']
  });
  VE.PICTOS = [
    [
      'Lire et apprendre',
      [
        ['livre', 'Livre, lire, roman, lecture'],
        ['marque', 'Marque-page, pile à lire, livre'],
        ['cahier', 'Cahier, carnet, notes, devoirs'],
        ['journal', 'Journal, article, presse'],
        ['diplome', 'Diplôme, école, études, examen'],
        ['ampoule', 'Idée, ampoule'],
        ['langue', 'Langue, parler, traduire'],
        ['globe', 'Globe, monde, histoire, pays'],
        ['calcul', 'Calcul, maths, compte'],
        ['crayon', 'Crayon, écrire, dessin'],
        ['document', 'Document, papier, dossier'],
        ['code', 'Code, programmer']
      ]
    ],
    [
      'Sport',
      [
        ['sport', 'Raquette, padel, tennis'],
        ['balle', 'Balle, padel, tennis'],
        ['chaussure', 'Chaussure, course, courir, marche'],
        ['velo', 'Vélo, cyclisme'],
        ['nage', 'Nage, natation, piscine'],
        ['haltere', 'Haltère, muscu, force, renforcement'],
        ['etirement', 'Étirement, yoga, souplesse'],
        ['montagne', 'Montagne, randonnée, escalade'],
        ['ballon', 'Ballon, football'],
        ['basket', 'Basket, ballon'],
        ['neige', 'Neige, ski, hiver'],
        ['terrain', 'Terrain, match'],
        ['chrono', 'Chrono, temps, vitesse'],
        ['route', 'Route, marathon, distance'],
        ['cible', 'Cible, but, précision'],
        ['drapeau', 'Drapeau, arrivée, étape'],
        ['medaille', 'Médaille, tournoi, victoire'],
        ['trophee', 'Trophée, coupe, tournoi']
      ]
    ],
    [
      'Manger et santé',
      [
        ['repas', 'Couverts, repas, manger'],
        ['pomme', 'Pomme, fruit, santé'],
        ['carotte', 'Carotte, légume'],
        ['casserole', 'Casserole, cuisine, recette'],
        ['tasse', 'Tasse, café, thé'],
        ['verre', 'Verre, boire'],
        ['eau', 'Goutte, eau, boire'],
        ['balance', 'Balance, poids'],
        ['pilule', 'Pilule, médicament, vitamine'],
        ['coeur', 'Cœur, santé, amour'],
        ['lune', 'Lune, sommeil, nuit'],
        ['lit', 'Lit, sommeil, dormir']
      ]
    ],
    [
      'Créer et jouer',
      [
        ['pinceau', 'Pinceau, peinture, dessin'],
        ['photo', 'Photo, appareil'],
        ['film', 'Film, série, cinéma'],
        ['note', 'Musique, note, chanson'],
        ['guitare', 'Guitare, musique'],
        ['piano', 'Piano, musique'],
        ['micro', 'Micro, chant, podcast'],
        ['casque', 'Casque, musique, écouter'],
        ['ciseaux', 'Ciseaux, couture, bricolage'],
        ['puzzle', 'Puzzle, jeu'],
        ['manette', 'Manette, jeu vidéo'],
        ['des', 'Dé, jeu de société']
      ]
    ],
    [
      'Maison et travail',
      [
        ['maison', 'Maison, ménage, déménager'],
        ['cle', 'Clé, voiture, maison'],
        ['marteau', 'Marteau, travaux, bricolage'],
        ['plante', 'Plante, jardin'],
        ['arbre', 'Arbre, forêt, nature'],
        ['ordinateur', 'Ordinateur, travail, écran'],
        ['mallette', 'Mallette, travail, métier'],
        ['argent', 'Argent, économies, épargne'],
        ['panier', 'Panier, courses, achats'],
        ['cadeau', 'Cadeau, anniversaire, fête'],
        ['patte', 'Patte, chien, chat, animal'],
        ['message', 'Message, discuter, amis']
      ]
    ],
    [
      'Voyages et le reste',
      [
        ['valise', 'Valise, voyage, vacances'],
        ['avion', 'Avion, voyage'],
        ['voiture', 'Voiture, conduire, permis'],
        ['train', 'Train, voyage'],
        ['lieu', 'Lieu, endroit, ville'],
        ['agenda', 'Agenda, date, calendrier'],
        ['horloge', 'Horloge, heure, temps'],
        ['soleil', 'Soleil, été, matin'],
        ['etoile', 'Étoile, favori, rêve'],
        ['flamme', 'Flamme, calories, motivation'],
        ['eclair', 'Éclair, énergie, vite'],
        ['dossier', 'Dossier, projet']
      ]
    ]
  ];
  VE.UNITES = [
    [
      'Lecture',
      [
        ['page', 'pages'],
        ['chapitre', 'chapitres'],
        ['livre', 'livres'],
        ['mot', 'mots'],
        ['ligne', 'lignes']
      ]
    ],
    [
      'Temps',
      [
        ['minute', 'minutes'],
        ['heure', 'heures', 1],
        ['jour', 'jours'],
        ['semaine', 'semaines'],
        ['mois', 'mois']
      ]
    ],
    [
      'Distance',
      [
        ['kilomètre', 'kilomètres', 1],
        ['mètre', 'mètres'],
        ['pas', 'pas'],
        ['étage', 'étages'],
        ['longueur', 'longueurs'],
        ['mile', 'miles', 1]
      ]
    ],
    [
      'Sport',
      [
        ['fois', 'fois'],
        ['séance', 'séances'],
        ['match', 'matchs'],
        ['tournoi', 'tournois'],
        ['répétition', 'répétitions'],
        ['série', 'séries'],
        ['point', 'points']
      ]
    ],
    [
      'Quantité',
      [
        ['litre', 'litres', 1],
        ['verre', 'verres'],
        ['kilo', 'kilos', 1],
        ['gramme', 'grammes'],
        ['calorie', 'calories'],
        ['euro', 'euros', 1]
      ]
    ],
    [
      'Apprendre et créer',
      [
        ['leçon', 'leçons'],
        ['exercice', 'exercices'],
        ['morceau', 'morceaux'],
        ['recette', 'recettes'],
        ['épisode', 'épisodes'],
        ['photo', 'photos']
      ]
    ]
  ];
  const mots = {};
  VE.PICTOS.forEach(([, l]) => l.forEach(([k, t]) => (mots[k] = t.split(',')[0])));
  VE.nomPicto = k => mots[k] || 'Picto';
})();
