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
    'eclair': ['M13 3L5 14H11L10 21L19 10H13Z'],
    /* ajoutés le 28/12/2026 (Figma, page 313:2) */
    course: ['M13 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM13 8L10 14L15 16L13 21M10 14L8 18H3M6 11L9 7.5L13 8L16 11H20'],
    marche: ['M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM12 8V14L16 21M12 14L7 21M6 13L12 8L17 12'],
    danse: ['M11 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM13 8V14L17 21M13 14L9 18L4 17M6 6L13 9L20 6'],
    meditation: [
      'M9.5 5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM12 10C9 10 8 12 6 15M12 10C15 10 16 12 18 15M4 19C7 16 10 17 12 18C14 17 17 16 20 19C17 21 7 21 4 19Z'
    ],
    tapis: ['M3 16a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM6 13H21V19H6M6 16V16.1'],
    corde: ['M4 3H7V9H4ZM17 3H20V9H17ZM5.500 9C5.500 24 18.500 24 18.500 9'],
    escalade: [
      'M8 15L8.500 18A3.600 3.600 0 0 0 15.500 18L18 7.500A3.700 3.700 0 0 0 14.500 3H9.500A3.700 3.700 0 0 0 6 7.500L6.800 10.500L10.500 14'
    ],
    boxe: [
      'M7 16C4 14 4 11 4 9C4 5 7 3 11 3C16 3 19 5 19 10C19 13 18 15 17 16V21H7ZM7 17H17M4.500 11C7 12.500 10 12 12 9'
    ],
    golf: ['M10 19V3L18 7L10 11M4 20C7 18 15 18 18 20'],
    rugby: ['M4 20C3 11 9 3 20 4C21 13 15 21 4 20ZM9 15L15 9M9.500 12L12 14.500M12 9.500L14.500 12'],
    volley: [
      'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM12 12C9 9 10 5 13 3.200M12 12C16 10.500 20 12.500 20.500 15M12 12C11 16 7 18 4.500 17'
    ],
    ski: [
      'M14 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM3 16L18 21C20 21.500 21 20.500 21 19M9.500 18L12 13.500L8 10.500L12.500 7L16 10.500H19'
    ],
    patin: [
      'M6 3H12V8L19 11V16H6ZM6.7 19a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0ZM14.7 19a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0Z'
    ],
    skate: [
      'M2 8C3 11 5 12 7 12H17C19 12 21 11 22 8M5.5 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM14.5 16a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z'
    ],
    surf: ['M12 2C7.500 6 7 12 8.500 17L9.500 21L12 19.500L14.500 21L15.500 17C17 12 16.500 6 12 2ZM12 7V15'],
    vague: [
      'M2 20C5 18 7 18 10 20C13 22 15 22 18 20C20 19 21 19 22 19.500M3 15C3 8 8 4 14 5C19 6 20 11 16.500 12C14 12.500 12.500 10.500 14 9'
    ],
    kayak: ['M8 16L16 8M3 21C2 18 4 15 7 15L9 17C9 20 6 22 3 21ZM21 3C22 6 20 9 17 9L15 7C15 4 18 2 21 3Z'],
    cheval: ['M6 21H9.500V18C6 14 7 7 12 7C17 7 18 14 14.500 18V21H18V18C23 12 20 3 12 3C4 3 1 12 6 18Z'],
    peche: ['M15 6V15A5 5 0 0 1 5 15V11L9 14M13 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z'],
    biceps: ['M4 20C3 12 5 6 8 3L12 4L11.500 8L9 9C10 11 10 12 10 14C13 10 21 11 21 16C21 19 18 20 14 20Z'],
    sifflet: ['M3 14a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 8H21V12H14.700M14 3V4.500M18 3L17 4.500M9 14V14.1'],
    podium: ['M3 21V14H9V21M9 14V8H15V21M15 12H21V21M2 21H22M12 3V4.500'],
    dossard: ['M4 4H20V20H4ZM10 10L12.500 8V16M10 16H15M7 7V7.1M17 7V7.1'],
    tente: ['M12 4L2 20H22ZM12 11L8 20M12 11L16 20'],
    sacados: ['M6 21V10A6 6 0 0 1 18 10V21ZM9 4.500V2.500H15V4.500M9 21V15H15V21M10 10H14'],
    gourde: ['M9 7V3H15V7M9 7L7 10V21H17V10L15 7ZM7 14H17'],
    boussole: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM16 8L13.500 13.500L8 16L10.500 10.500Z'],
    pain: ['M5 11A4 4 0 0 1 6 4H18A4 4 0 0 1 19 11V20H5ZM9 15L11 13M13 15L15 13'],
    fromage: ['M3 11L16 4C19 5 21 8 21 11ZM3 11V19H21V11M8 15V15.1M13 14.5V14.6M17 16V16.1'],
    oeuf: ['M12 3C8 3 5 9 5 14A7 7 0 0 0 19 14C19 9 16 3 12 3Z'],
    poisson: ['M3 12C6 6 13 6 17 12C13 18 6 18 3 12ZM17 12L21 7V17ZM7.5 11V11.1'],
    viande: [
      'M12.500 13.500C9 12 9 8 11 6C14 2 21 4 21 9C21 14 16 16 12.500 13.500ZM12.500 13.500L7 18C6 15.500 2.500 17 4 19.500C4.500 22.500 8.500 21 7 18'
    ],
    pizza: ['M3 7C8 3 16 3 21 7L12 21ZM5 10C9 7 15 7 19 10M10.5 13V13.1M14 12.5V12.6M12 17V17.1'],
    burger: [
      'M4 10C4 6 8 4 12 4C16 4 20 6 20 10ZM3 14L6 13L9 14.500L12 13L15 14.500L18 13L21 14M4 17H20V18A2 2 0 0 1 18 20H6A2 2 0 0 1 4 18Z'
    ],
    bol: ['M3 11H21C21 16 18 20 14 20H10C6 20 3 16 3 11ZM6 11C6 7 10 6 12 8C14 5 18 7 18 11'],
    soupe: ['M3 12H21C21 17 18 20 14 20H10C6 20 3 17 3 12ZM9 4C8 6 10 7 9 9M14 4C13 6 15 7 14 9'],
    brocoli: ['M7 13A4 4 0 0 1 6 6A4 4 0 0 1 12 4A4 4 0 0 1 18 6A4 4 0 0 1 17 13ZM10 13V21H14V13'],
    avocat: [
      'M12 3C9 3 9 8 7 11C4 16 7 21 12 21C17 21 20 16 17 11C15 8 15 3 12 3ZM9.5 15a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z'
    ],
    banane: ['M5 4L8 3C9 11 14 15 21 15C20 20 10 22 6 15C4 11 5 7 5 4Z'],
    cerise: [
      'M3.5 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM13.5 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM7 13.500C8 9 11 5 16 3C17 7 17 10 17 12.500'
    ],
    fraise: [
      'M12 21C7 18 4 13 5 9C8 7 16 7 19 9C20 13 17 18 12 21ZM8 4L12 7.500L16 4M12 7.500V3M9 12V12.1M15 12V12.1M12 16V16.1'
    ],
    citron: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM12 7V17M7.700 9.500L16.300 14.500M16.300 9.500L7.700 14.500'],
    glace: ['M6 10A6 6 0 0 1 18 10ZM7 10L12 21L17 10'],
    gateau: ['M4 21V12H20V21ZM4 16C7 18 9 14 12 16C15 18 17 14 20 16M12 12V8M12 4.500V5'],
    biscuit: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM9 8.5V8.6M14.5 9V9.1M15 14.5V14.6M9 15V15.1M12 12V12.1'],
    bonbon: ['M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0ZM8.500 10L3 7V17L8.500 14M15.500 10L21 7V17L15.500 14'],
    chocolat: ['M6 3H18V21H6ZM12 3V21M6 9H18M6 15H18'],
    vin: ['M7 3H17C18 9 16 13 12 13C8 13 6 9 7 3ZM12 13V21M8 21H16M7 8H17'],
    biere: ['M5 9H16V21H5ZM16 12H20V18H16M5 9C3 5 7 3 9 5C11 2 14 3 14 5C17 5 17 8 16 9M9 13V17M12 13V17'],
    bouteille: ['M10 3H14V8L17 12V21H7V12L10 8ZM7 16H17'],
    toque: ['M7 14A4 4 0 0 1 6.500 6.500A6 6 0 0 1 17.500 6.500A4 4 0 0 1 17 14V20H7ZM7 17H17'],
    pouls: ['M2 12H7L10 5L14 19L17 12H22'],
    cerveau: [
      'M12 5A3 3 0 0 0 7 5.500A3.500 3.500 0 0 0 4.500 11A4 4 0 0 0 6 17A3.300 3.300 0 0 0 12 18.500ZM12 5A3 3 0 0 1 17 5.500A3.500 3.500 0 0 1 19.500 11A4 4 0 0 1 18 17A3.300 3.300 0 0 1 12 18.500'
    ],
    souffle: [
      'M3 8H14A2.500 2.500 0 1 0 11.500 5.500M3 12H18A2.500 2.500 0 1 1 15.500 14.500M3 16H9A2.500 2.500 0 1 1 6.500 18.500'
    ],
    lotus: [
      'M12 5C8 9 8 15 12 19C16 15 16 9 12 5ZM8.700 10.500C6 9 4 9 2 10C3 15 7 19 12 19C17 19 21 15 22 10C20 9 18 9 15.300 10.500'
    ],
    sourire: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM8 14C9 17 15 17 16 14M9 9V9.1M15 9V9.1'],
    sieste: ['M4 12H11L4 20H11M14 4H20L14 11H20'],
    reveil: ['M5 13a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM12 9V13L15 15M5 3L2 6M19 3L22 6M7 19L5 21M17 19L19 21'],
    dent: [
      'M12 6C9 3 4 4 4 9C4 13 6 14 7 19C7.500 22 10 21 10 18C10 15 14 15 14 18C14 21 16.500 22 17 19C18 14 20 13 20 9C20 4 15 3 12 6Z'
    ],
    brosse: ['M3 15H21V19H3ZM12 15V10H21V15M15 10V12M18 10V12'],
    douche: [
      'M4 21V6A3 3 0 0 1 10 6V8M5.500 12A4.500 4.500 0 0 1 14.500 12ZM7 15.500V16.500M10 15.500V16.500M13 15.500V16.500M8.500 20V21M11.500 20V21'
    ],
    bain: ['M3 12H21V14A5 5 0 0 1 16 19H8A5 5 0 0 1 3 14ZM6 12V6A2.500 2.500 0 0 1 11 6M7 19L6 21M17 19L18 21'],
    savon: ['M4 12H20V20H4ZM8 16H16M7 6.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM13.5 6a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z'],
    creme: ['M7 10H17V21H7ZM10 10V6H14V10M12 6V3H17M10 15H14'],
    peigne: ['M3 6H21V11H3ZM5 11V18M8.500 11V18M12 11V18M15.500 11V18M19 11V18'],
    thermometre: ['M9.500 14V5.500A2.500 2.500 0 0 1 14.500 5.500V14A4 4 0 1 1 9.500 14ZM12 9V17'],
    pansement: ['M6 8H18A4 4 0 0 1 18 16H6A4 4 0 0 1 6 8ZM9 8V16M15 8V16M12 12V12.1'],
    trousse: ['M3 8H21V20H3ZM9 8V4H15V8M12 11V17M9 14H15'],
    sanstabac: [
      'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM5.700 5.700L18.300 18.300M6.500 13H9.500M15 13H17.500M17.500 10V10.100'
    ],
    lunettes: [
      'M3 14.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM14 14.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM10 14.500C11 13 13 13 14 14.500M3 14L5 6M21 14L19 6'
    ],
    bougie: ['M8 12H16V21H8ZM12 12V10M12 2.500C14 5 14 7.500 12 7.500C10 7.500 10 5 12 2.500Z'],
    bibliotheque: ['M4 4H8V20H4ZM8 7H12V20H8ZM13.500 8L17 7L20 19L16.500 20Z'],
    plume: ['M20 4C12 4 7 9 7 17C15 17 20 12 20 4ZM4 20L14 10'],
    lettres: ['M3 18L8 6L13 18M5 14H11M14.5 15a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM20.500 12V18'],
    regle: ['M3 15L15 3L21 9L9 21ZM7 11L9 13M10 8L12.500 10.500M13 5L15 7'],
    fiole: ['M9 3H15M10 3V9L4.500 18.500C4 20 4.500 21 6 21H18C19.500 21 20 20 19.500 18.500L14 9V3M7.500 14H16.500'],
    atome: [
      'M12 8C17 8 21 9.500 21 12C21 14.500 17 16 12 16C7 16 3 14.500 3 12C3 9.500 7 8 12 8ZM12 3C14.500 3 16 7 16 12C16 17 14.500 21 12 21C9.500 21 8 17 8 12C8 7 9.500 3 12 3ZM12 12V12.1'
    ],
    microscope: ['M8 4L12 2.500L15 10L11 11.500ZM5 21H19M14.500 7A6.500 6.500 0 0 1 13 19M6 15H12M9 19H14'],
    telescope: ['M3 12L17 5L19.500 10L5.500 16ZM12 13V16L8 21M12 16L16 21'],
    plan: ['M3 6L9 4L15 6L21 4V18L15 20L9 18L3 20ZM9 4V18M15 6V20'],
    expose: ['M3 4H21M5 4V15H19V4M12 15V21M8 21H16M8.500 11L11 8.500L13 10L15.500 7.500'],
    courbe: ['M3 3V21H21M7 15L11 10L14 13L20 6'],
    liste: [
      'M3 6L4.500 7.500L7.500 4.500M11 6H21M3 12L4.500 13.500L7.500 10.500M11 12H21M3 18L4.500 19.500L7.500 16.500M11 18H21'
    ],
    epingle: ['M8 3H16L14.500 10L18 14H6L9.500 10ZM12 14V21'],
    trombone: ['M8 8V16A4 4 0 0 0 16 16V6A2.500 2.500 0 0 0 11 6V15'],
    enveloppe: ['M3 5H21V19H3ZM3 6L12 13L21 6'],
    fusee: [
      'M12 2C16 5 17 10 16 16H8C7 10 8 5 12 2ZM8 11.500L4 15V19L8 16M16 11.500L20 15V19L16 16M12 19V21.500M10.7 9a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0 -2.6 0Z'
    ],
    robot: ['M5 8H19V19H5ZM12 8V4M9 16H15M2 12V15M22 12V15M9 12V12.1M15 12V12.1'],
    tirelire: ['M6 9C9 6 15 6 18 9L21 10V14L18 16L17 20H14V18H10V20H7L6 16C3 14 3 11 6 9ZM10 10H13M16.5 11.5V11.6'],
    portefeuille: ['M3 6H18V9M3 6V20H21V9H3M16.5 14.5V14.6'],
    bancaire: ['M3 5H21V19H3ZM3 10H21M7 15H11'],
    palette: [
      'M12 3A9 9 0 1 0 12 21C14 21 14 19 13 18C12 16 13 15 15 15H18C20 15 21 14 21 12C21 7 17 3 12 3ZM7.5 12V12.1M9.5 8V8.1M14.5 8V8.1'
    ],
    pelote: [
      'M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM5 6C10 7 15 12 16.500 17M3.500 13C7 12.500 10 15 11 19M10 3C14 5 18 9 19 13M16.500 17L21 21'
    ],
    bobine: ['M6 3H18V6H6ZM6 18H18V21H6ZM8 6V18M16 6V18M8 11L16 9M8 15L16 13'],
    video: ['M3 7H15V17H3ZM15 11L21 8V16L15 13'],
    tambour: ['M4 11C4 8 20 8 20 11V18C20 21 4 21 4 18ZM4 11C4 14 20 14 20 11M4 3L10 8M20 3L14 8'],
    vinyle: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0ZM9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM6 12A6 6 0 0 1 12 6'],
    radio: [
      'M3 9H21V20H3ZM6 9L17 4M15.500 13H17.500M15.500 16.500H17.500M6.5 14.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0Z'
    ],
    enceinte: ['M6 3H18V21H6ZM9 14.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM12 7V7.1'],
    theatre: ['M4 4H20V11C20 17 16 21 12 21C8 21 4 17 4 11ZM8 9H10M14 9H16M8.500 14C10 16.500 14 16.500 15.500 14'],
    echecs: [
      'M9 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM9 10H15M10.500 10C10.500 14 9 16 7 18M13.500 10C13.500 14 15 16 17 18M5 21V18H19V21Z'
    ],
    cartes: ['M3 7L12 4L17 18L8 21ZM15 4H21V18H17M9.500 10L12 13L10.500 15.500L8.500 12.500Z'],
    bowling: [
      'M2 15.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0ZM16.800 21H20.500C21.500 17 21.500 15 20 12.500C19 10.500 19 9 19.500 7A2.300 2.300 0 1 0 14.500 7C14.800 8 14.900 8.500 14.700 9.500M6.5 13V13.1M9.5 13.5V13.6M7.5 16V16.1'
    ],
    cerfvolant: ['M14 3L20 9L10 15L8 5ZM14 3L10 15M8 5L20 9M10 15C7 17 12 19 8 21'],
    briques: ['M3 10H21V20H3ZM6 10V6H10V10M14 10V6H18V10M3 15H21'],
    baguette: ['M4 20L14 10M17 3V7M15 5H19M19 11V13M18 12H20M8 4V6M7 5H9'],
    fete: ['M3 21L8 9L15 16ZM13 3V5.500M19 4L16.500 7.500M18.500 11.500H21M19 16V17'],
    balai: ['M21 3L13 11M9 10L14 15C14 19 11 21 3 21C4 16 5 12 9 10ZM8 21L9.500 17.500'],
    lavelinge: ['M4 3H20V21H4ZM4 7.500H20M8.5 14a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0Z'],
    tshirt: ['M8 3L3 6L5 11L7 10V21H17V10L19 11L21 6L16 3C15 6 9 6 8 3Z'],
    robe: ['M9 3L10 9L6 21H18L14 9L15 3M9 3C10 6 14 6 15 3M10 9H14'],
    sac: ['M4 9H20L21 21H3ZM8 12V7A4 4 0 0 1 16 7V12'],
    repassage: ['M3 18H21V15C21 12 19 10 16 10H9C6 11 4 14 3 18ZM9 10V6H18'],
    lampe: ['M8 3H16L19 11H5ZM12 11V20M8 20H16'],
    canape: ['M5 10V6H19V10M3 10H6.500V14H17.500V10H21V18H3ZM6 18V20M18 18V20'],
    porte: ['M6 21V3H18V21M3 21H21M14.5 12V12.1'],
    rouleau: ['M4 4H17V9H4ZM17 6.500H21V12H12V15M10 15H14V21H10Z'],
    tournevis: ['M20 4L13 11M11 9L15 13L8 20A2.830 2.830 0 0 1 4 16Z'],
    arrosoir: ['M7 10H16V20H7ZM16 16L20 10M18 8L22 12M7 18C2 18 2 12 7 12M8 10C8 5 15 5 15 10'],
    pelle: ['M17 3L21 7M19 5L11 13M8 10L14 16L10 20C7 22 2 17 4 14Z'],
    fleur: [
      'M10.4 8a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0ZM9.800 6.500A2.500 2.500 0 1 1 14.200 6.500A2.500 2.500 0 1 1 13.500 10.500A2.500 2.500 0 1 1 10.500 10.500A2.500 2.500 0 1 1 9.800 6.500ZM12 13V21M12 19C15 19 17 18 18 15'
    ],
    cactus: ['M9 21V6A3 3 0 0 1 15 6V21M9 15H7A2 2 0 0 1 5 13V10M15 17H17A2 2 0 0 0 19 15V12M5 21H19'],
    feuille: ['M5 19C2 10 8 3 20 4C21 15 15 22 5 19ZM3 21L14 10M9.500 14.500V10'],
    chaton: ['M5 4L9 7H15L19 4V13C19 18 16 20 12 20C8 20 5 18 5 13ZM11 15H13M9 11.5V11.6M15 11.5V11.6'],
    chien: [
      'M7 5L3.500 8V14H7M17 5L20.500 8V14H17M7 5H17V14C17 18 15 20 12 20C9 20 7 18 7 14ZM11 14.500H13M10 10V10.1M14 10V10.1'
    ],
    oiseau: ['M3 10L7 8C8 4 14 4 14 9C18 10 21 13 21 18H12C8 18 7 15 7 12ZM11 18V21M15 18V21M10.5 8.5V8.6'],
    papillon: [
      'M12 7V19M12 10C10 3 3 3 3 8C3 12 8 13 12 12M12 10C14 3 21 3 21 8C21 12 16 13 12 12M12 12C6 13 5 18 8 19.500C10 20 12 18 12 16M12 12C18 13 19 18 16 19.500C14 20 12 18 12 16'
    ],
    biberon: ['M8 9H16V21H8ZM9 9L10 6H14L15 9M12 6V3M8 13H11M8 17H11'],
    poussette: [
      'M3 5H6L8 13H20A8 8 0 0 0 12 5V13M8 13L9 16.500H18M8.5 19.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0ZM15.5 19.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z'
    ],
    bague: ['M6 15a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 3H15L16.500 5.500L12 9L7.500 5.500Z'],
    montre: ['M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0ZM9 8L10 3H14L15 8M9 16L10 21H14L15 16M12 10V12H13.500'],
    bus: ['M4 4H20V17H4ZM4 11H20M12 4V11M7 17V20M17 17V20M7.5 14V14.1M16.5 14V14.1'],
    moto: [
      'M2.5 16.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM15.5 16.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM5.500 16.500L9 11H15L18.500 16.500M15 11L13 6H17M9 11L7 9H4'
    ],
    trottinette: [
      'M3.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM15.5 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0ZM8.500 18H15.500M18 15.500L15 4H11'
    ],
    voilier: ['M3 17H21L18 21H6ZM12 17V3L20 14H12M9 7L5 14H9'],
    paquebot: ['M3 14H21L18 20H6ZM6 14V9H18V14M10 9V4H14V9'],
    ancre: ['M10 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0ZM12 7V21M8 11H16M4 14C4 19 8 21 12 21C16 21 20 19 20 14'],
    essence: ['M4 21V4H13V21M3 21H14M7 8.500H10M13 12H16V17A2 2 0 0 0 20 17V9L17 6'],
    passeport: ['M5 3H19V21H5ZM9 17H15M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z'],
    billet: ['M3 6H21V10A2 2 0 0 0 21 14V18H3V14A2 2 0 0 0 3 10ZM14 6V7.500M14 11V13M14 16.500V18'],
    palmier: [
      'M12 21C13 16 13 12 12 9M12 9C9 5 5 5 3 9C7 7.500 9 8 12 9C11 5 14 2 18 3C15 4 13 6 12 9C16 7 20 8 21 13C18 10 15 9 12 9M6 21H18'
    ],
    immeuble: ['M5 21V3H15V21M15 9H20V21M3 21H22M8.500 7H11.500M8.500 11H11.500M8.500 15H11.500'],
    eiffel: ['M12 2V6M10 6H14L14.500 12L18 21M10 6L9.500 12L6 21M8.500 12H15.500M8 16H16'],
    pont: ['M2 17H22M6 5V20M18 5V20M2 13C4 12 6 9 6 6C8 14 16 14 18 6C18 9 20 12 22 13'],
    feu: ['M12 3C13 6 16 8 16 11A4 4 0 0 1 8 11C8 9 9 8 9.500 6C11 7 12 5 12 3ZM4 17L20 21M20 17L4 21'],
    nuage: ['M7 18A4 4 0 0 1 6.500 10A6 6 0 0 1 18 10.500A3.800 3.800 0 0 1 17.500 18Z'],
    pluie: [
      'M7 14A3.800 3.800 0 0 1 6.500 6.500A6 6 0 0 1 18 7A3.500 3.500 0 0 1 17.500 14ZM8 17.500V19.500M12 18.500V20.500M16 17.500V19.500'
    ],
    parapluie: ['M3 12A9 9 0 0 1 21 12ZM12 12V18.500A2.500 2.500 0 0 0 17 18.500'],
    arcenciel: ['M3 18A9 9 0 0 1 21 18M7 18A5 5 0 0 1 17 18M11 18A1 1 0 0 1 13 18'],
    escalier: ['M3 21V17H7.500V13H12V9H16.500V5H21V21Z'],
    infini: ['M12 12C9 7 3 7 3 12C3 17 9 17 12 12C15 7 21 7 21 12C21 17 15 17 12 12Z'],
    sablier: ['M6 3H18M6 21H18M7 3C7 9 10 10 12 12C14 10 17 9 17 3M7 21C7 15 10 14 12 12C14 14 17 15 17 21'],
    pouce: ['M7 11L11 3C13.500 3 14 5 13 9H20L18 20H7ZM3 11H7V20H3Z'],
    couronne: ['M3 7L7.500 12L12 4L16.500 12L21 7L19 19H5Z'],
    diamant: ['M7 4H17L22 10L12 21L2 10ZM2 10H22M9 10L12 21M15 10L12 21'],
    tresor: ['M3 11C3 7 5 5 8 5H16C19 5 21 7 21 11V20H3ZM3 11H21M10 11V14.500H14V11'],
    bouclier: ['M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6Z'],
    trefle: [
      'M12 12C8 13 5 10 7 7.500C9 5 12 8 12 12C12 8 15 5 17 7.500C19 10 16 13 12 12C16 11 20 14 18 17C16 19 12 16 12 12C12 16 8 19 6 17C4 14 8 11 12 12M12 13L13 21'
    ],
    fantome: ['M5 21V11A7 7 0 0 1 19 11V21L15.500 19L12 21L8.500 19ZM9.5 11V11.1M14.5 11V11.1'],
    montgolfiere: [
      'M12 2.500C7 2.500 4 6 4 9.500C4 13 8 15 9.500 17H14.500C16 15 20 13 20 9.500C20 6 17 2.500 12 2.500ZM10 17V21H14V17M12 2.500C9 6 9 12 11 17M12 2.500C15 6 15 12 13 17'
    ],
    bulle: [
      'M8 16A4 4 0 0 1 6.500 8.500A6 5.500 0 0 1 17.500 8.500A4 4 0 0 1 16 16ZM6 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0ZM4 21V21.1'
    ]
  });
  /* par famille : [nom, pictos, couleur de la famille] */
  VE.PICTOS = [
    [
      'Bouger',
      [
        ['sport', 'Raquette, padel, tennis'],
        ['balle', 'Balle, padel, tennis'],
        ['terrain', 'Terrain, match'],
        ['chaussure', 'Chaussure, course, courir, marche'],
        ['velo', 'Vélo, cyclisme'],
        ['nage', 'Nage, natation, piscine'],
        ['haltere', 'Haltère, muscu, force, renforcement'],
        ['etirement', 'Étirement, yoga, souplesse'],
        ['ballon', 'Ballon, football'],
        ['basket', 'Basket, ballon'],
        ['montagne', 'Montagne, randonnée, escalade'],
        ['neige', 'Neige, ski, hiver'],
        ['chrono', 'Chrono, temps, vitesse'],
        ['route', 'Route, marathon, distance'],
        ['cible', 'Cible, but, précision'],
        ['drapeau', 'Drapeau, arrivée, étape'],
        ['medaille', 'Médaille, tournoi, victoire'],
        ['trophee', 'Trophée, coupe, tournoi'],
        ['course', 'Course, courir, jogging'],
        ['marche', 'Marche, marcher, promenade'],
        ['danse', 'Danse, danser, ballet'],
        ['meditation', 'Méditation, yoga, calme, assise'],
        ['tapis', 'Tapis, yoga, gym, pilates'],
        ['corde', 'Corde à sauter, cardio'],
        ['escalade', 'Escalade, mousqueton, grimper'],
        ['boxe', 'Boxe, gant, combat'],
        ['golf', 'Golf, green'],
        ['rugby', 'Rugby, ballon ovale'],
        ['volley', 'Volley, ballon, beach'],
        ['ski', 'Ski, descente, montagne'],
        ['patin', 'Roller, patin, glisse'],
        ['skate', 'Skate, planche'],
        ['surf', 'Surf, planche, vagues'],
        ['vague', 'Vague, mer, océan'],
        ['kayak', 'Kayak, pagaie, aviron'],
        ['cheval', 'Équitation, cheval, fer'],
        ['peche', 'Pêche, hameçon'],
        ['biceps', 'Biceps, muscle, force'],
        ['sifflet', 'Sifflet, arbitre, entraînement'],
        ['podium', 'Podium, classement, victoire'],
        ['dossard', 'Dossard, inscription, course'],
        ['tente', 'Tente, camping, bivouac'],
        ['sacados', 'Sac à dos, randonnée, école'],
        ['gourde', 'Gourde, bouteille, hydratation'],
        ['boussole', 'Boussole, orientation, cap']
      ],
      'bleu'
    ],
    [
      'Manger et boire',
      [
        ['repas', 'Couverts, repas, manger'],
        ['pomme', 'Pomme, fruit, santé'],
        ['carotte', 'Carotte, légume'],
        ['casserole', 'Casserole, cuisine, recette'],
        ['tasse', 'Tasse, café, thé'],
        ['verre', 'Verre, boire'],
        ['eau', 'Goutte, eau, boire'],
        ['pain', 'Pain, baguette, boulangerie'],
        ['fromage', 'Fromage, produit laitier'],
        ['oeuf', 'Œuf, protéines'],
        ['poisson', 'Poisson, mer, aquarium'],
        ['viande', 'Viande, poulet, protéines'],
        ['pizza', 'Pizza, écart'],
        ['burger', 'Burger, fast-food'],
        ['bol', 'Bol, salade, légumes'],
        ['soupe', 'Soupe, bouillon, chaud'],
        ['brocoli', 'Brocoli, légume, vert'],
        ['avocat', 'Avocat, sain'],
        ['banane', 'Banane, fruit, collation'],
        ['cerise', 'Cerise, fruit'],
        ['fraise', 'Fraise, fruit, dessert'],
        ['citron', 'Citron, vitamine'],
        ['glace', 'Glace, cornet, dessert'],
        ['gateau', 'Gâteau, anniversaire, pâtisserie'],
        ['biscuit', 'Biscuit, goûter, sucre'],
        ['bonbon', 'Bonbon, sucre, sans sucre'],
        ['chocolat', 'Chocolat, tablette'],
        ['vin', 'Vin, verre à pied, alcool'],
        ['biere', 'Bière, chope, sans alcool'],
        ['bouteille', 'Bouteille, eau, lait'],
        ['toque', 'Toque, chef, cuisiner']
      ],
      'peche'
    ],
    [
      'Santé et bien-être',
      [
        ['coeur', 'Cœur, santé, amour'],
        ['lune', 'Lune, sommeil, nuit'],
        ['lit', 'Lit, sommeil, dormir'],
        ['balance', 'Balance, poids'],
        ['pilule', 'Pilule, médicament, vitamine'],
        ['pouls', 'Pouls, cardio, santé'],
        ['cerveau', 'Cerveau, mémoire, concentration'],
        ['souffle', 'Souffle, respirer, vent'],
        ['lotus', 'Lotus, détente, sérénité'],
        ['sourire', 'Sourire, humeur, bonheur'],
        ['sieste', 'Sieste, dormir, repos'],
        ['reveil', 'Réveil, se lever, matin'],
        ['dent', 'Dent, dentiste'],
        ['brosse', 'Brosse à dents, se laver les dents'],
        ['douche', 'Douche, eau froide, hygiène'],
        ['bain', 'Bain, baignoire, détente'],
        ['savon', 'Savon, se laver les mains'],
        ['creme', 'Crème, soin, peau'],
        ['peigne', 'Peigne, coiffure, cheveux'],
        ['thermometre', 'Thermomètre, température, fièvre'],
        ['pansement', 'Pansement, blessure, guérir'],
        ['trousse', 'Trousse, soins, médecin'],
        ['sanstabac', 'Sans tabac, arrêter de fumer'],
        ['lunettes', 'Lunettes, vue, lecture'],
        ['bougie', 'Bougie, soirée, calme']
      ],
      'lagon'
    ],
    [
      'Apprendre et travailler',
      [
        ['livre', 'Livre, lire, roman, lecture'],
        ['marque', 'Marque-page, pile à lire, livre'],
        ['cahier', 'Cahier, carnet, notes, devoirs'],
        ['journal', 'Journal, article, presse'],
        ['crayon', 'Crayon, écrire, dessin'],
        ['diplome', 'Diplôme, école, études, examen'],
        ['langue', 'Langue, parler, traduire'],
        ['calcul', 'Calcul, maths, compte'],
        ['globe', 'Globe, monde, histoire, pays'],
        ['document', 'Document, papier, dossier'],
        ['code', 'Code, programmer'],
        ['ordinateur', 'Ordinateur, travail, écran'],
        ['mallette', 'Mallette, travail, métier'],
        ['argent', 'Argent, économies, épargne'],
        ['bibliotheque', 'Bibliothèque, étagère, livres'],
        ['plume', 'Plume, écrire, poème, roman'],
        ['lettres', 'Lettres, orthographe, vocabulaire'],
        ['regle', 'Règle, mesurer, géométrie'],
        ['fiole', 'Chimie, expérience, science'],
        ['atome', 'Atome, physique, science'],
        ['microscope', 'Microscope, biologie, recherche'],
        ['telescope', 'Télescope, étoiles, astronomie'],
        ['plan', 'Carte, plan, géographie'],
        ['expose', 'Exposé, présentation, réunion'],
        ['courbe', 'Courbe, progrès, bourse'],
        ['liste', 'Liste, tâches, à faire'],
        ['epingle', 'Épingle, important, rappel'],
        ['trombone', 'Trombone, papiers, administratif'],
        ['enveloppe', 'Enveloppe, courrier, e-mails'],
        ['fusee', 'Fusée, lancement, ambition'],
        ['robot', 'Robot, technologie, intelligence artificielle'],
        ['tirelire', 'Tirelire, économies, épargne'],
        ['portefeuille', 'Portefeuille, budget, dépenses'],
        ['bancaire', 'Carte bancaire, achats, budget']
      ],
      'lilas'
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
        ['des', 'Dé, jeu de société'],
        ['palette', 'Palette, peinture, couleurs'],
        ['pelote', 'Pelote, tricot, crochet, laine'],
        ['bobine', 'Bobine, couture, fil'],
        ['video', 'Caméra, vidéo, montage'],
        ['tambour', 'Tambour, batterie, rythme'],
        ['vinyle', 'Vinyle, disque, album'],
        ['radio', 'Radio, podcast, émission'],
        ['enceinte', 'Enceinte, son, fête'],
        ['theatre', 'Théâtre, masque, spectacle'],
        ['echecs', 'Échecs, pion, stratégie'],
        ['cartes', 'Cartes à jouer, belote, poker'],
        ['bowling', 'Bowling, quilles, sortie'],
        ['cerfvolant', 'Cerf-volant, plein air, enfants'],
        ['briques', 'Briques, construction, jouet'],
        ['baguette', 'Baguette magique, tour, magie'],
        ['fete', 'Fête, confettis, soirée']
      ],
      'indigo'
    ],
    [
      'Maison et quotidien',
      [
        ['maison', 'Maison, ménage, déménager'],
        ['cle', 'Clé, voiture, maison'],
        ['marteau', 'Marteau, travaux, bricolage'],
        ['plante', 'Plante, jardin'],
        ['arbre', 'Arbre, forêt, nature'],
        ['panier', 'Panier, courses, achats'],
        ['cadeau', 'Cadeau, anniversaire, fête'],
        ['patte', 'Patte, chien, chat, animal'],
        ['message', 'Message, discuter, amis'],
        ['balai', 'Balai, ménage, nettoyer'],
        ['lavelinge', 'Lave-linge, lessive'],
        ['tshirt', 'T-shirt, vêtements, linge'],
        ['robe', 'Robe, tenue, mode'],
        ['sac', 'Sac, shopping, cabas'],
        ['repassage', 'Fer à repasser, repassage'],
        ['lampe', 'Lampe, lumière, chambre'],
        ['canape', 'Canapé, salon, repos'],
        ['porte', 'Porte, sortir, rentrer'],
        ['rouleau', 'Rouleau, peindre, rénover'],
        ['tournevis', 'Tournevis, monter, réparer'],
        ['arrosoir', 'Arrosoir, arroser, jardin'],
        ['pelle', 'Pelle, jardinage, potager'],
        ['fleur', 'Fleur, jardin, bouquet'],
        ['cactus', 'Cactus, plante, eau'],
        ['feuille', 'Feuille, écologie, nature'],
        ['chaton', 'Chat, animal, litière'],
        ['chien', 'Chien, promener, animal'],
        ['oiseau', 'Oiseau, nature, observer'],
        ['papillon', 'Papillon, printemps, insecte'],
        ['biberon', 'Biberon, bébé, naissance'],
        ['poussette', 'Poussette, bébé, promenade'],
        ['bague', 'Bague, mariage, couple'],
        ['montre', 'Montre, ponctuel, temps']
      ],
      'vert'
    ],
    [
      'Sortir et voyager',
      [
        ['valise', 'Valise, voyage, vacances'],
        ['avion', 'Avion, voyage'],
        ['voiture', 'Voiture, conduire, permis'],
        ['train', 'Train, voyage'],
        ['lieu', 'Lieu, endroit, ville'],
        ['soleil', 'Soleil, été, matin'],
        ['bus', 'Bus, transports, car'],
        ['moto', 'Moto, scooter, permis'],
        ['trottinette', 'Trottinette, ville'],
        ['voilier', 'Voilier, bateau, voile'],
        ['paquebot', 'Bateau, croisière, ferry'],
        ['ancre', 'Ancre, port, marin'],
        ['essence', 'Station, essence, trajet'],
        ['passeport', 'Passeport, papiers, étranger'],
        ['billet', 'Billet, concert, entrée'],
        ['palmier', 'Palmier, plage, vacances'],
        ['immeuble', 'Immeuble, ville, bureau'],
        ['eiffel', 'Tour Eiffel, Paris, monument'],
        ['pont', 'Pont, route, voyage'],
        ['feu', 'Feu de camp, soirée, nature'],
        ['nuage', 'Nuage, météo, rêver'],
        ['pluie', 'Pluie, météo, arroser'],
        ['parapluie', 'Parapluie, pluie, protection'],
        ['arcenciel', 'Arc-en-ciel, espoir, couleurs']
      ],
      'lagon'
    ],
    [
      'Se motiver',
      [
        ['etoile', 'Étoile, favori, rêve'],
        ['flamme', 'Flamme, calories, motivation'],
        ['eclair', 'Éclair, énergie, vite'],
        ['ampoule', 'Idée, ampoule'],
        ['agenda', 'Agenda, date, calendrier'],
        ['horloge', 'Horloge, heure, temps'],
        ['dossier', 'Dossier, projet'],
        ['escalier', 'Escalier, étape, progresser'],
        ['infini', 'Infini, sans fin, régularité'],
        ['sablier', 'Sablier, patience, délai'],
        ['pouce', 'Pouce, bravo, bien'],
        ['couronne', 'Couronne, roi, meilleur'],
        ['diamant', 'Diamant, précieux, rare'],
        ['tresor', 'Trésor, coffre, récompense'],
        ['bouclier', 'Bouclier, protéger, résister'],
        ['trefle', 'Trèfle, chance'],
        ['fantome', 'Fantôme, peur, à vaincre'],
        ['montgolfiere', 'Montgolfière, rêve, s’envoler'],
        ['bulle', 'Pensée, réfléchir, journal intime']
      ],
      'peche'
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
