// Guides des boss (page Donjons > Guides). Textes rédigés par la guilde, dans nos mots : les mécaniques sont des faits
// de jeu, vérifiés en croisant plusieurs sources ; le lien « Guide détaillé » renvoie vers Dofus pour les Noobs.
// statut « relu » : validé par un membre qui a fait le boss ; « brouillon » : première version à faire relire ; « a-rediger » : fiche du jeu seule.
// « {os} » juste après le nom d'un monstre affiche une tête de mort : il peut tuer un personnage d'un coup.
import { STATS_BOSS } from "./bossStats";

export type GuideBoss = {
  slug: string; // image public/icones/boss/<slug>.webp et caractéristiques dans bossStats.ts
  /** Nom affiché, quand ce n'est pas celui du monstre de la fiche du jeu (ex. un combat contre plusieurs boss). */
  nom?: string;
  donjon: string;
  niveau: number;
  /** Zone de jeu de l'entrée (données du jeu : subareas puis areas), sert au regroupement et à la recherche. */
  zone: string;
  position: string;
  dpln: string;
  statut: "relu" | "brouillon" | "a-rediger";
  // Mémo, toujours visible en haut de la fiche ; dès qu'il existe, les autres sections passent dans « Détails » (replié).
  // Des faits de combat (une action et ce qu'elle provoque), pas de conseils qu'on peut déduire des mécaniques ou des
  // résistances affichées : la réflexion vient du joueur.
  // Dans tous les textes : « {fiche:slug|Nom} » fait un lien vers une autre fiche de boss.
  // Dans le mémo, une ligne qui commence par « - » est une sous-ligne de la précédente (énumération, en retrait).
  /** Ce qui tue : monstres qui tuent d'un coup, morts programmées. Abréviations de joueurs (OS, CAC, PO, LdV) ; pas de « {os} » ici, la tête de mort du titre suffit. */
  tue?: string[];
  /** Rendre vulnérable (la strat de délock) : boss invulnérable, même seulement à distance (« Vulnérable au CAC uniquement »),
   *  ou dont les résistances à 100 % et plus empêchent de le blesser (Kralamour géant, Kimbo, Comte Razof). Rien d'autre ici. */
  vulnerable?: string[];
  /** À savoir : faits courts qui changent le combat, sans négation ni consigne (« Fin de tour en LdV d'une Poulpée : −6 PO »). */
  aSavoir?: string[];
  /** Invulnérable au début du combat, même partiellement (à distance seulement…) : bouclier vert à gauche des PV.
   *  Pas pour les résistances à 100 % et plus, déjà visibles dans les stats. */
  invulnerable?: boolean;
  /** Conseil en quelques mots, affiché seulement sur une fiche relue (il doit venir d'un joueur qui a fait le combat). */
  conseil?: string[];
  /** Comment entrer : clef, chemin, conditions (nombre de joueurs…). */
  acces?: string[];
  mecaniques?: string[];
  /** Rendre le boss vulnérable (« délock ») : ce qu'il faut faire pour pouvoir le frapper. */
  delock?: string[];
  strategie?: string[];
  /** Informations à vérifier en jeu (une seule source, contradiction…) : affichées en avertissement. */
  avertissements?: string[];
  /** Astuces pour les challenges du donjon (Duo, Statue, Focus…). */
  succes?: string[];
  /** Encart affiché sous les mécaniques : tableau à deux colonnes, étapes, schéma (public/guides) et remarques. */
  /** Outil interactif affiché dans la fiche, repliable (ex. le viseur du Comte Harebourg). */
  outil?: "viseur-harebourg";
  encart?: { titre: string; colonnes?: [string, string]; lignes?: [string, string][]; etapes?: string[]; image?: { src: string; alt: string; legende?: string }; notes?: string[] };
};

const DPLN = "https://www.dofuspourlesnoobs.com/";

/** Nom affiché d'une fiche : son nom propre, sinon celui du monstre dont elle montre les caractéristiques. */
export const nomDuGuide = (g: GuideBoss) => g.nom ?? STATS_BOSS[g.slug]?.nom ?? g.slug;

export const GUIDES_BOSS: GuideBoss[] = [
  {
    slug: "tal-kasha", donjon: "Chambre de Tal Kasha", niveau: 200, zone: "Saharach", position: "[12,-77]", dpln: `${DPLN}chambre-de-tal-kasha.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Tuer un monstre laisse un glyphe à l'endroit de sa mort. Placer Tal Kasha sur ces glyphes (retrait de PM, poussées, attirances).",
      "Il faut 3 glyphes de monstres différents : un monstre déjà utilisé réapparaît avec une tache blanche.",
      "Tuer le monstre et y placer le boss pendant le même tour de perso : impossible.",
      "Une fois vulnérable, elle le reste jusqu'à la fin du combat.",
    ],
    aSavoir: [
      "Elle frappe à travers ses alliés : chaque monstre de son camp sert de relais. Son attirance en ligne n'a pas besoin de LdV.",
      "Retrait de PM sur Tal Kasha : vous échangez votre place avec elle (1re tentative de chaque tour).",
      "Frapper un monstre : son allié le plus proche divise par 2 vos dmg à distance et perd 2 PM jusqu'à votre prochain tour. Des dmg de poussée sur ce monstre retirent la protection.",
      "Vulnérable, elle gagne un saut de 1 à 4 cases (début de tour, si elle ne peut frapper personne, tous les 2 tours). Pesanteur l'en empêche.",
    ],
    acces: [
      "Il faut être 4 : l'ouverture de la pyramide demande deux binômes en même temps.",
      "Entrez dans la Pyramide Maudite en [9,-72] (Zaap du Port de Sarakech en [14,-55]), puis séparez l'équipe en deux groupes de deux.",
      "Un binôme va en [8,-78], l'autre en [4,-72] : dans chaque salle, un personnage se place sur la dalle et l'autre actionne le levier. Les portes en [9,-77] et [13,-74] s'ouvrent.",
      "La porte suivante, en [11,-74], s'ouvre en battant Tabasma en [14,-75] (son groupe compte autant de monstres que vous êtes de joueurs). Elle reste ouverte jusqu'à son retour.",
      "L'entrée du donjon est au cœur de la pyramide. Clef par le trousseau, ou à fabriquer (Fragments de Chakanoubis, Dents de Bandleth, Grenats de Momistik, Paupières Dorées de Rykaon, en plus des ingrédients habituels).",
    ],
    mecaniques: [
      "Si plusieurs personnages sont à portée par un relais, c'est le plus proche du relais qui est visé.",
      "Les monstres tués reviennent à la vie : Tal Kasha les ressuscite.",
    ],
    succes: [
      "Focus : déplacez-les sans les frapper (libération, poussées sans dommages) et retirez-leur des PM pour les tenir à distance. Une fois Tal Kasha vulnérable, on ne peut plus toucher aux autres.",
      "Statue : beaucoup de déplacement et d'entrave chez les alliés, pour bouger les ennemis plutôt que soi.",
      "Duo (40 tours) : il faut des dommages, et du retrait de PM à distance pour la placer vite sur les glyphes.",
    ],
  },
  {
    slug: "missiz-frizz", donjon: "Forgefroide de Missiz Frizz", niveau: 200, zone: "Frigost", position: "[-70,-81]", dpln: `${DPLN}forgefroide-de-missiz-frizz.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Pousser une entité (monstre ou perso) tout près de la cible : la cible et les monstres autour de l'entité poussée sont vulnérables 1 tour.",
      "Pousser un de vos persos marche aussi : c'est lui qui se soigne, pas un monstre.",
      "Les Congères font le travail quand un monstre y entre.",
    ],
    aSavoir: [
      "Missiz Frizz et ses monstres sont lourds.",
      "Au début de chacun de vos tours, une Congère apparaît sous votre perso. C'est un piège : elle disparaît une fois déclenchée.",
      "Congère : soigne de 15 % celui qui la déclenche, repousse d'1 case les entités autour et inflige 800 dmg de poussée.",
      "Inutile de déclencher la Congère à chaque tour : se téléporter hors de la Congère permet de l'ignorer.",
      "Frapper Missiz Frizz : elle attire vos persos proches et les rend Surgelés.",
      "Pas d'invisibilité possible. Dmg de poussée sur vos persos : érosion et dmg Neutre.",
    ],
    acces: ["Clef par le trousseau, ou à fabriquer (avec le Sang de Ventrublion des salles du donjon)."],
    succes: [
      "Succès du donjon : Nomade, Collant, Duo (40 tours), Compagnon (à 4 au moins, avec Rapiat, Rapine, Ougicle ou Hulkrap), Spécial « Attention, sol glissant » (aucun allié ne doit subir de dommages de poussée).",
      "Pensez à capturer la salle 4 : elle sert pour les Métal Éternel de La machine à démonter le temps.",
    ],
    avertissements: ["Fiche revue d'après la description du combat dans le jeu (mise à jour 3.7). Le soin de 15 % vient des données du jeu : à vérifier en combat."],
  },
  {
    slug: "nileza", donjon: "Laboratoire de Nileza", niveau: 200, zone: "Frigost", position: "[-61,-74]", dpln: `${DPLN}laboratoire-de-nileza.html`, statut: "relu",
    tue: [
      "Fin de tour au CAC d'un allié (hors invocation) : OS de cet allié.",
    ],
    aSavoir: [
      "Frappé à distance : il échange sa place avec l'attaquant et laisse un glyphe (dmg selon la vie érodée, −tacle, −fuite). Au CAC, rien de tout ça.",
      "À son arrivée : érosion et dmg Air à 2 cases autour de lui, ses monstres compris, selon les dmg qu'il vient de subir.",
      "Persos trop loin de lui : Pacifistes 2 tours. Distance tolérée : 12 cases au tour 2, puis 10, 8 et 6.",
      "Tous les 2 tours : −fuite (T2), −tacle (T4), Pesanteur (T6), Insoignable dès le T8.",
      "Selon sa vie : Acide (75 % et plus) +dmg, mais vos sorts baissent vos res ; Amer (40 à 74 %) +soins, mais soigner vous blesse ; Aigre (moins de 40 %) +crit, mais chaque crit vous retire des PM.",
    ],
    acces: ["Dans les Jardins d'Hiver (château de Harebourg). Clef par le trousseau, ou à fabriquer avec les ressources des Alchillusions du donjon."],
    mecaniques: [
      "Il frappe jusqu'à 12 cases et repousse de 3. Plus il perd de vie, plus il frappe fort.",
    ],
    succes: [
      "Succès du donjon : Prudent, Dernier, Duo (40 tours), Compagnon (à 4 au moins, avec Mirh, Rekto Topi, Traçon ou Logram), Spécial « Alchi-pludent » (aucun allié ne doit devenir Pacifiste).",
    ],
    avertissements: ["Fiche revue d'après la description du combat dans le jeu (mise à jour 3.7). Les distances du Pacifiste (12, 10, 8 puis 6 cases) viennent des données du jeu : à vérifier en combat."],
  },
  {
    slug: "sylargh", donjon: "Transporteur de Sylargh", niveau: 200, zone: "Frigost", position: "[-53,-84]", dpln: `${DPLN}transporteur-de-sylargh.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Tuer un monstre ressuscité pendant que le Sylargh est entre 5 et 10 cases de lui : vulnérable 1 tour.",
    ],
    aSavoir: [
      "Monstre tué : il revient en invocation au début du tour du monstre suivant, entre 6 et 10 cases de lui, avec 10 % de sa vie. Il gagne des dmg, devient Indéplaçable et passe son prochain tour.",
      "Ressuscité tué : il explose (dmg Feu à 5 cases, +dmg pour tous) et tue les autres ressuscités de la zone. Vos persos à 90 % de vie ou plus : Pacifistes 1 tour.",
    ],
    mecaniques: [
      "Le Sylargh est lourd.",
    ],
    succes: [
      "Succès du donjon : Misanthrope, Barbare, Duo (40 tours), Compagnon (à 4 au moins, avec Haku, Manitou Zoth, Karotz, Grouillot ou Phong Huss), Spécial « Brikolère » (ne jamais achever un ressuscité à 5 cases ou moins d'un allié ou d'un autre monstre).",
      "Brikolère : le délock reste possible, mais le Sylargh doit être entre 6 et 10 cases du ressuscité, et personne d'autre à 5 cases ou moins.",
    ],
    avertissements: ["Fiche revue d'après la description du combat dans le jeu (mise à jour 3.7) : l'ancienne règle de distance pour le Pacifiste n'existe plus. La durée d'un tour (vulnérabilité, Pacifiste) vient des données du jeu."],
  },
  {
    slug: "klime", donjon: "Salons privés de Klime", niveau: 200, zone: "Frigost", position: "[-63,-86]", dpln: `${DPLN}salons-priveacutes-de-klime.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Dmg de poussée entre Klime et un allié (joueur, compagnon ou invocation) : vulnérable 1 tour.",
      "Pas possible avant le tour 3.",
    ],
    aSavoir: [
      "Plus il perd de vie, plus il frappe fort.", "Les monstres posent un glyphe en début de tour : commencer son tour dedans donne un boost et protège de Pacifiste.",
      "Vulnérable, il gagne Cuir à feu doux : il se téléporte, lui et ses alliés, à leur position de début de tour. Un perso sur une case d'arrivée échange sa place et perd 6 PM.",
    ],
    acces: ["Dans la Tannerie Écarlate (château de Harebourg). Clef par le trousseau, ou à fabriquer avec les cuirs des monstres du donjon et un Œil de Harrogant."],
  },
  {
    slug: "comte-harebourg", donjon: "Donjon du Comte Harebourg", niveau: 200, zone: "Frigost", position: "[-61,-79]", dpln: `${DPLN}donjon-du-comte-harebourg.html`, statut: "relu", outil: "viseur-harebourg", invulnerable: true,
    tue: [
      "Téléportation qui finit dans le décor : OS de toute l'équipe.",
      "Début de son tour : glyphe en croix de 3 cases autour de lui. Commencer son tour dedans : OS.",
    ],
    vulnerable: [
      "Tour pair : frapper le Comte avec un allié sur sa case d'arrivée, en symétrie par rapport à vous. Il échange sa place avec l'allié et devient vulnérable ; le Comte et l'allié gagnent +100 dmg pendant 1 tour.",
      "Repère : celui qui frappe est pile au milieu, entre le Comte et l'allié (nombre pair de cases, en ligne ou en diagonale).",
      "Vulnérable jusqu'au début du prochain tour de celui qui l'a délock. Délock possible un tour sur deux.",
      "Une invocation sur la case d'arrivée délock aussi, mais elle explose : OS de vos persos à 3 cases ou moins d'elle.",
    ],
    aSavoir: [
      "Tours impairs : frapper le Comte téléporte l'attaquant en symétrie par rapport à lui. Case occupée : dmg Feu à l'attaquant et à l'occupant.",
      "Tours pairs : frapper le Comte le téléporte, lui, en symétrie par rapport à l'attaquant.",
      "Confusion horaire : au début de votre tour, vos sorts et armes sont déviés par une rotation qui dépend de vos PV (voir Détails). Les invocations ne sont pas déviées.",
    ],
    conseil: [
      "Le 1er allié à jouer après le Comte se place en symétrie, le 2e frappe : le 1er peut encore frapper au tour suivant.",
    ],
    acces: ["Au sommet de la Tour de la Clepsydre, au centre de Frigost III. C'est le dernier donjon avant le Dofus des Glaces."],
    encart: {
      titre: "Viser malgré la confusion",
      colonnes: ["Vos PV au début du tour", "Déviation de vos sorts"],
      lignes: [
        ["90 % et plus", "¼ de tour horaire"],
        ["75 à 89 %", "¼ de tour anti-horaire"],
        ["45 à 74 %", "½ tour"],
        ["30 à 44 %", "¾ de tour horaire, soit ¼ de tour anti-horaire"],
        ["Moins de 30 %", "¾ de tour anti-horaire, soit ¼ de tour horaire"],
      ],
      etapes: [
        "Placez-vous en ligne ou en diagonale avec votre cible : la case à viser est alors facile à repérer.",
        "Imaginez un cercle autour de vous, de rayon la distance jusqu'à la cible.",
        "Sur ce cercle, visez la case qui retombe sur la cible après la rotation, donc en tournant dans l'autre sens. Avec un ¼ de tour horaire et un monstre à 3 cases en haut à droite, visez 3 cases en haut à gauche.",
        "La ligne de vue compte aussi sur la case où le sort arrive : sans elle, le sort fait un échec critique.",
      ],
      image: { src: "/guides/harebourg-confusion.svg", alt: "Schéma : le personnage vise la case à 3 cases en haut à gauche ; après un quart de tour horaire, le sort arrive sur le monstre à 3 cases en haut à droite.", legende: "Exemple avec un ¼ de tour horaire : même distance, un quart de tour avant la cible." },
      notes: [
        "La déviation est fixée au début de votre tour : un soin qui vous fait changer de tranche ne la change pas.",
        "Chaque coup au corps à corps sur un monstre ajoute un ¼ de tour horaire à votre déviation.",
        "Les invocations ne sont pas déviées. Un sort qui passe par un portail Éliotrope garde sa déviation.",
      ],
    },
    succes: [
      "Succès du donjon : Versatile, Statue et Duo (40 tours).",
    ],
  },
  {
    slug: "kimbo", donjon: "Canopée du Kimbo", niveau: 160, zone: "Île d'Otomaï", position: "[-54,16]", dpln: `${DPLN}canopeacutee-du-kimbo.html`, statut: "relu",
    tue: [
      "Commencer son tour sur le glyphe du Disciple : OS.",
    ],
    vulnerable: [
      "Frapper le Kimbo dans la paire d'éléments choisie au moins 1 fois par tour :",
      "- Feu ou Air : glyphe pair.",
      "- Terre ou Eau : glyphe impair.",
      "Placer le Kimbo sur une case du glyphe : au début de son tour, 0 % de res dans ces 2 éléments et 1200 % dans les 2 autres, pendant 1 tour.",
    ],
    aSavoir: [
      "Un Disciple a 0 PM, puis 1 PM après avoir posé son glyphe. À chaque tour, il se déplace de 1 case puis repose le glyphe en damier à partir de sa nouvelle case : les cases glyphées s'inversent.",
      "Une case glyphée à la fin de votre tour ne l'est plus au début du suivant. Disciple bloqué : le glyphe reste sur les mêmes cases.",
      "Le Kimbo pousse de 2 cases, le Bitouf Aérien de 3.",
    ],
    conseil: [
      "Pousser le Disciple de 1 case : après son déplacement, il retrouve la parité de son tour précédent et le glyphe reste sur les mêmes cases.",
    ],
  },
  {
    slug: "merkator", donjon: "Aquadôme de Merkator", niveau: 200, zone: "Baie de Sufokia", position: "[21,18]", dpln: `${DPLN}aquadocircme-de-merkator.html`, statut: "brouillon",
    aSavoir: [
      "Merkator et ses monstres sont Indéplaçables.",
      "Frappé à distance : il subit moins de dmg, et chaque coup augmente ses dmg, sans limite.",
      "Frapper au CAC un de ses monstres (ou lui) : vos persos en croix autour de la cible sont repoussés de 3 cases, ses monstres en diagonale aussi.",
      "Tentative de retrait de PM sur l'un d'eux : il vole de la vie (Feu) à l'attaquant.",
      "Au CAC, il retire la moitié de la vie de sa cible pendant 1 tour et la rend Pesanteur.",
    ],
    acces: [
      "Dans la Base Abyssale : le succès d'exploration « Salles des Abîmes » permet d'être téléporté directement vers le donjon.",
      "Sinon, il faut traverser les trois étages (ascenseurs, leviers) en consommant des Piles Steamer (une quinzaine). Les Salles des Courants demandent de se coordonner à plusieurs.",
      "Remettez ensuite la clef (ou le trousseau) à Théo Dolith pour entrer.",
    ],
    mecaniques: [
      "À partir du tour 7, puis tous les 5 tours, il ressuscite le dernier monstre tué avec la moitié de sa vie.",
    ],
    succes: ["Succès du donjon : Mystique, Dernier, Duo (40 tours), Compagnon (à 4 au moins, avec Grüt, Gobeuf, Turyé ou Piggy Paupe), Spécial « Voyez, il y a du monde » (chaque allié commence ou finit son tour en ligne d'un ennemi)."],
    avertissements: ["Fiche revue d'après la description du combat dans le jeu (mise à jour 3.7). La poussée de 3 cases et la résurrection (tour 7, puis tous les 5 tours) viennent des données du jeu : à vérifier en combat."],
  },
  {
    slug: "vortex", donjon: "Œil de Vortex", niveau: 200, zone: "Xélorium", position: "Lendemains incertains", dpln: `${DPLN}oeil-de-vortex.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Chaque monstre doit être tué 2 fois, la 2e à la même heure que la 1re, pour le corrompre. Une étoile jaune apparaît au-dessus d'un monstre déjà tué quand c'est la bonne heure.",
      "Monstre corrompu : il reste en jeu, invulnérable et passif.",
      "Cinq vagues corrompues : tous les monstres disparaissent, et le Vortex est délock 1 tour plus tard.",
      "À 3, 4 ou 6 joueurs, le cycle de l'Auroraire est régulier.",
    ],
    aSavoir: [
      "Une seule salle : 5 vagues, une tous les 5 tours. Boosts et invocations restent d'une vague à l'autre.",
      "L'Auroraire est une horloge : sa position indique l'heure, et elle avance d'1 heure au début du tour de chaque perso.",
      "Tour du Vortex : l'Auroraire frappe tous vos persos (environ 500 Terre) et pose 50 % d'érosion.",
      "Heuristique : en ligne à 8 PO sans LdV, pose Pacifiste (désenvoûtable). En temps et en heure : frappe les persos alignés avec l'Auroraire.",
    ],
    mecaniques: [
      "Morfaille frappe autour de lui au lancement et au début du tour suivant.",
      "Heurage : tous les 3 tours, il se téléporte au contact de l'Auroraire en début de tour.",
    ],
    succes: ["« Heure de la mort » : tous les ennemis doivent être achevés à la même heure."],
  },
  {
    slug: "solar", donjon: "Tour de Solar", niveau: 200, zone: "Landes de Sidimote", position: "[-31,15]", dpln: `${DPLN}tour-de-solar.html`, statut: "brouillon",
    tue: [
      "Mort du Solar : OS de toute l'équipe, sauf s'il était sous Nécronyx.",
    ],
    aSavoir: [
      "Début de son tour : ses alliés morts à 5 cases ou moins reviennent à 100 % de vie, neutralisés s'ils étaient sous Nécronyx.",
    ],
  },
  {
    slug: "capitaine-meno", donjon: "Vaisseau du Capitaine Meno", niveau: 200, zone: "Profondeurs de Sufokia", position: "[24,27]", dpln: `${DPLN}vaisseau-du-capitaine-meno.html`, statut: "relu",
    aSavoir: [
      "Il subit 2 fois moins de dmg.",
      "Ses monstres sont invulnérables, et il en invoque de nouveaux à chaque tour sur des cases fixes tant qu'il est en vie : le combat peut durer sans fin, seule sa mort l'arrête. Chacun perd 1 PM par tour et meurt au bout de 4 tours.",
      "Chaque dmg subi par un de vos persos soigne le Capitaine d'autant.",
      "Glyphes sur vos persos : au début de son tour, chacun fait des dmg Feu autour de lui et dévoile les invisibles. Celui qui le porte reçoit un bouclier.",
      "Dès la fin de son 2e tour : +20 % de dmg finaux pour vos persos à chaque tour, jusqu'à 400 %.",
    ],
    acces: ["Clef par le trousseau, ou à fabriquer (Baves de Mol Usk, Pinces de Crabe Yoloniste, Écailles de Gambaf, et des ressources de la mer). Le vaisseau est hors de l'eau : montures autorisées."],
    succes: [
      "Succès du donjon : Prudent, Blitzkrieg, Duo (40 tours), Compagnon (à 4 au moins, avec un Riktus : fine-lame, archer, baroudeur ou ensorceleuse), Spécial « Parfum de mutinerie » (chaque allié finit son tour en ligne d'un autre allié).",
      "Blitzkrieg : ne frappez jamais ses monstres, et le Capitaine doit mourir dans le tour où on le frappe pour la première fois.",
    ],
  },
  {
    slug: "ilyzaelle", donjon: "Belvédère d'Ilyzaelle", niveau: 200, zone: "Frigost", position: "[-72,-77]", dpln: `${DPLN}belvedere-d-ilyzaelle.html`, statut: "brouillon",
    aSavoir: [
      "Sous emprise : invulnérable, mais dans votre camp. Elle pose un glyphe, toujours au même endroit : +400 % de dmg finaux à ceux qui sont dedans, gros dmg aux monstres qui y marchent.",
      "1er tour sous emprise : elle ne bouge pas.",
      "Glyphe disparu : elle redevient vulnérable.",
      "À 50 % de ses PV, elle repasse dans votre camp pour 2 tours (à confirmer).",
      "Monstres près du portail : 2 tous les 3 tours à 4 persos ou moins, 1 de plus par perso supplémentaire.",
      "Hantâme : gros dmg Feu et 40 % d'érosion.",
    ],
    acces: ["Dans la Caserne du Jour Sans Fin."],
    mecaniques: [
      "Ilyzaelle est possédée par les Brûlâmes. Les monstres de la zone partagent l'état Brûlure.",
    ],
    avertissements: [
      "Ce qui la fait passer sous emprise la première fois reste à préciser.",
    ],
  },
  {
    slug: "dantinea", donjon: "Palais de Dantinéa", niveau: 200, zone: "Profondeurs de Sufokia", position: "Sufokia (profondeurs)", dpln: `${DPLN}donjons.html`, statut: "relu",
    tue: [
      "Tryde : invisible dès le début, OS au CAC. Le frapper le rend visible jusqu'à son tour.",
      "Dantinéa : tous les 5 tours, OS les persos encore liés à un Grokillage, puis réinvoque des Grokillages aux mêmes endroits.",
    ],
    aSavoir: [
      "Un Grokillage par perso, sur des cases fixes, lié au perso du même numéro. Tant qu'il vit : −50 % sur tous vos dmg et −1 PM par tour, cumulé sans limite.",
      "Fin de tour en LdV d'une Poulpée : −6 PO.",
      "Tourthon : attire de 4 cases en ligne, rend pacifiste au CAC.",
      "Début de tour aligné avec un Grokillage : dmg Eau (à confirmer).",
    ],
    mecaniques: [
      "Tous les 2 tours, Dantinéa peut échanger sa place avec un Grokillage, jusqu'à 6 cases (à confirmer).",
    ],
    succes: [
      "Succès du donjon : Statue, Dernier, Duo (40 tours), Compagnon (à 4 au moins, avec Krosmoglob, Korbax, Masse ou le Chevalier d'Astrub), Spécial « Chasse aux coquillages » (chaque Grokillage ne doit être blessé que par le personnage auquel il est lié).",
      "Statue : vous finissez chaque tour sur votre case de départ ; choisissez-la à portée de votre Grokillage et hors de ses lignes.",
    ],
  },
  {
    slug: "protozorreur", donjon: "Ventre de la Baleine", niveau: 200, zone: "Frigost", position: "Roc des Salbatroces (Frigost)", dpln: `${DPLN}donjons.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Le Protozorreur et tous les Krobes sont invulnérables. Chacun a sa condition : la remplir 3 tours de suite pour qu'un monstre meure ; un tour raté remet le compteur à zéro.",
      "Tabacille : aucun soin (vol de vie permis ; Dokoko, Dofus des Veilleurs et Dofus Argenté font échouer).",
      "Verminocule : un perso (pas une invocation) à son CAC au début de son tour.",
      "Bacterrib : aucun perso à 5 PO ou moins au début de son tour.",
      "Virustine : ne pas la déplacer ni lui retirer de PM.",
      "Pataugerme : le frapper dans les 4 éléments (Terre, Feu, Eau, Air) à chaque tour.",
      "Protozorreur : quand il blesse un perso, un glyphe apparaît sous ce perso. L'attirer dessus, aligné avec lui et derrière le glyphe : il s'arrête sur la case glyphée et reçoit l'état Infection (3 tours).",
      "Il doit garder Infection 6 tours de suite (à confirmer).",
      "Une seule attirance par tour de jeu complet, par le 1er perso qui attaque le Protozorreur ce tour-là.",
      "Condition remplie : il disparaît au tour du perso qui a activé le glyphe.",
    ],
    aSavoir: [
      "Les dmg infligés aux monstres invulnérables sont transférés à la Malamibe, qui reste en jeu jusqu'au bout.",
      "Verminocule : frappe très fort au CAC.",
    ],
    succes: ["Succès du donjon : Statue, Barbare, Score 150 et 200, Duo (40 tours)."],
  },
  {
    slug: "ben-le-ripate", donjon: "Épave du Grolandais violent", niveau: 150, zone: "Frigost", position: "Frigost", dpln: `${DPLN}epave-du-grolandais-violent.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Il invoque un Hamrack qui explose au CAC de Ben, lui retire son invulnérabilité et fait des dmg en zone (2 cases) à vos persos.",
      "Le Hamrack ne peut être déplacé d'aucune manière (ni poussé, ni attiré, ni échangé).",
      "Retrait de PM sur le Hamrack (même une tentative) : il s'applique, mais le Hamrack gagne des PM pour son prochain tour uniquement.",
    ],
  },
  {
    slug: "kolosso", donjon: "Cavernes du Kolosso", niveau: 190, zone: "Frigost", position: "[-61,-69]", dpln: `${DPLN}cavernes-du-kolosso.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Une invocation inflige des dmg au Kolosso : vulnérable jusqu'au prochain tour de cette invocation.",
      "Au CAC, ça marche à coup sûr.",
    ],
    aSavoir: [
      "Deux boss : le Kolosso et le Professeur Xa (8 600 PV à 4).",
      "Le Kolosso est lourd. Au CAC, il frappe en cône sur toute la carte : tous ceux qui sont derrière sa cible sont touchés.",
      "Tous les 3 tours, Xa ressuscite le dernier monstre mort avec 25 % de sa vie. Tuer Xa emporte ses invocations.",
      "Mort de Xa : tous les monstres sont renforcés. Le Kolosso gagne +1 PM, +200 puissance et un vol de vie à distance (8 cases) qui retire de la fuite.",
      "Croleur : frappé, il devient invisible et esquive les coups au CAC en reculant d'1 case. Une fois Xa mort, il frappe autour de 1 600 en critique.",
    ],
    conseil: [
      "Croleur d'abord, puis Xa.",
    ],
    acces: [
      "Dans les Crocs de Verre. Le Transporteur Frigostien des Crocs de Verre, en [-66,-65], est le plus proche.",
      "Clef par le trousseau, ou à fabriquer.",
      "Quatre salles à l'entrée : chacune donne la relique du monstre le plus présent dans le combat (Blérauve, Blérice, Blérom, Fleuro).",
      "Avec les quatre reliques, parlez au PNJ de l'entrée pour aller voir le boss.",
    ],
    mecaniques: [
      "Il soigne ses monstres, vous attire de 2 cases et vous rend insoignable pendant un tour.",
      "Tous les 2 tours, Xa lance un effet sur lui et sur tous ses monstres : chaque coup qu'ils reçoivent leur donne +100 dommages pendant un tour, mais soigne vos personnages autour d'eux.",
    ],
    succes: [
      "Succès du donjon : Premier (le Professeur Xa achevé en premier), Duo (20 tours), Spécial « Alliés passés au futur » (aucun allié ne doit recevoir de soin).",
      "Premier : Xa doit mourir en premier. Descendez ses PV, puis achevez-le et tuez le Croleur dans la foulée, juste avant son tour : renforcé, il ne doit pas jouer.",
      "Spécial : pendant l'effet de Xa, chaque coup sur un monstre soigne vos personnages autour de lui. Frappez quand aucun allié n'est près de la cible, ou attendez la fin de l'effet.",
    ],
    avertissements: [
      "Renfort des monstres à la mort de Xa : à chiffrer en jeu (400 dommages d'après d'anciens guides).",
      "Spécial : le soin de l'effet de Xa fait-il échouer le succès, et jusqu'à quelle distance soigne-t-il (5 cases d'après les données) ? À vérifier.",
    ],
  },
  {
    slug: "royalmouth", donjon: "Serre du Royalmouth", niveau: 120, zone: "Frigost", position: "[-84,-49]", dpln: `${DPLN}serre-du-royalmouth.html`, statut: "relu", invulnerable: true,
    tue: [
      "Dmg de poussée avec le Royalmouth : OS dans les deux sens (celui qui le pousse contre un obstacle ou un perso, et celui qui est poussé contre lui).",
      "Boufmouth Légendaire : repousse de 4 cases en ligne.",
    ],
    vulnerable: [
      "Le pousser sans le cogner contre un obstacle ni contre quelqu'un : la poussée lui retire son invulnérabilité.",
    ],
    aSavoir: [
      "Tous les 3 tours, il invoque un Boufmouth de la zone au hasard, près de lui.",
      "Il attire en croix jusqu'à 3 cases (−1 PM) et vole de la vie au CAC.",
    ],
    conseil: [
      "Tuer le Légendaire en premier.",
    ],
    acces: [
      "Dans les Champs de glace, près de la Bourgade : un des deux premiers donjons de Frigost, avec le Mansot Royal.",
      "Clef par le trousseau, ou à fabriquer avec des ressources des Boufmouths.",
    ],
    succes: [
      "Succès du donjon : Premier, Mains propres, Duo (20 tours), Spécial « Parcimonie royale » (un allié qui déplace un ennemi ne doit plus lui infliger de dommages pendant le reste de son tour).",
      "Parcimonie royale : celui qui pousse le Royalmouth pour le délocker ne peut plus le frapper ce tour-là ; ce sont les suivants qui tapent.",
      "Mains propres : les dommages de poussée sont autorisés pour achever, mais pas sur lui.",
    ],
  },
  {
    slug: "mansot-royal", donjon: "Excavation du Mansot Royal", niveau: 140, zone: "Frigost", position: "[-64,-55]", dpln: `${DPLN}excavation-du-mansot-royal.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Soigner un perso placé au CAC du Mansot Royal. Le soin doit rendre de la vie : un perso déjà au max ou du vol de vie ne comptent pas.",
    ],
    aSavoir: [
      "Soin reçu par un de vos persos, délock compris : dmg à ceux à 2 cases ou moins de lui.",
      "Chaque monstre tué lui donne +1 PM et de la puissance.",
      "Il vole de la vie et échange sa place avec sa cible (jusqu'à 2 cases). Vulnérable, il frappe d'autant plus fort au CAC qu'il a perdu de la vie.",
      "Mamansot : ressuscite les monstres tués.",
    ],
    conseil: [
      "Au CAC du Mansot, un perso solide et déjà entamé, soigné quand les suivants peuvent taper.",
    ],
    acces: [
      "Au milieu du Lac gelé : un des deux premiers donjons de Frigost, avec le Royalmouth.",
      "Clef par le trousseau, ou à fabriquer avec des ressources des Mansots.",
    ],
    succes: [
      "Succès du donjon : Collant, Dernier, Duo (20 tours), Compagnon (à 4 au moins, avec Inferno, Styx, Mandrin ou Will Killson), Spécial « Privilège royal » (chaque début de tour, le Mansot désigne un allié : lui seul peut être soigné).",
      "Privilège royal : le délock ne marche alors qu'avec le personnage désigné. Amenez-le au contact du Mansot.",
      "Collant : il faut finir son tour collé à un allié, alors qu'un soin blesse ceux qui sont à 2 cases. Soignez pour délocker seulement quand le personnage au contact est isolé.",
    ],
    avertissements: [
      "La mort d'un de vos personnages le renforce-t-elle aussi, comme celle de ses monstres ? Aucune confirmation récente : à vérifier en jeu.",
    ],
  },
  {
    slug: "obsidiantre", donjon: "Hypogée de l'Obsidiantre", niveau: 160, zone: "Frigost", position: "[-71,-83]", dpln: `${DPLN}hypogeacutee-de-lobsidiantre.html`, statut: "relu", invulnerable: true,
    tue: [
      "Pougnette : explose à son 5e tour, OS de vos persos à plus de 8 cases d'elle, puis meurt.",
    ],
    vulnerable: [
      "Pousser un de vos persos contre l'Obsidiantre (dmg de poussée).",
    ],
    aSavoir: [
      "Tant qu'il est invulnérable, il invoque une Pougnette, puis une autre tous les 3 tours. Une seule à la fois sur le terrain.",
      "À distance, il vous repousse de 2 cases (de 4 à 10 cases de lui) et vole de la vie (Feu) jusqu'à 10 cases.",
      "Vulnérable, il frappe d'autant plus fort qu'il a perdu de la vie, échange sa place avec sa cible (1 à 3 cases) et ressuscite le dernier monstre tué avec 10 % de sa vie.",
    ],
    acces: [
      "Dans les Larmes d'Ouronigride, après Ben le Ripate.",
      "Clef par le trousseau, ou à fabriquer.",
    ],
    succes: [
      "Succès du donjon : Premier, Statue, Duo (20 tours), Spécial « À son hypogée » (aucun ennemi ne doit être attiré ni poussé).",
      "Statue : chacun finit ses tours sur sa case de départ, à 8 cases ou moins des Pougnettes. Choisissez bien le placement de départ.",
    ],
  },
  {
    slug: "tengu-givrefoux", donjon: "Tanière Givrefoux", niveau: 170, zone: "Frigost", position: "[-80,-75]", dpln: `${DPLN}taniegravere-givrefoux.html`, statut: "relu", invulnerable: true,
    tue: [
      "Fuji Givrefoux Nourricière (si vous la choisissez) : elle OS au CAC et remplace le perso par un Givrefoux (1 fois par tour, pas au 1er).",
      "Délock du Yomi seul : le Tengu OS un perso au CAC.",
    ],
    vulnerable: [
      "Dans le même tour : pousser un Yokaï en diagonale du Tengu, et frapper à l'arme un Yomi aligné avec le Tengu. Les deux se transforment quand c'est réussi.",
      "Le Tengu est délock à son propre tour : il change d'apparence et reste vulnérable 4 tours.",
    ],
    aSavoir: [
      "Le Tengu ne frappe qu'au CAC, mais il attire de 3 cases jusqu'à 8 cases.",
      "Délock du Yokaï seul : 30 % d'érosion à toute l'équipe pendant 1 tour.",
      "Au tour 2, puis tous les 3 tours, il invoque un Yokaï ou un Yomi. Si l'un des deux présents au départ est tué, il le réinvoque : le délock reste possible.",
      "Yomi : au CAC, −10 PM jusqu'à son prochain tour. Yokaï : se téléporte et frappe autour de lui, d'autant plus fort qu'il a perdu de la vie.",
      "Chaque monstre tué : +1 PM à tous les monstres pendant 1 tour (cumulable), et +1 000 dmg au Tengu et à la Fuji.",
    ],
    conseil: [
      "Décider avant le combat qui pousse le Yokaï et qui frappe le Yomi. Une arme qui porte à plusieurs cases évite le CAC du Yomi.",
    ],
    acces: [
      "Au fond des Cavernes Givrefoux, dans la Crevasse Perge : la zone s'ouvre une fois l'Obsidiantre vaincu.",
      "Clef par le trousseau, ou à fabriquer avec des ressources des Givrefoux de la zone.",
      "En fin de donjon, vous choisissez d'affronter le Tengu seul, ou le Tengu avec la Fuji Givrefoux Nourricière, qui prend la place d'une Kami. Chaque boss a ses propres succès.",
    ],
    mecaniques: [
      "Fuji Givrefoux Nourricière : pas d'invulnérabilité. Elle frappe aussi en diagonale, à 3 ou 4 cases, avec 20 % d'érosion. Tous les 3 tours, elle soigne les monstres à 5 cases autour d'elle et leur donne 200 dommages pendant 2 tours.",
    ],
    succes: [
      "Succès du Tengu : Premier, Statue, Duo (15 tours), Spécial « Autonomie givrée » (chaque allié finit son tour à plus de 4 cases de tous les autres).",
      "Succès de la Fuji : Dernier, Statue, Duo (20 tours), Compagnon (à 4 au moins, avec Rapiat, Rapine, Ougicle ou Hulkrap), Spécial « Émancipation maternelle » (ne jamais finir son tour en ligne d'un ennemi).",
      "Premier : délockez le Tengu dès les premiers tours, avec le Yokaï et le Yomi de la salle.",
    ],
    avertissements: [
      "Les guides détaillés de ce donjon datent d'avant Dofus 3, sauf pour les invocations du Tengu (revues en 2024) : chiffres à confirmer en jeu.",
      "La durée de vulnérabilité (4 tours) est lue dans les données du jeu : à vérifier en combat.",
      "Attirer le Yokaï (au lieu de le pousser) le transforme-t-il aussi ? Les anciens guides le disent : à vérifier en combat.",
      "« Dans le même tour » : faut-il un seul personnage, ou deux personnages qui jouent avant le Tengu suffisent-ils ? À vérifier en combat.",
    ],
  },
  {
    slug: "korriandre", donjon: "Antre du Korriandre", niveau: 180, zone: "Frigost", position: "[-73,-69]", dpln: `${DPLN}antre-du-korriandre.html`, statut: "relu", invulnerable: true,
    tue: [
      "Au début du tour de chaque perso, un glyphe apparaît sous lui et reste jusqu'à la fin. Commencer ou finir son tour sur un glyphe : OS, invocations et compagnons compris.",
      "Mérulette frappée à distance : tous les joueurs retournent à leur case de départ, donc sur un glyphe. Au CAC, rien.",
    ],
    vulnerable: [
      "Il invoque une Sporakne au 1er tour, puis au plus tous les 3 tours.",
      "Sporakne qui finit son tour sur un glyphe de vos persos : elle meurt, et le Korriandre est vulnérable jusqu'à la fin du combat.",
      "Elle n'attaque qu'au CAC : un perso ou une invocation à côté d'un glyphe sert d'appât. Son coup repousse d'1 case : la case derrière l'appât ne doit pas être un glyphe.",
      "Sporakne : 5 PM, −1 PM par coup reçu (3 au plus). Poussée ou attirée, elle repousse d'1 case tout ce qui est aligné avec elle.",
    ],
    aSavoir: [
      "Il attire de 3 cases en ligne (jusqu'à 4 cases) en retirant de la fuite, et frappe d'autant plus fort qu'il a perdu de la vie.",
      "Vulnérable : +1 PM, +200 puissance, plus de Sporakne, téléportation jusqu'à 3 cases tous les 2 tours.",
      "Fongeur : frappe toute la carte à partir de 3 cases de lui, rien à 2 cases ou moins. Plus il perd de vie, plus il frappe fort.",
    ],
    conseil: [
      "Commencer par l'Abrazif (retrait de PA) et la Dramanite (poison selon les PA dépensés).",
      "Fongeur : le bloquer dans un coin, à votre CAC, et ne commencer à le frapper qu'une fois bloqué.",
    ],
    acces: [
      "Dans la Forêt Pétrifiée, après le Tengu Givrefoux. Le plus rapide : le Transporteur Frigostien de la Forêt Pétrifiée, en [-76,-66].",
      "Clef par le trousseau, ou à fabriquer avec des ressources des monstres du donjon.",
    ],
    mecaniques: [
      "Votre case de départ devient un glyphe dès votre premier tour : la place libre diminue, mais lentement. On a plusieurs tours de marge.",
    ],
    succes: [
      "Succès du donjon : Mystique (sorts seulement, pas d'arme), Zombie (exactement 1 PM par tour), Duo (15 tours), Spécial « Pas dans mes pattes » (chaque allié finit son tour à plus de 3 cases d'un autre).",
      "Zombie : un seul PM par tour suffit pour quitter votre glyphe, mais pas pour éviter les poussées. Préparez votre chemin case par case.",
      "Mystique : la Mérulette se frappe toujours au contact, avec un sort.",
    ],
    avertissements: [
      "Le combat a changé en juin 2026 (mise à jour 3.6) : beaucoup de guides décrivent encore un Korriandre sans invulnérabilité. Si ce qui est écrit ici ne colle pas en jeu, dis-le aux officiers.",
      "La Mérulette, l'Abrazif et la Dramanite sont décrits d'après des guides d'avant Dofus 3.",
    ],
  },
  {
    slug: "glourseleste", donjon: "Antichambre des Gloursons", niveau: 190, zone: "Frigost", position: "[-63,-75]", dpln: `${DPLN}antichambre-des-gloursons.html`, statut: "relu", invulnerable: true,
    tue: [
      "Subir des dmg de poussée : OS, pendant tout le combat. Le Glourmand pousse.",
      "Tous les 2 tours, il alourdit ses monstres et leur donne du tacle : quitter le CAC de l'un d'eux : OS, sauf à fuir sans rien perdre.",
    ],
    vulnerable: [
      "Le frapper au CAC : vulnérable pendant le tour de ce perso uniquement.",
      "Ce coup repousse de 4 cases tout ce qui est aligné avec lui jusqu'à 4 cases, celui qui frappe compris.",
    ],
    aSavoir: [
      "Le déplacer (poussée, attirance, échange de place) ou lui retirer des PM ou de la PO : il ressuscite les monstres déjà tués, avec toute leur vie.",
      "Glouragan frappé : il attire tout ce qui est aligné avec lui. Aligné avec le Glourséleste, il le déplace.",
      "Il frappe d'autant plus fort au CAC qu'il a perdu de la vie, et échange sa place avec sa cible jusqu'à 5 cases.",
      "Meliglours : il encaisse les coups destinés à un allié et lui donne +1 000 vitalité.",
    ],
    conseil: [
      "Ses monstres d'abord, en commençant par le Glourmand.", "Ouvrir avec un coup au CAC peu coûteux en PA, puis enchaîner à distance dans le même tour.",
    ],
    acces: [
      "Dans la Ruche des Gloursons, au Mont Torrideau : la zone s'ouvre après les Cavernes du Kolosso.",
      "Clef par le trousseau, ou à fabriquer avec des ressources des Gloursons.",
      "Le vaincre une fois ouvre Frigost III.",
    ],
    succes: [
      "Succès du donjon : Premier, Collant, Duo (20 tours), Compagnon (à 4 au moins, avec Inferno, Styx, Mandrin ou Will Killson), Spécial « Complaisance gloursonne » (aucun retrait de PM, de PA ou de portée et aucun déplacement sur les ennemis).",
      "Premier : il faut le tuer avec tous ses monstres en vie. Prévoyez beaucoup de protection et du désenvoûtement.",
    ],
    avertissements: [
      "Les guides détaillés de ce donjon datent d'avant Dofus 3 : chiffres à confirmer en jeu.",
      "Un seul guide affirme qu'infliger des dommages de poussée tue aussi (et pas seulement en subir) : dans le doute, n'en infligez pas.",
    ],
  },
  {
    slug: "grolloum", donjon: "Donjon de la mine de Sakaï", niveau: 190, zone: "Île de Sakaï", position: "[-52,-45]", dpln: `${DPLN}donjon-de-la-mine-de-sakaiuml.html`, statut: "relu", invulnerable: true,
    tue: [
      "Gobus : immobile. Dès son 2e tour, il peut exploser : OS de chaque perso aligné avec lui, sans LdV. Le Perkü en invoque.",
    ],
    vulnerable: [
      "Tuer un monstre, puis attendre que le Grolloum le ressuscite et lui lance Gelée blanche (le Zombi gagne +200 dmg pendant 1 tour).",
      "Achever ce Zombi pendant qu'il est au CAC du Grolloum : vulnérable 1 tour.",
      "Pour le placement, déplacer l'un ou l'autre (attirance, poussée, échange de place).",
    ],
    aSavoir: [
      "Retrait de PM sur lui (même une tentative) : énormes res pendant 1 tour.",
      "Tous les 2 tours, il ressuscite le dernier monstre tué (de 5 à 10 cases de lui) avec un quart de sa vie, en Zombi : il mourra avec le Grolloum.",
      "Invulnérable, il frappe au CAC en ligne (vol de vie Eau, −PO) et se soigne. Vulnérable, il échange sa place avec un perso à 1 à 4 cases et le frappe (Feu).",
    ],
    conseil: [
      "Gobus : il explose dès qu'un allié est aligné avec lui. Une invocation alignée avec lui le fait exploser au moment voulu.",
    ],
    acces: [
      "Dans la Forêt Enneigée de l'île de Sakaï.",
      "Clef par le trousseau, ou à fabriquer avec des ressources des monstres de l'île.",
      "Pour le Dofus des Glaces, Au fion du trou et La machine à démonter le temps demandent toutes deux ce donjon : faites-les en une seule fois.",
    ],
    mecaniques: [
      "Gobosteur et Marôdeur retirent ou volent des PA et des PM ; le Courtilieur attire de 4 cases et frappe fort au contact.",
    ],
    succes: [
      "Succès du donjon : Versatile, Blitzkrieg, Duo (28 tours), Compagnon (à 4 au moins, avec Grüt, Gobeuf, Turyé ou Piggy Paupe), Spécial « On voulait l'autre » (ne jamais déplacer un ennemi Zombi).",
      "On voulait l'autre : c'est le Grolloum qu'il faut amener au contact du Zombi, pas l'inverse.",
      "Blitzkrieg : un ennemi frappé doit mourir avant son tour. Pour le Grolloum, tout se joue dans le tour du délock.",
    ],
    avertissements: [
      "Les guides détaillés de ce donjon datent d'avant Dofus 3. La résurrection à un quart de vie est lue dans les données du jeu : à confirmer en combat.",
    ],
  },
  {
    slug: "reine-des-voleurs", donjon: "Trône de la Cour Sombre", niveau: 200, zone: "Srambad", position: "Hauts Ténébreux (Srambad)", dpln: `${DPLN}trone-de-la-cour-sombre.html`, statut: "relu",
    tue: [
      "Bonbombe qui explose sans être désamorcée : OS des persos en ligne avec elle, jusqu'à 10 cases.",
      "Bombe Illicale du Terristocrate : à son tour, elle explose et OS les persos à 2 cases ou moins d'elle.",
      "Mort en Sursis, sort de la Reine : OS de la cible au bout de 6 tours, sauf si une Bonbombe désamorcée la soigne avant (à confirmer).",
    ],
    aSavoir: [
      "Une seule salle : 5 vagues, une tous les 5 tours (T1, T6, T11, T16, T21).",
      "Au début de son tour, chaque perso invoque une Bonbombe sur une case libre à 2 cases de lui : une de ses 4 diagonales, ou 2 cases plus loin en ligne. Elle est Lourde et invulnérable.",
      "Une Bonbombe explose à la fin de son 2e tour. Celles en ligne avec elle explosent aussi (réaction en chaîne), celles en diagonale sont désamorcées.",
      "Désamorcée, elle soigne au lieu de tuer : 100 % des PV des persos en ligne avec elle, et elle leur retire Mort en Sursis.",
      "Chaque Bonbombe sur la carte réduit de 10 % les dmg subis par la Reine, cumulable.",
      "Chaque coup porté à un monstre rapproche la Bombe Illicale de 2 cases du perso qui frappe (à confirmer).",
      "Brume : glyphe qui rend invisibles la Reine et ses alliés tant qu'ils sont dessus.",
    ],
    acces: [
      "Au sommet de la pyramide de Srambad, dans les Hauts Ténébreux. On entre dans la dimension par le portail de Srambad, dont la position s'obtient par une chasse au trésor.",
      "L'Étoffe de la Cour Sombre (pour la clef) s'échange contre 5 Orichors au PNJ de l'entrée de la dimension, à côté des avis de recherche.",
    ],
    conseil: [
      "En colonne, une case vide entre chaque perso, le premier collé à un obstacle de 2 cases : les Bonbombes ne tombent qu'en diagonale, sur les côtés ou derrière le dernier.",
      "Bonbombe sur le côté d'un perso ou derrière le dernier, pas désamorcée : la pousser hors de la ligne, ou sur une ligne déjà occupée par une Bonbombe.",
    ],
    succes: ["Succès du donjon : Premier, Collant, Score 150 et 200, Trio (80 tours)."],
    avertissements: ["Durée de Mort en Sursis et approche de la Bombe Illicale à confirmer en jeu."],
  },
  {
    slug: "dazak-martegel", donjon: "Brasserie du roi Dazak", niveau: 200, zone: "Frigost", position: "[-62,-70]", dpln: `${DPLN}brasserie-du-roi-dazak.html`, statut: "brouillon",
    aSavoir: [
      "Nimpatience, par stades : +1 PM et +50 % de dmg finaux à chaque stade. Au stade 3 : +3 PM pendant 2 tours, et Coup de Cornes retire 25 % de vitalité.",
      "Dmg de poussée sur lui : il gagne des res.",
    ],
    acces: ["Sous le Mont Torrideau, dans le Royaume des Martegel. Le plus rapide : le Transporteur Frigostien de la Forêt Pétrifiée, en [-76,-66]."],
    succes: ["Succès du donjon : Premier, Liberté, Score 150 et 200, Duo (40 tours)."],
    avertissements: ["Le moyen de faire baisser ses résistances n'est pas encore renseigné : si tu le connais, dis-le aux officiers."],
  },
  {
    slug: "bethel", donjon: "Tour de Bethel", niveau: 200, zone: "Frigost", position: "Épaves Silencieuses", dpln: `${DPLN}tour-de-bethel.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Insensible aux attaques des joueurs : seul le Dagon des Profondeurs, qu'il invoque, peut le blesser.",
      "Détruire le Monolithe : le Dagon passe dans votre camp et devient Insoumis. L'amener au CAC de Bethel pour qu'il le blesse.",
    ],
    aSavoir: [
      "Sous son emprise, le Dagon est très dangereux.",
      "Nécronyx sur les Submergés et sur Bethel Akarna : désactive notamment sa capacité à vous repousser.",
    ],
    mecaniques: [
      "Le Zombruth gagne 40 en esquive PM et l'état Inébranlable pendant 2 tours.",
    ],
    succes: ["Succès du donjon : Mystique, Zombie, Score 150 et 200, Duo (40 tours)."],
  },
  {
    slug: "xlii", donjon: "Horologium de XLII", niveau: 170, zone: "Xélorium", position: "[7,-2] (Xélorium)", dpln: `${DPLN}donjons.html`, statut: "brouillon",
    aSavoir: [
      "Une seule salle : 5 vagues, une tous les 5 tours. Boss + monstres tués : la suivante arrive tout de suite, ses monstres invulnérables jusqu'à leur 1er tour.",
      "Au début, tout le monde n'inflige que 40 % de ses dmg. À chaque tour d'un de vos persos, l'Auroraire avance et donne +10 % de dmg aux deux camps.",
      "Mort de XLII : l'Auroraire et ses effets disparaissent.",
      "Souffle démoniaque, sort de XLII (PO 1 à 3, sans LdV, jusqu'à 3 fois par tour) : dmg Eau et Pacifiste 1 tour. Coquetterie : frappe autour de lui et réduit la durée de vos boosts.",
    ],
    acces: [
      "Dans le Jour Présent, deuxième zone de Xélorium. On entre dans la dimension par le portail Xélorium, dont la position s'obtient par une chasse au portail.",
      "Le chemin jusqu'au donjon demande une Montre en avance et une Montre en retard.",
      "Pas de trousseau : la clef se fabrique. Les Poils d'Hordémon de la recette s'échangent contre 2 Orichors au collectionneur de l'avant-poste.",
    ],
    mecaniques: [
      "Le nombre de monstres par vague dépend du nombre de personnages au lancement du combat : un mort ne réduit pas les vagues suivantes.",
      "Un personnage placé sur la case où l'Auroraire doit avancer échange sa place avec elle.",
      "Chaque Hordémon change d'effet passé la moitié de ses PV : le Trezz gagne des résistances quand on le frappe, puis de la puissance ; le Vindeux soigne ses voisins, puis renvoie les dégâts autour de l'attaquant.",
      "Déplacé, XLII peut échanger sa place avec un autre Hordémon.",
    ],
    succes: [
      "Succès du donjon : Collant, Barbare, Spécial « C'est très vague ! » (finir chaque vague avant l'arrivée de la suivante), Duo (80 tours).",
      "Collant : Coquetterie touche tous les personnages autour de XLII, gardez-le loin du groupe.",
    ],
    avertissements: ["Le chemin avec les montres et les valeurs de l'Auroraire (40 % au départ, +10 % par tour) n'ont été trouvés que dans un guide d'avant Dofus 3 : à confirmer en jeu."],
  },
  {
    slug: "toxoliath", donjon: "Cave du Toxoliath", niveau: 180, zone: "Srambad", position: "[8,8] (Srambad)", dpln: `${DPLN}donjons.html`, statut: "relu",
    tue: [
      "Frapper le Toxoliath vous empoisonne pour 2 tours, avec d'énormes dmg pour chaque PM dépensé durant le tour.",
      "Scoliopode : OS des invocations à son CAC.",
    ],
    aSavoir: [
      "Venin Salvateur : tous vos persos subissent +50 % de dmg.",
      "Une seule salle : 5 vagues, une tous les 5 tours. Vague vidée : la suivante arrive, invulnérable jusqu'à son 1er tour.",
      "Les Nécrotiques empoisonnent aussi. Scoliopode : rend insoignable celui qui le frappe. Lucrane : retire la moitié de la vie de sa cible pour 1 tour.",
    ],
    acces: [
      "Dans les Catacombres, deuxième zone de Srambad. On entre dans la dimension par le portail Srambad (chasse au portail).",
      "Pas de trousseau : la clef se fabrique. Les Chitines de Nécrotique de la recette s'échangent contre 2 Orichors au collectionneur de l'avant-poste.",
    ],
    succes: [
      "Succès du donjon : Misanthrope, Circulez (aucun retrait de PM), Spécial « Relation toxique » (tuer le Toxoliath en dernier), Duo (80 tours).",
      "Circulez : temporisez avec des poussées et des protections plutôt qu'avec du retrait de PM.",
    ],
  },
  {
    slug: "comte-razof", donjon: "Camp du Comte Razof", niveau: 190, zone: "Nimotopia", position: "[-68,30] (Nimotopia)", dpln: `${DPLN}donjons.html`, statut: "relu",
    vulnerable: [
      "Chaque invocation sur le terrain : −20 % de res dans tous les éléments.",
    ],
    aSavoir: [
      "Invocation au CAC du Comte : il l'OS, puis +1 PM et +200 puissance pendant 2 tours.",
    ],
    acces: [
      "Sur l'île de Nimotopia. Le plus rapide : le zaap des Champs de Cania en [-27,-36], puis le Muldobus en [-28,-31], après les questions d'Agathe Mainate.",
      "Clef par le trousseau, ou à fabriquer avec une ressource de chaque monstre du camp (Chevrotine, Brokouillon, Nemroz, Crâmbo).",
    ],
    mecaniques: [
      "Les invocations statiques ne lui retirent rien (à confirmer).",
      "Chasse Gardée réduit les dégâts qu'il subit pendant un tour. Pelliste, jusqu'à 15 cases, retire des PM et pose Affaibli et Pesanteur.",
      "La Chevrotine invoque un chien qui colle sa cible, lui retire tous ses PM et la rend Pesanteur.",
      "Le Nemroz pose des pièges invisibles qui retirent des PA et de la portée. Le Viandargh attire et retire 400 de puissance.",
    ],
    succes: ["Succès du donjon : Liberté, Premier, Spécial « Nos amies les bêtes » (aucune invocation alliée tuée par un ennemi), Duo (20 tours)."],
  },
  {
    slug: "ombre", donjon: "Pyramide d'Ombre", niveau: 190, zone: "Dimension Obscure", position: "[6,13] (Dimension Obscure)", dpln: `${DPLN}donjons.html`, statut: "relu", invulnerable: true,
    vulnerable: [
      "Ombre invoque un Globilum (invulnérable) et une Silhouette. En fin de tour, le Globilum pose un glyphe de lumière de 3 cases de rayon.",
      "Silhouette dans le glyphe : Ombre vulnérable jusqu'au prochain tour de la Silhouette. Si elle finit ce tour hors du glyphe, il redevient invulnérable.",
      "Les alliés ne peuvent déplacer la Silhouette qu'une fois par tour.",
    ],
    acces: [
      "Dans la Dimension Obscure, où l'on entre depuis la même position de la forêt d'Amakna. Zaap le plus proche : Bord de la Forêt Maléfique, en [-1,13].",
      "Clef par le trousseau, ou à fabriquer avec les quatre masques des monstres de la zone (Vide, Vengeance, Violence, Vivacité).",
    ],
    mecaniques: [
      "Ombre frappe de plus en plus fort : Liaison l'attire vers vous et augmente ses coups suivants, Distorsion frappe à 3 cases autour de lui.",
      "Chaque coup qu'Ombre reçoit ajoute 20 aux dégâts de base de Distorsion jusqu'à son tour (à confirmer).",
      "Le Sombléro renforce ses alliés pour un tour (il rend le Brutopak invulnérable, par exemple) et fait riposter les monstres autour de celui qu'on frappe.",
      "Les échanges de place (Xélor, Sacrieur, Écaflip) ne comptent pas dans cette limite d'un déplacement par tour (à confirmer).",
    ],
    succes: ["Succès du donjon : Collant, Premier, Compagnon, Spécial « Jeux d'ombres » (aucune attaque à distance sur les ennemis), Duo (26 tours)."],
    avertissements: [
      "Dans les données du jeu, Ombre possède un sort, Paranoïa, qu'aucun guide consulté ne décrit : la mécanique a pu changer depuis. Si tu l'as vu en combat, dis-le aux officiers.",
    ],
  },
  {
    slug: "anerice-la-shushess", donjon: "Manoir des Katrepat", niveau: 200, zone: "Landes de Sidimote", position: "[-14,25]", dpln: `${DPLN}donjons.html`, statut: "brouillon",
    vulnerable: [
      "Elle réduit vos dmg de 90 %. Chaque perso en Goule réduit ce malus de 10 %.",
    ],
    aSavoir: [
      "Goulification (PO 1 à 3) : sa cible devient Goule jusqu'à la fin du combat et subit +50 % de dmg.",
      "Un tour sur deux, elle peut échanger sa place avec un perso transformé, puis frapper en zone autour de lui.",
      "Les goules avancent d'1 case vers vous à votre 1re attaque sur l'une d'elles, à chaque tour.",
      "Kérigoule : partage les dmg reçus entre tous les monstres pendant 2 tours. Gouligane : rend Pacifiste.",
    ],
    conseil: [
      "Autre voie : jouer à distance avec beaucoup d'érosion, sans transformation.",
    ],
    acces: [
      "Dans les Terres Désacrées, juste à côté du zaap des Terres Désacrées en [-15,25].",
      "Clef par le trousseau, ou à fabriquer (dont 5 ressources de chacune des goules de la zone).",
    ],
    succes: ["Succès du donjon : Prudent, Premier, Compagnon, Spécial « Qu'est-ce qu'elle a ma goule ? » (chaque allié goulifié au moins une fois), Duo (40 tours)."],
    avertissements: ["Les chiffres de la réduction (90 %, 10 points par Goule) n'ont été trouvés que dans un guide d'avant Dofus 3 : à vérifier en jeu."],
  },
  {
    slug: "chaloeil", donjon: "Défi du Chalœil", niveau: 200, zone: "Écaflipus", position: "Temple de Kérubim (Écaflipus)", dpln: `${DPLN}donjons.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Rien à faire : délock tout seul au tour 21.",
    ],
    aSavoir: [
      "Une seule salle : 5 vagues, une tous les 5 tours (T1, T6, T11, T16, T21). Vague vidée : la suivante arrive à l'emplacement de départ des monstres.",
      "Sol couvert de dés de 1 à 6 : finir son tour sur une case donne l'état de son chiffre. Monstre qui commence son tour sur le même chiffre qu'un perso : 200 à 300 dmg Neutre et 20 % d'érosion à ce perso (pas le Chalœil).",
      "Farce et Attrape : jusqu'à 3 fois par tour, il échange sa place avec une cible, alliée ou ennemie. Pesanteur l'en empêche.",
    ],
    acces: [
      "Dans le Temple de Kérubim, dans la dimension Écaflipus, où l'on entre par une chasse au portail.",
      "Pas de trousseau : la clef se fabrique (Carte du Grand Jeu et une ressource de chaque monstre de la zone).",
    ],
    mecaniques: [
      "Gros Yeux, tous les 3 tours : le Chalœil et ses alliés gagnent un bonus selon le chiffre de leur case (esquive PM, portée, Indéplaçable, PM, soin, puissance).",
      "À la fin de son tour, des dés (obstacles) et des glyphes blancs apparaissent sur toutes les cases du même chiffre que la sienne. Passer sur un glyphe blanc soigne.",
      "Chaque monstre a une roulette : un bonus qui tourne à chaque tour dans un ordre fixe, dont 100 % de critique un tour sur trois. Leurs sorts ont des effets en plus sur un critique.",
    ],
    succes: ["Succès du donjon : Liberté, Prudent, Compagnon, Spécial « Les bons comptes font les bons ennemis » (finir chaque tour sur le chiffre de sa case de départ), Trio (80 tours)."],
    avertissements: [
      "Le détail des bonus de Gros Yeux n'a été trouvé que dans un guide d'avant Dofus 3 : à vérifier en jeu.",
    ],
  },
  {
    slug: "larve-de-koutoulou", donjon: "Temple de Koutoulou", niveau: 200, zone: "Profondeurs de Sufokia", position: "[27,26]", dpln: `${DPLN}donjons.html`, statut: "brouillon",
    tue: [
      "Folie au niveau 10 : OS.",
    ],
    aSavoir: [
      "Folie, paliers cumulés : 2 et 3, vos dmg sur les monstres touchent aussi vos alliés à 2 cases ou moins ; 4 et 5, soins reçus divisés par 2 ; 6 à 9, +25 % de dmg subis.",
      "La Folie monte à chaque coup reçu des monstres. Elle baisse quand un allié vous frappe, ou toute seule un tour après sa dernière hausse.",
      "À chaque tour, la Larve téléporte à son CAC tout perso en LdV directe avec elle (pas les invocations).",
      "Frapper un monstre : votre perso échange sa place avec l'entité la plus proche, alliée ou ennemie (hors invocations).",
      "Deux échanges avec le même monstre : il est invulnérable jusqu'à votre prochain tour. Deux avec un allié : vos deux Folies montent.",
      "Shokkoth : crée des doubles de vos persos qui partagent vos dmg. Poussés contre un monstre, ils meurent.",
    ],
    acces: [
      "Sur le Plateau de R'lyugluglu, dans les Abysses de Sufokia. Le plus rapide : le zaapi du quai de la voie du temple, en [22,23].",
      "Clef par le trousseau, ou à fabriquer (tentacules de Grofond et de N'yalg, yeux de Shokkoth et ressources marines).",
    ],
    mecaniques: [
      "Klûtiste : zone, retrait de PM et bonus aux alliés.",
    ],
    succes: ["Succès du donjon : Prudent, Hardi, Compagnon, Spécial « Chaises musicales » (un ennemi doit échanger avec un allié entre chacun de ses tours), Duo (40 tours)."],
    avertissements: ["Les échanges de place n'ont été trouvés que dans un guide d'avant Dofus 3 (mis à jour en 2020) : à vérifier en jeu."],
  },
  {
    slug: "guerre", donjon: "Trône de Sang", niveau: 200, zone: "Éliocalypse", position: "[4,-2]", dpln: `${DPLN}trone-de-sang.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Tuer tous les monstres qui l'accompagnent.",
    ],
    aSavoir: [
      "Chaque fois qu'elle perd 20 % de sa vie, elle invoque une arme : Épée, puis Marteau, Hache et Morgenstern. Les armes frappent fort dans leur zone ; la Hache lui donne un bouclier tous les 2 tours.",
      "Zones des armes : Épée en étoile (lignes et diagonales, 5 cases), Marteau en cercle (3), Hache en contour de carré (4), Morgenstern en damier (5) (à confirmer).",
      "Elle ne se sert de ses armes qu'un tour sur trois.",
      "Olgoth : invulnérable au CAC tant qu'il a plus de la moitié de sa vie, puis invulnérable à distance.",
      "Macabrateur : frappe le perso le plus proche, à n'importe quelle distance, sans LdV.",
    ],
    acces: [
      "Dans la Blessure de Guerre, une des dimensions de l'Éliocalypse, ouvertes depuis le Sanctuaire du dernier espoir ([15,-20]).",
      "L'entrée en [4,-2] n'est pas sur la carte du village : montez jusqu'à une grotte, redescendez, puis prenez les escaliers sur la gauche.",
      "Clef par le trousseau, ou à fabriquer avec des ressources de la Blessure de Guerre.",
    ],
    succes: [
      "Succès du donjon : Zombie, Misanthrope, Duo (40 tours), Spécial « Arsenal total » (aucune arme de Guerre ne doit être achevée ni déplacée par un allié).",
    ],
    avertissements: ["Les guides de ce donjon datent de sa sortie (2019), avant Dofus 3 : à confirmer en jeu, surtout les armes."],
  },
  {
    slug: "servitude", donjon: "Fers de la Tyrannie", niveau: 200, zone: "Éliocalypse", position: "[4,-3]", dpln: `${DPLN}fers-de-la-tyrannie.html`, statut: "brouillon",
    vulnerable: [
      "Il renvoie 200 % des dmg qu'on lui inflige. Pour le frapper sans risque, il faut l'état Traître.",
      "Traître : finir son tour dans un des glyphes qu'il pose tous les 2 tours.",
    ],
    aSavoir: [
      "Il invoque une Armécréante au 1er tour, puis tous les 2 tours (6 en vie au max). Une Armécréante sans coup direct reçu avant son tour invoque un Iopprimé (2 au max chacune).",
      "À 1 PV : il se soigne de 25 % de sa vie, et tout le monde retourne à sa position de début de combat (à confirmer).",
    ],
    acces: ["Dans la Galère de Servitude, une des dimensions de l'Éliocalypse, ouvertes depuis le Sanctuaire du dernier espoir ([15,-20]). Clef par le trousseau, ou à fabriquer."],
    succes: [
      "Succès du donjon : Versatile, Focus, Duo (40 tours), Spécial « Bain de foule » (aucune Armécréante invoquée ne doit être achevée par un allié).",
    ],
    avertissements: [
      "Guides d'avant Dofus 3, complétés avec les changements de la 3.6 (6 Armécréantes au maximum).",
    ],
  },
  {
    slug: "misere", donjon: "Sentence de la Balance", niveau: 200, zone: "Éliocalypse", position: "[1,0]", dpln: `${DPLN}sentence-de-la-balance.html`, statut: "brouillon",
    aSavoir: [
      "À 50 % de sa vie, elle monte sur sa monture, change de sorts et devient invulnérable 1 tour entier.",
      "À pied, elle peut renvoyer un perso à 2 cases sur sa case de début de tour : il devient invulnérable, mais −100 PA et −100 PM pendant 1 tour.",
      "Montée : tous les 3 tours, elle échange sa place avec un perso à 4 à 8 cases, sans LdV.",
      "Chaque coup de Balance-Fléau : +200 puissance, cumulable.",
      "Ses monstres volent des caractéristiques à chaque coup. Chaque mort laisse une dépouille qu'un monstre proche peut manger pour reprendre de la vie.",
    ],
    acces: ["Dans le Désert de Misère, une des dimensions de l'Éliocalypse, ouvertes depuis le Sanctuaire du dernier espoir ([15,-20]). Clef par le trousseau, ou à fabriquer."],
    succes: ["Succès du donjon : Hardi, Mains propres, Duo (40 tours), Spécial « Abjecte opulence » (Misère achevée en premier, et dans l'état Collecte au moins une fois par tour)."],
    avertissements: ["Guides d'avant Dofus 3, en partie faits sur la version bêta : à confirmer en jeu (dépouilles, invulnérabilité au début du combat)."],
  },
  {
    slug: "corruption", donjon: "Arbre de Mort", niveau: 200, zone: "Éliocalypse", position: "[4,0]", dpln: `${DPLN}arbre-de-mort.html`, statut: "brouillon",
    vulnerable: [
      "Kissiphrot Sipike et ses monstres renvoient les coups qu'ils reçoivent.",
      "Soigner une entité à son CAC (un soin suffit, même sur un perso à pleine vie) : plus aucun renvoi, et il descend de sa monture.",
      "Ça dure 3 tours : s'il est encore en vie, il remonte et renvoie de nouveau les coups.",
    ],
    aSavoir: [
      "Maladies : chaque retrait de PA, PM ou PO que vous subissez (même d'un allié) donne une maladie. 9 en tout, cumulables.",
      "Pour guérir, un perso doit être soigné 3 fois.",
    ],
    acces: ["Dans le Royaume Corrompu, une des dimensions de l'Éliocalypse, ouvertes depuis le Sanctuaire du dernier espoir ([15,-20]). Clef par le trousseau, ou à fabriquer."],
    succes: [
      "Succès du donjon : Collant, Mains propres, Duo (40 tours), Spécial « Immunité collective » (seuls les alliés sans maladie peuvent infliger des dommages).",
    ],
    avertissements: ["Guides d'avant Dofus 3 : à confirmer en jeu."],
  },
  {
    slug: "tempete-eliocalypse", nom: "Les quatre Cavaliers", donjon: "Tempête de l'Eliocalypse", niveau: 200, zone: "Éliocalypse", position: "Éliocalypse", dpln: `${DPLN}tempete-de-l-eliocalypse.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Guerre : tuer d'abord les trois autres Cavaliers.",
    ],
    aSavoir: [
      "Chaque Cavalier se traite comme dans son donjon : {fiche:guerre|Guerre}, {fiche:servitude|Servitude}, {fiche:misere|Misère}, {fiche:corruption|Corruption}.",
    ],
    acces: ["Les quatre Cavaliers dans le même combat."],
    avertissements: ["Fiche faite d'après un seul guide : à confirmer en jeu. La fiche du jeu affichée est celle de Guerre."],
  },
  {
    slug: "kabahal", donjon: "Rituel de Kabahal", niveau: 200, zone: "Atoll des Possédés", position: "[43,-57]", dpln: `${DPLN}rituel-de-kabahal.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Il ne se frappe pas directement : il faut passer par les sorts des Bras démoniaques.",
      "Finir son tour sur la rune de contrôle : vous prenez le contrôle des Bras, pour tout le combat.",
      "Si personne ne finit son tour sur une rune, la PO de leurs sorts tombe à 3 cases.",
    ],
    aSavoir: [
      "Ses monstres posent des runes. Au tour suivant de celui qui l'a posée, un Bras démoniaque apparaît dessus et pose un glyphe de 2 cases autour de lui.",
      "Entrer dans ce glyphe (monstre ou perso) : un des 3 sorts du Bras au hasard, environ 700 à 800 Neutre, 1 fois par tour.",
    ],
    acces: ["Sur l'Atoll des Possédés : l'entrée est dans la carcasse de la baleine, en [43,-57]. Clef par le trousseau, ou à fabriquer."],
    mecaniques: [
      "À partir du tour 5, les monstres qu'il invoque ont moitié moins de vie.",
    ],
    succes: [
      "Succès du donjon : Hardi, Mains propres, Duo (40 tours), Spécial « Gros Bras » (les ennemis doivent être achevés uniquement par les Bras démoniaques).",
      "Gros Bras : entamez les monstres, puis placez-les dans les glyphes des Bras pour que ce soient eux qui les achèvent.",
    ],
    avertissements: ["Guides de 2021, avant Dofus 3, complétés avec les changements de la 2.71 : à confirmer en jeu, surtout la rune de contrôle."],
  },
  {
    slug: "belladone", donjon: "Chambre des maléfices", niveau: 200, zone: "Archipel de Valonia", position: "[29,-88]", dpln: `${DPLN}chambre-des-malefices.html`, statut: "brouillon", invulnerable: true,
    tue: [
      "Glyphe de Belladone : OS des persos qui commencent leur tour dedans. Elle le pose, en étoile sur toute la carte, autour de ceux qui sont dans sa LdV au début de son tour.",
      "Glyphe noir sur l'îlot, dès la phase 2 : OS de tout perso qui y entre (à confirmer).",
    ],
    vulnerable: [
      "Phase 1 : sur son îlot, immobile. Tuer tous ses monstres : elle descend et se téléporte sur le terrain, avec d'autres sorts.",
      "Phase 2 : elle devient vulnérable à la fin de son tour. À chacun de ses tours, elle se téléporte sur le perso le plus proche.",
      "À 50 % de sa vie : retour sur l'îlot, de nouveau invulnérable, avec ses sorts de phase 1. Vos persos reviennent à leur case de départ, ses monstres tués reviennent (invulnérables 1 tour) (à confirmer).",
      "Les tuer à nouveau : elle redescend avec 50 % de sa vie, sans autre seuil (à confirmer).",
    ],
    aSavoir: [
      "Chaque monstre tué lui donne un niveau d'Ensorcellement (3 au plus), qui renforce ses sorts.",
      "Son glyphe empoisonne aussi selon les PA dépensés.",
      "Monstres revenus en phase 3 : −10 % de res et +10 % de dmg finaux au début de chacun de leurs tours (à confirmer).",
      "Déchaînement fantasmagorique : frappe en croix et en diagonale (3 cases) et rend Insoignable le perso au centre.",
    ],
    acces: ["Dans le château en ruine d'Ephedrya, sur l'archipel de Valonia : parlez à Bulbybell en [29,-88]. Clef par le trousseau, ou à fabriquer."],
    succes: [
      "Succès du donjon : Collant, Mains propres, Duo (40 tours), Compagnon (à 4 au moins, avec Haku, Manitou Zoth, Karotz, Grouillot ou Phong Huss), Spécial « Cible facile » (le personnage qu'elle désigne doit être dans sa ligne de vue au début de son tour suivant, et ne pas mourir).",
      "Cible facile : le désigné recevra son glyphe ; personne d'autre ne doit être dans ses lignes à ce moment-là.",
    ],
    avertissements: ["Guide de 2022, avant Dofus 3 : à confirmer en jeu (phases et seuil)."],
  },
  {
    slug: "dechireuse", donjon: "Autel de la Déchireuse", niveau: 200, zone: "Osavora", position: "[12,2]", dpln: `${DPLN}autel-de-la-dechireuse.html`, statut: "brouillon", invulnerable: true,
    tue: [
      "Téléportation de la Déchireuse sur un perso qui a déjà Espèce menacée : OS.",
    ],
    vulnerable: [
      "Un monstre qui a pris 4 coups déclenche sa Réaction saisonnière au 5e.",
      "À son tour, l'Autel de la Chasse rejoue les Réactions saisonnières déclenchées sur l'entité la plus proche de lui. Celle qui délock dépend de la saison d'Osavora :",
      "Naissances (Voracle) : si c'est la Déchireuse, elle se soigne et devient invisible ; la frapper la rend visible et vulnérable (à confirmer).",
      "Chasse (Domptueuse) : cette entité échange de position avec la plus proche d'elle ; si c'est la Déchireuse, elle devient vulnérable (à confirmer).",
      "Repos (Ébourifauve) : cette entité passe en Ripochet. Si c'est un perso et que la Déchireuse se téléporte sur lui, elle devient vulnérable et ne l'OS pas (à confirmer).",
    ],
    aSavoir: [
      "Début de son tour : elle se téléporte sur le perso le plus proche dans sa LdV, le frappe (Feu) et lui donne Espèce menacée jusqu'à la fin du combat. Personne dans sa LdV : pas de téléportation.",
      "+1 PM par monstre aligné avec elle au début de son tour. Ni érosion ni Insoignable possibles sur elle.",
      "Ripochet donne aussi Pesanteur et un renvoi de sort. Les trois disparaissent dès que le porteur renvoie un sort (à confirmer).",
      "À 1 PV, elle récupère toute sa vie et passe en Barbarisme : plus puissante, et Lourde.",
      "Une seule salle : 5 vagues, une tous les 5 tours (T1, T6, T11, T16, T21), ou tout de suite si la précédente est vidée. Nouveaux monstres invulnérables jusqu'à la fin de leur 1er tour.",
    ],
    acces: ["Dans le Village Rhoarim d'Osavora, en [12,2]. Clef par le trousseau, ou à fabriquer."],
    mecaniques: [
      "Un Autel de la Chasse est invoqué au début du combat (invulnérable, 100 000 PV).",
    ],
    succes: ["Succès du donjon : Nomade, En ligne de mire, Trio (80 tours), Spécial « Autelière » (aucun ennemi autre que la Déchireuse ne doit subir les effets de l'Autel de la Chasse)."],
  },
  {
    slug: "venerable-endormi", donjon: "Breuil du Vénérable", niveau: 200, zone: "Osavora", position: "[6,9]", dpln: `${DPLN}breuil-du-venerable.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Tuer sa Monture du Vénérable : au moment où elle meurt, il se réveille et reste vulnérable jusqu'à la fin du combat.",
      "Zarbivore qui passe en Alerté, ou tué : les monstres à 3 cases ou moins de lui passent en Alerté 2 tours. Vénérable en Alerté : il se réveille, puis se rendort à la fin de son tour une fois l'Alerté fini.",
    ],
    aSavoir: [
      "Un Zarbivore est toujours Alerté ou Apathique : 2 tours de l'un, puis 2 tours de l'autre, en boucle. Frappé, il passe aussitôt en Alerté.",
      "Apathique : −80 % PM, Intacleur, se soigne de 10 % de sa vie à la fin de son tour (20 % en saison de Repos).",
      "Endormi, il se soigne de 5 % de sa vie à la fin de chacun de ses tours.",
      "À 50 % de sa vie : +20 % dmg finaux, +4 PO, +100 dmg de poussée, +60 retrait PA et PM.",
      "Monture du Vénérable : à la fin de chacun de ses tours, les monstres gagnent +2 % de dmg finaux, jusqu'à la fin du combat.",
      "Les Zarbivores invoquent un bébé à 1 ou 2 cases d'eux, tous les 5 tours.",
      "Selon la saison d'Osavora, les Zarbivores sont Agressifs (Naissances : +100 tacle), Paniqués (Chasse : +3 PM, +100 fuite) ou Protecteurs (Repos : Inébranlable).",
    ],
    acces: ["Dans la Réserve Touffue d'Osavora, en [6,9]. Clef par le trousseau, ou à fabriquer."],
    succes: ["Succès du donjon : Premier, Hardi, Trio (80 tours), Spécial « Ça ronfle fort »."],
    avertissements: ["Guides d'avant la 3.7, qui a changé les Zarbivores : à confirmer en jeu."],
  },
  {
    slug: "eternel-conflit", donjon: "Bataille de l'Aurore Pourpre", niveau: 200, zone: "Cauchemar des Ravageurs", position: "[1,0]", dpln: `${DPLN}bataille-de-l-aurore-pourpre.html`, statut: "brouillon", invulnerable: true,
    vulnerable: [
      "Tuer le Bonraphin : vulnérable à distance. Tuer le Brâklotin : vulnérable au CAC.",
      "Gardien tué : il le réinvoque 2 tours plus tard (à confirmer).",
    ],
    aSavoir: [
      "Dmg à distance sur le Bonraphin : +1 Colère pour le boss. Dmg au CAC sur le Brâklotin : +1 Haine. À 10 de chaque : Paroxysme 2 tours (il tue ses deux gardiens, bouclier de 9000, +5 PM, Poings +110 dmg) (à confirmer).",
      "Gardien tué : un Cauchemar des Ravageurs apparaît. À 50 % de sa vie avant son tour : vos persos regagnent 20 % de vie et +20 % dmg finaux 2 tours. Sinon : retour de tous aux cases de départ, monstres soignés de 10 % (à confirmer).",
      "Dans tout le donjon, monstre achevé (hors diablotins) : les monstres dans sa LdV deviennent invisibles 1 tour.",
      "Il faut finir son tour dans la LdV d'un monstre, sauf quand il ne reste que le boss (à confirmer).",
    ],
    acces: ["Dans le Cauchemar des Ravageurs, en [1,0]. Clef par le trousseau, ou à fabriquer."],
    mecaniques: [
      "Son Poing de la Cité Sombre ne sert qu'une fois par combat.",
    ],
    succes: [
      "Succès du donjon : Premier, Zombie, Duo (40 tours), Spécial « Jusqu'à l'Aurore » (le Bonraphin et le Brâklotin ne doivent pas être achevés).",
      "Jusqu'à l'Aurore : sans tuer les diablotins, il faut passer par son état X, obtenu en montant ses états de haine, et le tuer en 2 tours.",
    ],
    avertissements: ["Donjon très modifié en 2.71, guides d'avant Dofus 3 : à confirmer en jeu, surtout la fin de tour en ligne de vue (ce qui arrive sinon)."],
  },
  {
    slug: "torkelonia", donjon: "Sanctuaire de Torkélonia", niveau: 200, zone: "Archipel des Écailles", position: "[-84,-16]", dpln: `${DPLN}sanctuaire-de-torkelonia.html`, statut: "brouillon", invulnerable: true,
    tue: [
      "Achever Torkélonia : OS du perso qui l'achève, sauf en Nouvelle et en Pleine Lune.",
    ],
    vulnerable: [
      "La Lunorbe (au centre, invulnérable, indéplaçable) rend tout le monde invulnérable, Torkélonia comme ses monstres.",
      "Depuis le glyphe bleu, frapper un monstre lui retire son invulnérabilité jusqu'à la fin de votre tour. Sortir du glyphe : elle revient.",
      "Le glyphe bleu (en ligne ou en diagonale) tourne d'un cran à chaque tour, dans le sens des aiguilles d'une montre.",
    ],
    aSavoir: [
      "Cycle lunaire : à chaque tour, les monstres gagnent un bonus selon la phase, de la Nouvelle Lune (T1) à la Pleine Lune (T5). Frapper la Lunorbe fait avancer le cycle.",
      "Bonus des phases : Nouvelle Lune, renvoie 20 % des dmg ; Premier croissant, −20 % de dmg subis ; Premier quartier, bouclier de 500 ; Gibbeuse montante, +2 PM ; Pleine Lune, renvoie 200 dmg ; Gibbeuse descendante, +2 PA ; Dernier quartier, +50 dmg ; Dernier croissant, +20 % de dmg finaux.",
      "Fin de chaque cycle (après le Dernier croissant) : −1 PA et −1 PM à tous vos persos jusqu'à la fin du combat.",
      "Monstre tué en Nouvelle ou en Pleine Lune : les autres reprennent toute leur vie et sont invulnérables 1 tour. Dans les autres phases : ils gagnent le bonus de la phase pour tout le combat (1 tour en Premier croissant).",
      "Torkélonia morte : la Lunorbe et son glyphe disparaissent, ses monstres deviennent vulnérables.",
      "Faisceau lunaire : frappe en ligne et en diagonale, à n'importe quelle distance.",
    ],
    acces: ["Sur l'île de Crocuzko, en [-84,-16] : il faut avoir fini la quête « Perdu dans le temps ». Clef par le trousseau, ou à fabriquer."],
    succes: [
      "Succès du donjon : Statue, Dernier, Duo (40 tours), Compagnon (à 4 au moins, avec Flamme, Goutte, Nuage, Feuille ou Ténèbre), Spécial « Lunatique » (chaque ennemi achevé en Nouvelle Lune ou en Pleine Lune, sans jamais frapper la Lunorbe pour accélérer le cycle).",
    ],
    avertissements: ["Guides de 2019 ; la 3.7 a changé les effets de la Nouvelle et de la Pleine Lune : à confirmer en jeu."],
  },
  {
    slug: "barberyl-clochecuivre", donjon: "Bastion des Marteaux-Aigris", niveau: 190, zone: "Archipel de Valonia", position: "[32,-64]", dpln: `${DPLN}bastion-des-marteaux-aigris.html`, statut: "brouillon",
    aSavoir: [
      "Nimpatience : chaque fois qu'un Marteau-Aigri touche un de vos persos, sa Nimpatience monte (2 fois par tour au plus, 5 niveaux), et elle ne redescend jamais.",
      "Chaque niveau : +20 % dmg finaux pour Barbéryl, et des bonus pour ses monstres. Niveau III : un sort spécial utilisable 1 fois. Niveau V : une version plus forte, à chaque tour.",
      "Perso qui frappe Barbéryl : marqué Clochecuivre 1 tour. Au début de son tour, il échange sa place avec chaque perso marqué et lui retire 100 PM pendant 1 tour. Pesanteur ou Indéplaçable : rien ne se passe.",
    ],
    acces: ["Dans les Galeries d'Ereboria, sur l'archipel de Valonia (bateau en [36,-76]). Clef par le trousseau, ou à fabriquer."],
    succes: ["Succès du donjon : Versatile, Dernier, Duo (20 tours), Compagnon (à 4 au moins, avec Haku, Manitou Zoth, Karotz, Grouillot ou Phong Huss), Spécial « Antioxydant » (aucun ennemi ne doit atteindre la Nimpatience V)."],
    avertissements: ["Guides de 2022, avant Dofus 3 ; la 3.1 a réduit ses PA (20) et la durée du retrait de PM : à confirmer en jeu."],
  },
  {
    slug: "bworker", donjon: "Grotte du Bworker", niveau: 180, zone: "Landes de Sidimote", position: "[-15,14]", dpln: `${DPLN}grotte-du-bworker.html`, statut: "relu",
    aSavoir: [
      "Il frappe au CAC uniquement.",
      "Sanction Bwork : dmg Neutre égaux à 30 % de ses PV actuels. Correction Bwork : 30 % de ses PV manquants. Chacun se lance 1 tour sur 2.",
      "Cybwork : encaisse les coups à la place de ses alliés proches et les protège avec un bouclier.",
      "Mama Bwork : soigne ses alliés et peut rendre toute sa vie à un monstre, qui devient insoignable 3 tours.",
    ],
    acces: [
      "À Gisgoul, dans les Landes de Sidimote. Le zaap le plus proche est celui de la Route des Roulottes, en [-25,12].",
      "Clef par le trousseau, ou à fabriquer. 5 salles, boss compris.",
    ],
    mecaniques: [
      "Fauchoir : il frappe et repousse de 2 cases.",
      "Bworks élémentaires : chacun invoque une Flammèche, qui explose d'autant plus fort que son Bwork a de vie.",
    ],
    succes: [
      "Succès du donjon : Hardi, Blitzkrieg, Duo (15 tours) et Spécial « Baston équitable » (aucun retrait de PA, PM ou PO sur les monstres, aucune tentative de les déplacer).",
      "Hardi : prévoyez de la protection et du soin, il frappe très fort au contact.",
      "Baston équitable : sans retrait ni poussée, impossible de le garder à distance. Bloquez-le avec des invocations ou un personnage solide, ou tuez-le très vite.",
    ],
    avertissements: ["Sorts d'après les données du jeu ; le reste vient de guides d'avant Dofus 3 : à confirmer en jeu."],
  },
  {
    slug: "ougah", donjon: "Temple du Grand Ougah", niveau: 180, zone: "Landes de Sidimote", position: "[-9,29]", dpln: `${DPLN}temple-du-grand-ougah.html`, statut: "relu",
    aSavoir: [
      "Spore Hanchambre, dès le 2e tour : chaque coup subi, retrait de PA ou retrait de PM le soigne d'environ 5 000 PV. Frappé, il gagne aussi +50 % de critique pendant 2 tours.",
      "Bizarrerie : quand le perso visé prend des dmg, les monstres en croix à 2 cases ou moins de lui gagnent +300 puissance.",
      "Sirop Spore : poison, dmg Neutre en fin de tour pour chaque PA utilisé.",
      "Il invoque un monstre de la caverne à chaque tour (Les Coprins d'abord).",
    ],
    acces: [
      "Dans la Caverne des Fungus, en [-9,29]. Le zaap des Katrepat et la diligence en [-12,29] sont les plus proches.",
      "Clef par le trousseau, ou à fabriquer.",
      "Deux salles séparent l'équipe en deux groupes : venez à 4 au moins.",
    ],
    mecaniques: [
      "Opiniâtreté : de lourds dommages Feu et Terre en zone, avec un vol de vie Air et un malus de résistance Air.",
    ],
    succes: [
      "Succès du donjon : Collant, Dernier, Duo (15 tours), Compagnon (à 4 au moins, avec Kloug, Klüme, Grizou ou Laikteur) et Spécial « Mycologie » (ne pas finir son tour en ligne ou en diagonale d'un monstre).",
      "Dernier : tuez ses invocations au fur et à mesure.",
      "Collant : collez-vous à vos invocations plutôt qu'à vos personnages, ses attaques frappent en zone.",
    ],
    avertissements: [
      "Sorts d'après les données du jeu ; le reste vient de guides d'avant Dofus 3.",
    ],
  },
  {
    slug: "roi-nidas", donjon: "Palais du roi Nidas", niveau: 200, zone: "Enutrosor", position: "[-5,-5]", dpln: `${DPLN}palais-du-roi-nidas.html`, statut: "brouillon",
    tue: [
      "Lévitrof : il marque un perso avec Reflets placides. Si ce perso n'est pas le 1er à le frapper, il est OS au tour suivant du Lévitrof.",
      "Piloztère : OS des invocations.",
    ],
    aSavoir: [
      "Au 1er tour, il invoque la Boubourse, peu dangereuse. Tuée, elle rejoint votre équipe et donne du bouclier ; si un monstre la tue, elle repasse chez eux. Elle OS les invocations à son CAC au début de son tour.",
      "Mon précieux, dès le T3 puis tous les 2 tours : le Roi échange sa place avec la Boubourse, jusqu'à 10 cases.",
      "Paspartou : rend invulnérables les monstres à son CAC.",
      "Attrape-Mutin : vous attire de 6 cases. Confusion : raccourcit de 2 tours la durée de vos effets.",
    ],
    acces: [
      "Dans la Retraite des Éternels, au nord d'Enutrosor. On entre dans la dimension par un portail, à trouver par une chasse au portail. Pas de téléportation dans la dimension.",
      "Le trousseau ne marche pas : la clef se fabrique. Ses poils de barbe d'Enutrofor s'échangent contre de l'Orichor à l'entrée de la dimension.",
      "Une seule salle : 5 vagues de monstres, une tous les 5 tours. Si vous videz une vague avant, la suivante arrive aussitôt.",
    ],
    mecaniques: [
      "Piloztère : le frapper de près donne du bouclier autour de lui.",
      "Barbétoal : ses dommages augmentent à chaque attaque dans le même tour.",
    ],
    succes: [
      "Succès du donjon : Premier (le Roi achevé en premier), Statue, Trio (80 tours), Compagnon (à 4 au moins, avec Rapiat, Rapine, Ougicle ou Hulkrap) et Spécial « Pingrerie » (frapper seulement en ligne ou en diagonale de sa cible).",
      "Statue : prenez un personnage qui replace les autres, et de la portée pour gérer le Lévitrof.",
      "Trio : profitez des boucliers de la Boubourse.",
    ],
    avertissements: ["Mon précieux d'après les données du jeu. Boubourse : peu dangereuse, et dans votre équipe une fois tuée, c'est vérifié ; son bouclier, son retour chez les monstres et les invocations qu'elle tue datent d'avant Dofus 3 : à confirmer en jeu."],
  },
  {
    slug: "roi-imagami", donjon: "Mémoire d'Orukam", niveau: 200, zone: "Wukin et Wukang", position: "[-3,-1]", dpln: `${DPLN}memoire-d-orukam.html`, statut: "brouillon",
    vulnerable: [
      "À 75 %, 50 % et 25 % de ses PV : Lotus, invulnérable et enraciné 5 tours. Il regagne de la vie à chaque tour, jusqu'au max.",
      "Pour l'en sortir plus tôt, la Reine doit mourir : lui faire lancer Extinction du Wukin, qui l'OS, quand l'équipe est prête à frapper le Roi. Si les monstres la tuent, il sort aussi du Lotus.",
    ],
    aSavoir: [
      "À chaque Lotus, il invoque la Reine Amirukam, d'encre, dans votre camp, près du perso le plus proche de lui. Ce joueur la contrôle jusqu'à la fin du Lotus ; en sortant, le Roi l'OS.",
      "La Reine frappe très fort : 3 500 à 5 000 dmg par coup, de 2 à 11 cases, 4 coups par tour au plus à 4, un seul par monstre.",
      "Monstres : environ 18 000 PV. Sous 10 % de PV, Lotus 4 tours : invulnérable, il invoque son double d'encre (environ 5 000 PV). Double pas tué avant le 4e tour : le monstre se relève.",
    ],
    acces: [
      "Dans le Royaume d'Encre, en [-3,-1]. Le plus rapide : le zaap du village de Pandala, puis le temple du Wukin et du Wukang, après avoir parlé à Daoh.",
      "Le trousseau ne marche pas : la clef se fabrique, avec des ressources des monstres de la zone.",
      "Combat à vagues. Pour le lancer, parlez à la Reine Amirukam au fond de la salle d'accueil.",
    ],
    mecaniques: [
      "Quand il passe en Lotus, il donne du bouclier à ses monstres et à la Reine.",
      "À chaque Lotus, un glyphe carré entoure le Roi : 3 cases au premier seuil, 2 au deuxième, 1 au troisième. Quand il en sort, les monstres d'encre restés dedans meurent. Votre équipe ne risque rien.",
    ],
    succes: [
      "Succès du donjon : Hardi, Trio (80 tours), Mains propres (achever les monstres par poison, poussée, glyphes, pièges, invocations…) et Spécial « Régence d'encre » (un de vos personnages achève la Reine avant que le Roi ne sorte du Lotus).",
      "Régence d'encre : Extinction du Wukin fait l'affaire.",
      "Mains propres : la Reine est une invocation, laissez-la achever les monstres.",
    ],
    avertissements: [
      "Seuils du Lotus, délai pour tuer le double d'un monstre et effet du glyphe sur les monstres : pas encore vérifiés en jeu.",
    ],
  },
  {
    slug: "reine-amirukam", donjon: "Souvenir d'Imagiro", niveau: 200, zone: "Wukin et Wukang", position: "[2,0]", dpln: `${DPLN}souvenir-d-imagiro.html`, statut: "brouillon",
    vulnerable: [
      "À 75 %, 50 % et 25 % de ses PV : Lotus, invulnérable et enracinée 5 tours. Elle regagne de la vie à chaque tour, jusqu'au max.",
      "Pour l'en sortir plus tôt, le Roi doit mourir : lui faire lancer Extinction du Wukang, qui l'OS, quand l'équipe est prête à frapper la Reine. Si les monstres le tuent, elle sort aussi du Lotus.",
    ],
    aSavoir: [
      "À chaque Lotus, elle invoque le Roi Imagami, de papier, dans votre camp, près du perso le plus proche d'elle. Ce joueur le contrôle jusqu'à la fin du Lotus ; en sortant, la Reine l'OS.",
      "Le Roi frappe très fort : 3 500 à 5 000 dmg par coup, de 1 à 4 cases, 4 coups par tour au plus à 4, un seul par monstre.",
      "Toner Deubraiste : poison Eau qui augmente aussi les dmg que vous subissez, cumulable.",
      "Monstres : environ 18 000 PV. Sous 10 % de PV, Lotus 4 tours : invulnérable, il invoque son double de papier (environ 5 000 PV). Double pas tué avant le 4e tour : le monstre se relève.",
    ],
    acces: [
      "Dans le Royaume de Papier, en [2,0]. Le plus rapide : le zaap du village de Pandala, puis le temple du Wukin et du Wukang, après avoir parlé à Daoh.",
      "Le trousseau ne marche pas : la clef se fabrique, avec des ressources des monstres de la zone.",
      "Combat à vagues. Pour le lancer, parlez à la Reine Amirukam au fond de la salle d'accueil.",
    ],
    mecaniques: [
      "Quand elle passe en Lotus, elle donne du bouclier à ses monstres et au Roi.",
      "À chaque Lotus, un glyphe carré entoure la Reine : 3 cases au premier seuil, 2 au deuxième, 1 au troisième. Quand elle en sort, les monstres de papier restés dedans meurent. Votre équipe ne risque rien.",
    ],
    succes: [
      "Succès du donjon : Prudent, Trio (80 tours), Mains propres, Compagnon (à 4 au moins, avec Mirh, Rekto Topi, Traçon ou Logram) et Spécial « Régence de papier » (un de vos personnages achève le Roi avant que la Reine ne sorte du Lotus).",
      "Régence de papier : Extinction du Wukang fait l'affaire.",
      "Prudent : les monstres en Lotus ne bougent plus, ne finissez pas votre tour à leur contact.",
    ],
    avertissements: [
      "Seuils du Lotus, délai pour tuer le double d'un monstre et effet du glyphe sur les monstres : pas encore vérifiés en jeu.",
    ],
  },
];

const simple = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Guide d'un donjon, retrouvé par le nom du donjon ou par celui de son boss (les orthographes varient d'une source à l'autre). */
export function guideDuDonjon(donjon?: string, boss?: string): GuideBoss | undefined {
  return GUIDES_BOSS.find((g) => (!!donjon && simple(g.donjon) === simple(donjon)) || (!!boss && g.slug === simple(boss)));
}

/** Adresse qui ouvre directement la fiche du boss dans Donjons > Guides. */
export const lienGuide = (g: GuideBoss) => `/donjons?onglet=guides&boss=${g.slug}`;
