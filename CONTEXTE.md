# Contexte du projet (à lire en début de session)

Site de la guilde Dofus « Les boulets du Krosmoz » : React + TypeScript + Vite, Supabase, Vercel (guilde-nine.vercel.app),
dépôt les-boulets-du-krosmoz/guilde. Site public, connexion réservée aux membres de la guilde.

## Règles et décisions
- Textes en français, dans nos mots. Jamais de reprise du contenu de Dofus pour les Noobs (leurs guides interdisent toute
  reproduction ou modification) : on peut s'en servir pour vérifier des faits et mettre un lien « Guide détaillé ».
- Sources de mécaniques : JeuxOnline, Gamosaurus, Millenium, et surtout les membres de la guilde. next-stage.fr est jugé
  peu fiable (guides apparemment générés) : ne plus l'utiliser.
- Icônes redessinées en vectoriel plutôt qu'agrandies (kamas, Donjon/Quête). Images du jeu hébergées par le site.
- Quêtes d'alignement numérotées comme en jeu ; l'ordre de l'Œil de Brâkmar s'appelle « Œil Putride ».
- Seul l'organisateur modifie une recherche de groupe ; les officiers peuvent la supprimer.
- Ressources de quêtes : plus affichées (DPLN plus fiable). Les données res() et la table ressources_cochees sont
  conservées mais inutilisées ; ne pas supprimer la table sans accord.
- Combats tactiques : pas de notion de classe (personnage généralement transformé). Le champ `transformation` le dit
  combat par combat. Fiches dans src/data/combatsTactiques.ts, ouvertes par le bouton « Strat » de l'étiquette
  « Tactique solo » (rien n'est ajouté dans l'étape quand il n'y a pas de fiche).
- Statistiques de visite (migration 027, src/lib/visites.ts, page /statistiques réservée aux officiers) : table visites
  (jour, cible, vues), aucun identifiant de membre, validé avec la guilde. Écriture uniquement par la fonction
  compter_visite (+1), lecture par statistiques_visites (officiers). Cibles : page:/chemin?onglet|cat|dofus (identifiants
  de personnage, métier, ordre retirés), boss:<slug>, strat:<quête>:<adversaire>, outil:memoire (à la première marque).
  Une ouverture par cible, par jour et par chargement du site ; rien n'est compté en local (npm run dev).
  Case « Compter mes visites » (page Statistiques) = colonne membres.hors_statistiques, vérifiée par compter_visite
  (et par le site, qui n'envoie alors rien). Valable sur tous les appareils ; le passé compté ne se retire pas.
  Renommer un slug ou un adversaire coupe son historique (l'ancienne clé s'affiche brute dans la page).
- Archive livrée en deux parties : le site (léger) et public/icones/objets (images d'équipements, à part).
- Série sans succès du jeu qui la regroupe (Argenté Scintillant) : liste de quêtes dans LISTES
  (scripts/generer-quetes-dofus.py). Leurs conditions « succès » et « objet » deviennent des prérequis. IDS_FIXES garde
  l'identifiant déjà coché d'une quête suivie ailleurs (dql-2051, « Le silence est d'Aure », aussi dans les quêtes liées).
- Combat tactique d'une quête non suivie, demandée en prérequis : prérequis « succes » avec `tactique` (TACTIQUES_SUCCES
  dans le script), fiche rattachée à l'étape qui porte ce prérequis, `nomQuete` = la vraie quête (ex. Malédiction de Crâ,
  « Le destin de Kalisthe », sur asc-2048).
- Outil du combat Malédiction de Crâ : règles dans src/lib/cheminsCra.ts, lues dans les données 3.7 (monstre 4614,
  sorts 7205, 7208/7210 échange, 7267 flèche, 7298/7308/7312 Œil). Carte fixe dans les données (= capture) ; en jeu, Air et
  Eau sont bien identiques, Feu/Terre pas encore vérifiés : « Corriger la carte » reste en attendant un membre qui vérifie. Vocabulaire des joueurs : colonnes
  A à H, lignes 1 à 12, ligne 0 perso, ligne 13 Œil. Échange : PO 2→+1 par lancer, 1 PV, viser un neutre n'échange rien
  mais fait bouger l'Œil. Flèche : depuis la case devant le perso, éteint tous les élémentaires reliés (8 voisins) s'ils
  touchent la ligne 12 ; +5 PV la 1re fois par élément (max 10) ; 0 PV = perdu. Œil : cycle de 8 échanges, ordre tiré
  parmi 24 (2 tirages du jeu ont un doublon : l'Œil reste sur place une fois), colonnes A-D puis E-H dans le même ordre ;
  l'outil le place d'office quand c'est sûr et signale un écart (lecture « états évalués au début du sort », à confirmer
  en jeu). Plan : chemins sans case commune (tous les ordres d'éléments essayés, Dijkstra). Conseil : 10 par échange
  restant en moins, Air/Eau d'abord, + réserve de la ligne 12 (POIDS réglés sur combats simulés : ~6/10 gagnés).
  Relevé 1 retiré (B10 dans Feu et Air). Combat en cours dans localStorage « outil-chemins-cra-partie ».
- Succès de donjon (scripts/generer-succes-donjons.py) : un succès listé par plusieurs donjons ne reste que dans celui
  qui en liste le moins (la Tempête de l'Eliocalypse reprenait les 20 succès des quatre Cavaliers, d'où lignes en double,
  total faux et donjonDuBoss qui renvoyait la Tempête). Anciennes clés d'annonce « Tempête…|boss » : donjonDeCle retombe
  sur le donjon du boss.
- Gains des quêtes journalières (src/lib/recompenses.ts) : formule du client de Dofus 2 (RoleplayManager :
  XP = niv × (100 + 2 niv)² / 20 × durée × ratio, mélange 30/70 au-dessus du niveau optimal plafonné à 1,5 × ;
  kamas = (niv² + 20 niv − 20) × ratio × durée), appliquée aux champs de Dofus 3 : à confirmer en jeu. Une récompense
  par tranche de niveau : seule celle du perso compte. Quêtes liées : compterLiees() exclut les quêtes d'un autre camp.
- Indicateurs des étapes (Quetes.tsx, indicateurs/genreCombat) : combats générés marqués origine « zone » (le monstre a
  des sous-zones dans les données) ou « quete » (il n'apparaît que pour la quête) ; solo/groupe sûrs seulement pour les
  séries écrites à la main. « fabrication » = objectif « Fabriquer » (son propre métier) ; « objet à crafter (X) » =
  objet à rapporter, craftable par X. Alignement : série du camp par défaut, autre camp en lecture seule.
- Alignement et ordres (src/lib/alignement.ts) : la fiche fait foi. Données du jeu : la quête n d'un camp demande
  exactement un alignement n − 1 et la quête n − 1, donc niveau N ⇔ quêtes 1 à N ; l'apprentissage du rang r demande un
  alignement ≥ 20 r et le rang r − 1. Ces quêtes se déduisent de la fiche au chargement (toutesLesQuetes,
  chargerQuetesFaites, chargerTerminesParmi) ; leurs cases restent écrites en base pour la date de l'activité, mais ne
  comptent plus. Les 5 quêtes annexes de Brâkmar (sans niveau requis) restent des cases. Cocher n → niveau n ; décocher
  n → n − 1, rang plafonné à niveau / 20 (l'ordre reste) ; décocher le rang 1 retire l'ordre. Neutre qui coche → rejoint
  le camp (confirmation). Changer de camp dans Mon compte → niveau 0, plus d'ordre (dans le jeu, repasser neutre fait
  perdre toute la progression). Ordre sans rang = ordre choisi mais aucun apprentissage fait. Les séries d'ordre restent
  dans les données (identifiants, Progression), mais plus en onglets dans la page Quêtes.
  Tout changement de fiche par une case est annoncé (src/lib/notificationFiche.ts) : une notification à la fois,
  remplacée sur place, qui garde la fiche d'avant le premier clic d'une série et disparaît 6 s après le dernier.
- Cases enregistrées en base (succès, quêtes, quêtes liées, onglet Quêtes de Donjons, parcours optimisé) : toujours
  par enregistrer() (src/lib/enregistrement.ts). Affichage immédiat, une requête à la fois par case ; mode « dernier »
  (la requête envoie l'état complet, le dernier clic gagne) ou « file » (changements groupés, dans l'ordre). Échec :
  notification en bas d'écran, puis rechargement de l'état réel une fois les envois finis. Indicateur
  <EtatEnregistrement /> à côté des tableaux (en cours, échec, « Modifié … » : date de la dernière case cochée relue en base
  au chargement via indiquerDerniereModification(), puis heure de chaque enregistrement ; plus l'heure d'ouverture). Ne plus mettre une erreur
  d'enregistrement dans l'état `erreur` d'une page : elle remplace toute la page.
- Lectures en base : Supabase renvoie 1 000 lignes au plus, sans erreur. Toute table qui peut dépasser (quêtes,
  succès, avis, aides) se lit avec toutesLesLignes() (src/lib/donnees.ts) : première page avec le total, les autres en
  parallèle, tri sur une clé unique. Bug trouvé ainsi : les succès cochés en dernier (au-delà de 1 000 lignes dans la
  guilde) n'étaient plus relus, donc semblaient se décocher.
- Temps de chargement (mesuré avec 150 ms de latence simulée par requête, page Quêtes : 1,26 s → 0,88 s) : session
  (membre et persos) et données de la page lus en parallèle, morceau JS de la page demandée chargé dès l'ouverture
  (App.tsx), ancêtres des quêtes gardés en cache (lib/quetes.ts). Reste incompressible : 2 allers-retours (session,
  puis données de la page) et la région du projet Supabase.
- Page Quêtes, chargement en trois temps : à l'ouverture, le perso, ses quêtes de la série affichée, la guilde, les
  souhaits et les succès ; aussitôt en arrière-plan, ses quêtes de toutes les séries (fusionnées sans écraser les
  cases touchées entre-temps : ref `touchees`) ; par série, les quêtes de la guilde (« au même stade ») et les aides,
  gardées en mémoire par préfixe. Série pas encore lue : « Chargement… » au lieu d'une liste décochée. Les cases, le
  compteur, les quêtes liées et les prérequis d'autres séries viennent des quêtes du perso.
- Mobile : une bulle d'aide cachée est en display: none (cachée en visibility, elle élargissait la page et forçait
  à dézoomer). Vérifier la largeur de page à 360 px après tout ajout d'étiquette.

## Déploiement
- Branche de préparation permanente « prepa » (décembre 2026, remplace prepa-X.Y.Z) : son adresse Vercel ne change plus,
  https://guilde-git-prepa-les-boulets-du-krosmoz.vercel.app (src/lib/environnement.ts). Lien en pied de page de la prod ;
  sur une version de test (VERCEL_ENV = preview, lu à la construction : __ENV_VERCEL__), bandeau « Version de test » et lien
  de retour. Créer la branche prepa AVANT de fusionner la 1.9.0 dans main (sinon le lien du pied de page de la prod mène
  nulle part). Après chaque mise en prod : remettre prepa au niveau de main. À régler une fois côté Kevin : adresse de la prépa
  dans Supabase > Authentication > Redirect URLs (connexion Discord), et protection des versions de test Vercel désactivée
  pour que les membres sans compte Vercel puissent l'ouvrir. Base commune avec la prod : migrations compatibles avec les deux.
- Version en préparation : 1.8.0 (changelog « À publier » à jour ; la 1.7.0 est déjà annoncée et étiquetée). Migrations 021 à 028 passées en production le 9 décembre (vérification toute à « oui »). Reste : relancer la 028 juste après la fusion dans main (elle ne fait que monter les fiches), puis la vérification.
- Fonctions Supabase : metamob, brocante-interet (noms exacts, sans extension), annoncer-sortie, synchro-membres, verifier-guilde.
- Sauvegarde : trois fichiers (public, comptes, droits). public.sql garde --no-privileges : un projet Supabase neuf
  donne tous les droits par défaut et pg_dump n'écrit que des GRANT, donc enlever le drapeau ne suffit pas (testé :
  un membre pouvait se passer officier). droits.sql retire tout à anon et authenticated puis remet les droits
  d'origine ; à lancer après public.sql (README).
- Secrets : METAMOB_API_KEY, DISCORD_WEBHOOK_BROCANTE (facultatif), SUPABASE_DB_URL et SAUVEGARDE_PHRASE (GitHub, sauvegarde).

## Chantiers en cours
- Guides de boss (src/data/guidesBoss.ts, page Donjons > Guides) : 30 fiches rédigées, à relire. Points ouverts en
  « avertissements » dans chaque fiche (Reine des Voleurs : bonbombes ; Meno : délock ; Ilyzaelle : emprise ; Dazak :
  résistances ; Protozorreur : nombre de tours ; Sylargh : second kill ; Ombre : sort Paranoïa non décrit ; les 7 boss
  THL ajoutés en novembre reposent sur des guides d'avant Dofus 3, mécaniques chiffrées à confirmer en jeu).
- Fiches Frigost du 18 novembre (tengu-givrefoux, korriandre, glourseleste, grolloum) : guides d'avant Dofus 3 croisés
  avec les données 3.7 (sorts, portées, durées). Korriandre refait en 3.6 (invulnérable, délock par la Sporakne sur un
  glyphe). Ouverts : Tengu (« même tour » à un ou deux personnages, 4 tours de vulnérabilité lus dans les données, ce qui
  fait venir la Fuji), Glourséleste (infliger des dommages de poussée tue-t-il aussi ?), Grolloum (chiffres des données).
  Corrigé d'après un joueur : Yokaï à pousser ou attirer (déjà en diagonale ne compte pas), Yokaï et Yomi transformés
  quand ils ont l'état, délock au tour du Tengu, garder ses invocations et tuer ceux de la salle ; Fongeur sans danger à
  2 cases ou moins (frappe toute la carte au-delà) ; explosion du Gobus mortelle.
- Textes du jeu : depuis la 3.7, les données décrivent la mécanique de beaucoup de boss (description d'un sort,
  ex. Cohobation de Nileza, Chambranle de Sylargh, Congère de Missiz Frizz). Fiches revues avec ces textes le
  18 novembre : Nileza, Sylargh, Missiz Frizz, Merkator, Capitaine Meno, Dantinéa. Dans ces textes, « alliés » =
  vos personnages, « ennemis » = les monstres. Encore à comparer (texte disponible) : Klime, Comte Harebourg, Tal
  Kasha, Vortex, Solar, Ilyzaelle, Reine des Voleurs, Bethel, Protozorreur, Chalœil, Anerice, Larve de Koutoulou.
  Point ouvert Meno : « augmente les dommages finaux des alliés » (vos personnages ou ses monstres ?).
- Tête de mort des guides de boss : écrire « {os} » juste après le nom du monstre qui peut tuer d'un coup
  (src/components/TeteDeMort.tsx). Posée sur Tengu, Fuji, Glourmand, Glourséleste, Gobus, Kimbo, Solar, Nileza, Dantinéa, Royalmouth, Pougnette,
  Belladone, Déchireuse, Torkélonia.
- 18 novembre, suite : Royalmouth, Mansot Royal, Obsidiantre (d'après un joueur), les 4 Cavaliers + Tempête de
  l'Eliocalypse (fiche du jeu de Guerre affichée pour la Tempête), Kabahal, Belladone, Déchireuse, Vénérable Endormi,
  Éternel Conflit, Torkélonia, Barbéryl. Sources souvent d'avant Dofus 3 : avertissements dans chaque fiche.
- Kolosso refait le 19 novembre d'après un joueur (accès par les 4 reliques, mort de Xa qui renforce tous les monstres,
  Croleur vers 1 600 en critique invisible, invocations de Xa qui meurent avec lui) et les données 3.7 (lourd, soins et
  insoignable, résurrection par Xa, bonus du Kolosso à la mort de Xa). Le 19 : reliques confirmées, Croleur dangereux
  surtout après la mort de Xa, effet de Xa (+100 dommages par coup reçu, soigne les joueurs autour), méthode du Premier
  (achever Xa puis le Croleur avant son tour). Ouverts : délock à distance, chiffre du renfort, soin de l'effet de Xa et
  succès Spécial. Bonus du Kolosso (1 PM, 200 de puissance) à la mort de Xa : confirmé.
- Kolosso et Comte Harebourg passés en « relu » le 20 novembre (points ouverts gardés en avertissement).
- Guides de boss, champs ajoutés le 19 novembre : zone (obligatoire, zone de jeu de l'entrée d'après subareas/areas,
  ex. « Frigost », « Osavora ») et nom (facultatif, nom affiché quand ce n'est pas celui du monstre de la fiche du jeu :
  « Les quatre Cavaliers »). Regroupement de la liste dans GROUPES (src/pages/Donjons.tsx) : une zone absente va dans
  « Autres zones ». Icônes des caractéristiques : public/icones/stats (3 PV, 4 PA, 5 PM, 8 à 11 Terre/Feu/Eau/Air) ;
  pas d'icône Neutre, remplacée par une pastille grise.
- Champ encart (facultatif) des guides : tableau à deux colonnes, étapes, schéma (public/guides/*.svg) et remarques,
  affiché sous les mécaniques. Premier usage : Comte Harebourg (schéma harebourg-confusion.svg, vue isométrique).
- Comte Harebourg refait le 19 novembre d'après un joueur et le texte 3.7 du sort Carillon (états Alternance / Mi-temps,
  décor qui tue l'équipe, glyphe de début de tour, invocation qui explose en cercle de 3). Paliers de confusion d'après
  le sort Comtoise (3646) : 90+ ¼ horaire, 75-89 ¼ anti-horaire, 60-74 et 45-59 ½ tour, 30-44 ¾ horaire, <30 ¾
  anti-horaire ; Pendultimatum (3643) : +¼ horaire par coup au corps à corps. Confirmé par le joueur : décor, glyphe (croix
  de 3 cases autour du Comte, posé à son tour), +¼ au corps à corps, +100 dommages. Délock : le 1er allié après le Comte
  se place en symétrie, le 2e frappe.
- Viseur du Comte (19 novembre) : src/components/ViseurHarebourg.tsx (chargé à la demande) et src/lib/viseur.ts
  (carte de 560 cases en quinconce, coordonnées logiques, rotation, ligne de vue case par case). Règle des coins,
  donnée par un joueur : une ligne qui passe pile sur un coin file en diagonale, on voit entre deux obstacles en
  diagonale. Plan de la salle : src/data/salleHarebourg.ts, relevé le 20 novembre sur une capture du combat (grille
  calée : case de 55,17 × 27,59 px, image de 800 px de large) ; 4 gros blocs, 2 petits, 7 trous, cases de départ.
  Corrigé par un joueur : 131, 133, 225, 238, 253, 266, 280, 293 et 321 sont du sol ; 222 et 377 sont hors de la salle.
  Couleurs reprises du jeu : damier #9a5a38 / #bc7856 (selon la parité de i + j), blocs #5e3018, trous blancs, neige.
  Les données du jeu ne contiennent pas les plans. Champ outil: "viseur-harebourg" dans la fiche.
- Mémo des guides de boss (23 novembre) : en haut de la fiche (src/components/MemoCombat.tsx), quatre blocs : tue (tête de
  mort), vulnerable (bouclier vert barré de rouge), aSavoir (« ! » rouge épais) et conseil (ampoule). Dès qu'une fiche a un mémo,
  le reste passe dans « Détails », replié ; les fiches sans mémo ne changent pas. Que des faits courts, avec les abréviations
  des joueurs (OS, CAC, PO, LdV, PA, PM, dmg, res ; « OS » pour toute mort d'un perso ou d'un allié) ; ni négation ni consigne (« À savoir » plutôt que « À ne pas faire » ou
  « À faire ») ; jamais un conseil qu'on peut déduire des mécaniques ou des résistances affichées (Musha : sa faiblesse est
  tirée au hasard, « venez en eau » serait faux) ; la réflexion vient du joueur. Pas de « {os} » dans « Ce qui tue » (le site
  le retire de lui-même). « Rendre vulnérable » = la strat de délock, seulement pour un boss invulnérable (même seulement à
  distance : « Vulnérable au CAC uniquement ») ou dont les résistances à 100 % et plus empêchent de le blesser (Kralamour géant,
  Kimbo, Comte Razof). invulnerable: true = invulnérable au début du combat, même partiellement : bouclier vert à gauche des PV
  (pas pour les résistances, déjà affichées ; à remplir en passant chaque fiche au mémo). Le conseil ne s'affiche que sur une
  fiche relue. Icônes sans rond, couleurs par les variables du site
  (adaptées par les modes daltoniens). « (à confirmer) » colore la ligne en orange.
  Les 50 fiches sont au mémo. Ombre, Dantinéa et Comte Razof d'après un joueur qui les a faits et les données 3.7 (encore
  « brouillon » en attendant sa validation) ; les 47 autres réorganisées sans fait nouveau : délock repris dans « Rendre
  vulnérable », stratégie retirée (sauf quelques conseils courts sur les fiches relues), avertissements remplacés par
  « (à confirmer) » quand ils portaient sur une seule ligne. À relire par un officier. Ouverts : Razof perd 20 % de résistances par invocation d'après les données, mais −35 % Air au
  tour 2 avec 6 invocations correspond à 7 (une invocation de plus comptée ?) ; Poulpée −6 de portée en ligne de vue en fin de
  tour d'après le joueur, son attaque Tourbillonement en retire 5 d'après les données. Prochaine étape : aligner les avis.
- Statut des guides de boss : « relu » (validé par un joueur qui a fait le boss, étiquette « ✓ Guide relu », plus de
  bandeau « à relire »), « brouillon », « a-rediger ». Relus le 18 novembre : Royalmouth (tuent d'un coup : celui qui lui
  inflige des dommages de poussée et celui qui en subit contre lui ; seul le Boufmouth légendaire pousse, d'après les
  données), Mansot Royal (dommages autour du soigné à chaque soin ; le vol de vie n'est pas un soin, il ne déclenche ni dommages ni délock ; la mort de ses monstres le
  renforce, celle de vos personnages reste à vérifier), Obsidiantre (8 cases
  autour de la Pougnette, explosion au 5e tour), puis Tengu, Korriandre, Glourséleste, Grolloum (points ouverts gardés
  en avertissement). Les fiches niveau 200 restent en brouillon, doutes en avertissement.
- Guides liés aux Dofus écrits le 20 novembre, en brouillon : Bworker, Ougah, Roi Nidas, Roi Imagami (Mémoire
  d'Orukam), Reine Amirukam (Souvenir d'Imagiro). Sources : sorts et textes 3.7, guides de 2015 à 2020, vérifiés par
  les pages détaillées. Vérifié par un joueur (20 et 23 novembre) : les deux donjons de Pandala marchent pareil ;
  l'invoqué frappe 3,5 à 5 k, 4 fois par tour à 4, une fois par monstre (données : 4 250 fixes) ; sa mort fait sortir
  le boss du Lotus, la fin du Lotus le tue ; le glyphe ne tue pas l'équipe ; Extinction (l'invoqué se tue) valide la
  Régence ; monstres à environ 18 000 PV, doubles à environ 5 000 ; Bworker niveau 180 (Tour du Monde corrigé) ;
  Boubourse peu dangereuse, elle soigne peu et rejoint l'équipe une fois tuée ; Ougah soigné quand on le frappe dès le
  2e tour, à désenvoûter ou attendre la fin de l'effet.
  Couleurs (Wukin = encre, Wukang = papier) : le Roi Imagami et ses monstres sont de papier, il invoque la Reine
  d'encre et ses monstres invoquent des doubles d'encre ; l'inverse chez la Reine (race 232 papier, 233 encre ;
  Extinction du Wukin = sort de la Reine, Régence d'encre = tuer la Reine). Corrigé le 23 novembre (les fiches avaient
  les couleurs inversées), confirmé par un joueur.
  Seuils 75/50/25 %, glyphe carré de 3/2/1 cases autour du boss qui tue les monstres de l'autre couleur restés dedans
  à la fin du Lotus, double à tuer avant le 4e tour du Lotus du monstre : d'après la page détaillée à jour (juin 2026),
  pas encore vérifiés en jeu. Les sorts « Rêve de … » (un par boss, ex. 6 PM et dommages doublés chez Imagami et
  Amirukam) sont les effets des Songes infinis : pas le donjon normal, retirés des fiches. Même chose pour « Aberration »
  et « Cauchemar du Bworker ».
  Ouverts : soin de Spore Hanchambre sur retrait PA/PM (données : oui), bouclier de la Boubourse et son retour chez les
  monstres (2017), entrée de l'Ougah (Tour du Monde dit [-18,28], guides [-9,29]).
  Tour du Monde : les niveaux saisis sont ceux des quêtes (les 27 correspondent aux quêtes liées du jeu). Décidé le
  23 novembre : le titre affiche le niveau du donjon (donjonDuBoss, champ niveauQuete gardé), la carte dépliée montre
  déjà la quête et son niveau dans « Quêtes liées ». Séries de boss sur mobile : niveau sous le nom, cartes de même
  hauteur (85 px) ; seuls les Blops et les Gelées Royales sont coupés (…), nom complet au survol.
  Nouveaux groupes de la liste : Landes de Sidimote, Wukin et Wukang ; Enutrosor rejoint les Dimensions divines.
- Prochains guides de boss : secondaires (Père Ver, Koumiho, Supervizœuf, Kralamoure, Papa Nowel, Kao).
- Combats tactiques : inventaire dans docs/combats-tactiques.md (245 combats classés d'après les données du jeu :
  10 confirmés dont 2 avec fiche, 124 à vérifier, 111 écartés). Les données ne marquent pas les combats tactiques :
  « monstre de quête » est un filtre, pas une preuve. Vérifier Dofus par Dofus (un guide de quêtes couvre toute la série).
- Quêtes journalières (?cat=journalieres) : src/data/quetesRepetables.ts généré par scripts/generer-quetes-repetables.py
  (repeatType 1 = jour, 2 = semaine ; Almanax et -1 exclus), avec PNJ, position et objets à apporter. Remise à zéro
  supposée à minuit (Paris) et le lundi à minuit, d'après un joueur : affichée « à confirmer » (src/components/Rebours.tsx). Les données ont aussi
  isPartyQuest (167 quêtes) : piste pour savoir quelles quêtes se font en groupe, sens à vérifier.
- Donjons > Quêtes (src/components/SuiviQuetesDonjons.tsx) : quêtes liées résolues (mêmes identifiants que les étapes
  de séries), un seul bouton par quête (à faire → en cours orange → faite verte), positionnement = table quetes_en_cours (aussi utilisée par le parcours optimisé) ;
  cocher « faite » retire le positionnement.
- Fiche avec genre « astuce » : combat ordinaire qui garde son étiquette et gagne un bouton Strat (Domakuro : Kwatimbe,
  Kaskouïs, Tanuki Durtouki, Firefoux, Maître Pandore) ; absente de l'onglet Combats tactiques. Plus d'astuce dans les noms.
- Une fiche dans combatsTactiques.ts suffit à marquer un combat tactique (étiquette « Tactique solo » + Strat), même dans
  les quêtes générées : ne pas toucher à quetesJeu.ts pour ça. « Le serment de l'ambre » (jeu de mémoire, Reine cornue)
  n'est dans aucune quête du site : sa fiche a `nomQuete` au lieu de `quete` et n'apparaît que dans l'onglet « Combats
  tactiques » de la page Quêtes (?cat=tactiques), qui liste toutes les fiches.
- Outil du Serment de l'ambre (fait ; fiche réécrite le 18 novembre, elle avait disparu de combatsTactiques.ts) : réplique de la carte, saisie à la main uniquement.
  Légende : case occupée (nature inconnue), 4 natures (couleur ou icône), case libérée. Sur la carte : les 5 positions
  où lancer le repérage, et les cases où il est inefficace (identifier la nature à la place). 32 monstres, 8 par îlot,
  4 îlots ; la Reine se déplace. Monstres placés au hasard à chaque combat. Natures : Malters (Malépik, Malbois,
  Maltrio, Malzerb). Une marque posée sur une case marquée la remplace. Fait : src/components/OutilMemoire.tsx sur la grille
  standard (560 cases). Carte corrigée par un joueur (SOL, MURS, départs J et R). Positions de repérage (5) et cases
  inefficaces (18) calculées par simulation des lignes de vue depuis l'îlot central (les monstres invisibles ne bloquent pas la vue,
  confirmé en jeu). Seule incertitude : les lignes qui frôlent un coin de bloc, signalée dans la fiche.
- Strats des combats tactiques, prochain chantier, dans cet ordre : 1) les 8 confirmés sans fiche (tous faits en novembre ; Rainikrone, Hyrkul, Crocoburio,
  Grougalorasalar et Bolgrot en brouillon, d'après les guides : Hyrkul et Crocoburio se jouent avec son propre personnage) (Dark Vlad (fait), Minogolem
  séculaire (fait, écrit d'après un joueur qui l'a passé), Esprit de Bolgrot (fait, brouillon), Furye (fait), Rainikrone, Hyrkul, Crocoburio, Grougalorasalar) et compléter les 2 Domakuro ;
  2) trier docs/combats-tactiques.md Dofus par Dofus (un guide de quêtes JeuxOnline par Dofus couvre toute la série),
  marquer les « oui » avec tactique(...) et rédiger leur fiche. Sortir au passage les astuces cachées dans des noms
  d'adversaires (Kaskouïs « les sortir de leur glyphe », Firefoux « protéger le Qilin de papier »). Mêmes règles que
  les guides de boss : nos mots, avertissement pour toute info d'une seule source ou d'avant Dofus 3.
- Le script d'import des quêtes (scripts/generer-quetes-dofus.py, quêtes reprises des données du jeu dans quetesJeu.ts)
  marque tous ses combats « groupe », sans source : 158 combats affichés « Combat de groupe » dans 17 séries. Corrigé en
  novembre : le script ne précise plus seul/groupe (étiquette « Combat »). Étiquettes : Combat de groupe, Combat solo
  (compagnon possible ou non, pas de catégorie à part), Tactique solo, Combat. Préciser seul/groupe combat par combat :
  idée d'un fichier à part (comme combatsTactiques.ts), pas encore validée.
- Liens « Guide détaillé » des 7 boss THL : page générale donjons.html de Dofus pour les Noobs, faute d'adresse exacte
  trouvée. À remplacer par l'adresse de chaque page.
- Fiche du jeu d'un boss (caractéristiques + portrait) : python3 scripts/generer-boss.py <version> slug=idMonstre
  (3.7.14.18 par défaut ; données 3.6 et 3.7 lues toutes les deux, cache par version dans /tmp/d3/<version>).
  Les 26 fiches existantes sont identiques en 3.7.
  Données du jeu 3.8.4.8 (décembre 2026) : quêtes, quêtes liées, succès des donjons, quêtes répétables, recettes,
  Brocante et avis régénérés ; caractéristiques des boss identiques à la 3.7. Points notables :
  - les donjons de la Source existent aussi en « (Aventure) » niveau 30, avec les mêmes succès : le tableau des succès
    garde la version normale (à égalité de succès, le donjon de plus haut niveau l'emporte) ; les quêtes de l'histoire
    restent liées à la version Aventure (onglet Quêtes liées, icône et boss du donjon normal) ;
  - Caverne de Nowel / Maison du Papa Nowel : le jeu a corrigé l'attribution (Papa Nowel à la Caverne, Père Fwetar à la
    Maison, les succès portent enfin le nom de leur donjon). Les cases sont rangées par identifiant de succès : rien à migrer ;
  - les 116 recettes d'alchimiste « Essence de <boss> » ont disparu du jeu ; aucun équipement retiré du catalogue ;
  - items.json 3.8 : « effectId » renommé « actionId » dans les effets (generer-objets.py lit les deux).
  - Dofus de la Source : série « source » (préfixe so-), les 9 quêtes de la catégorie La Source données à la main dans
    LISTES (aucun succès du jeu ne les regroupe) ; « Le nouveau gardien » fait créer le Dofus. Ces quêtes partagent leur
    identifiant avec l'onglet Quêtes liées des donjons (les anciens dql-25xx n'ont jamais été en production).
  - 6 Dofus tirés d'un succès du jeu (liste DOFUS du générateur) : Forgelave (fl-, 1656), Abyssal (aby-, 1498),
    Nébuleux (neb-, 1188), Cauchemar (cau-, 5162), Dofoozbz (dzb-, 8855), Dokille (dki-, 980). Aucune quête en commun avec
    une autre série ; des prérequis « externes » de Vulbis et Sylvestre pointent désormais vers des quêtes du Cauchemar.
    Kaliptus : pas de quête (finir le donjon du Skeunk, 6 à 30 PP) → carte du catalogue vers /donjons?onglet=succes&recherche=Skeunk,
    « Obtenu » si le succès ach:69 (Vaincre Skeunk) est coché. Dofawa écarté (inutile). Cacao, Dolmanax : pas suivis.
- Chargements (components/Chargements.tsx) : page entière → logo de la guilde qui reprend ses couleurs sous une vague, en
  boucle, invisible les 300 premières ms ; un bloc (carte, liste, section) → Squelette, sa forme en gris qui scintille ;
  une petite valeur (compteur, ligne d'état) → Tourniquet. Texte « Chargement… » gardé pour les lecteurs d'écran,
  animations ralenties ou coupées si le système demande moins de mouvement. Le champ de recherche de la Brocante garde son
  texte « Chargement du catalogue… » (c'est un texte d'exemple dans le champ).
- Fins au choix (alignement, générateur) : une quête de la chaîne peut se terminer par l'une de plusieurs quêtes du jeu
  selon le joueur (Brâkmar n° 55 « Un maître ès pion » → 272/273/274, reconnues par « (Qf=272|Qf=273|Qf=274) » au départ
  de la n° 56 ; n° 66 « Les documents avant tout » → 311/312, même niveau d'alignement sans Qf, lancées par le dialogue :
  310 ne rapporte pas d'XP, 311 et 312 oui). Rangées dans le champ `fins` de la quête (nom + première phrase de la
  description du jeu), plus d'entrées facultatives : Brâkmar passe de 105 à 100 étapes, comme Bonta. Les cases déjà
  cochées sur alk-311, 312, 272, 273, 274 restent en base, sans être affichées (elles ne comptaient pas).
- Filtre « aide utile » (alignement, Frigost) : chaque suite de quêtes masquées laisse une ligne « N quêtes en solo (a à b) »
  qui les déplie (état `depliees`, remis à zéro quand on recoche le filtre). Avant, elles disparaissaient sans trace et
  ne revenaient qu'en devenant l'étape en cours (signalé sur les quêtes 76-77 de l'alignement).
- Profil : images des Dofus aussi dans la liste des Dofus et la récompense de fin de série (le rond « Tous les Dofus »
  garde ses couleurs mélangées). Mobile : icône au-dessus du texte dans les cartes, .deux-colonnes en minmax(0, 1fr)
  (en 1fr, le profil débordait de l'écran en 360 px). chargerMetamob refuse une réponse sans `quetes` (sinon page blanche).
- Malédiction de Crâ : personne ne peut refaire le combat pour l'instant (déplacement de l'Œil et carte Feu/Terre non
  confirmés) ; l'outil reste tel quel, avec « Corriger la carte ».
- Images des Dofus (décembre 2026, à la demande) : icônes du jeu dans public/icones/dofus/<id>.webp (items_images_128 de
  dofusdude 3.8.4.8, rognées sur l'œuf, 96 px, 131 Ko pour 25), posées dans `image` de chaque Dofus ; remplace le « badge
  maison sans illustration Ankama » d'avant, comme les icônes des donjons et des objets ailleurs. Titre d'une série hors
  Dofus sans le nom de la catégorie (« Quêtes de Frigost », plus « Frigost : Quêtes de Frigost »). Tour du monde : plus
  de notes au-dessus de la série. Source : note « un abonnement » (condition PZ=1 des données du jeu). Mobile : jauge
  d'avancée sur toute la largeur, titre de série en 21 px sur deux lignes au plus.
- Page Quêtes, titre « Quêtes de <perso> » et choix du perso à regarder (les siens, puis toute la guilde une fois l'annuaire
  chargé) ; plus de lien « Retour à … » (ni dans l'onglet Succès des Donjons). Œufs seulement pour les Dofus.
- Page Quêtes, navigation (décembre 2026) : catalogue des séries (components/CatalogueSeries.tsx) pour les catégories à
  plusieurs séries, groupes « En cours » (commencée, pas finie ; on en suit souvent plusieurs quand une étape bloque),
  puis Primordiaux / Autres Dofus (ou les groupes de la catégorie). En-tête de série sur une ligne : ← catalogue (?vue=catalogue),
  œuf, titre avec une liste déroulante du système en transparence (changer de série sans revenir). Dernière série ouverte
  gardée par catégorie dans localStorage (quetes:derniere-serie:<cat>), sauf l'alignement (toujours le camp du perso).
  Le catalogue s'affiche sans attendre le chargement de la page (la liste des séries est fixe) ; ouvert en catalogue, la
  page lit d'emblée toutes les quêtes du perso et les intègre dès leur arrivée, sans attendre la guilde ni les succès
  (300 ms de latence simulée : cartes à 0,74 s au lieu de 1,10 s, avancées à 1,06 s au lieu de 1,40 s). Chaque carte
  affiche un indicateur de chargement en attendant. Aucune requête de plus. Pas de compteur stocké en base (deux sources de vérité, et la base ne connaît pas les séries).
  Pas d'avancée de la guilde sur les cartes (elle demanderait de tout charger à l'ouverture) : elle reste dans la vue série.
  Mobile : barre des catégories sur une ligne qui défile. La page Progression garde ses onglets de séries (à revoir).
  Depuis le 19 novembre : caractéristiques au grade 1 = combat à 4 personnages (grade 5 = 8 ; vérifié sur le Maître
  Corbac, 4 500 PV « butin 4 » / 6 600 « butin 8 »). Seuls les PV changent, sauf les résistances de XLII. Les Cavaliers
  de l'Éliocalypse ont 10 grades (deux barèmes de 5) : avant, la fiche montrait le grade 10, qui n'est pas celui à 8.
  Sans slug=id, le script retrouve les monstres par leur nom et signale les noms en double (Cavaliers : 6014/6785…).
- Icônes de caractéristiques manquantes (Brocante) : attendre les numéros donnés par le propriétaire du site.
- Idées validées sur le principe, à cadrer : niveau et hauts faits de la guilde.
