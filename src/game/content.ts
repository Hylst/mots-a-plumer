export type AmbienceId = "campagne" | "maison" | "mer" | "pluie";

export interface Theme {
  id: string;
  title: string;
  intro: string;
  accent: string;
  illustration: string;
  ambience: AmbienceId;
  words: string[];
  definitions: Record<string, string>;
}

export const THEMES: Theme[] = [
  {
    id: "potager",
    title: "Le potager",
    intro: "Des légumes frais poussent dans la terre du potager, prêts à être ramassés.",
    accent: "#47653c",
    illustration: "themes/potager.webp",
    ambience: "campagne",
    words: ["RADIS", "CAROTTE", "SALADE", "TOMATE", "OIGNON", "EPINARD", "POIVRON", "COURGE", "NAVET", "PIMENT"],
    definitions: {
      RADIS: "Légume croquant, rose ou blanc, qui pousse vite.",
      CAROTTE: "Légume orange et croquant, aimé des lapins.",
      SALADE: "Feuilles vertes croquantes que l'on mange crues.",
      TOMATE: "Fruit rouge et juteux que l'on met souvent dans la salade.",
      OIGNON: "Bulbe blanc ou jaune qui fait parfois pleurer.",
      EPINARD: "Légume à feuilles vertes riche en fer.",
      POIVRON: "Légume coloré en forme de cloche, doux ou piquant.",
      COURGE: "Gros légume d'automne à la chair orange.",
      NAVET: "Légume rond blanc et violet, au goût un peu doux.",
      PIMENT: "Petit fruit rouge très piquant qui réchauffe les plats.",
    },
  },
  {
    id: "poulailler",
    title: "Le poulailler",
    intro: "Dans la basse-cour, les volailles caquettent et picorent tout autour de la ferme.",
    accent: "#8a531c",
    illustration: "themes/poulailler.webp",
    ambience: "campagne",
    words: ["POULE", "COQ", "CANARD", "OIE", "PIGEON", "OEUF", "POUSSIN", "DINDON", "GRAIN", "PLUME"],
    definitions: {
      POULE: "Oiseau de la ferme qui pond des œufs et caquette.",
      COQ: "Mâle de la poule qui chante très tôt le matin.",
      CANARD: "Oiseau d'eau au bec plat qui cancane.",
      OIE: "Grand oiseau blanc au long cou, vivant près de l'eau.",
      PIGEON: "Oiseau gris qui roucoule sur les toits.",
      OEUF: "Coquille pondue par la poule, souvent blanche ou brune.",
      POUSSIN: "Petit de la poule tout juste sorti de l'œuf.",
      DINDON: "Grand oiseau de la ferme qui glougloute.",
      GRAIN: "Petite graine donnée aux volailles pour les nourrir.",
      PLUME: "Pièce légère qui couvre le corps des oiseaux.",
    },
  },
  {
    id: "brocante",
    title: "La brocante",
    intro: "Des objets anciens posés sur les étals racontent chacun une petite histoire.",
    accent: "#8a4638",
    illustration: "themes/brocante.webp",
    ambience: "maison",
    words: ["MONTRE", "LAMPE", "CHAISE", "MIROIR", "LIVRE", "TABLE", "ARMOIRE", "CADRE", "BOUGIE", "CLE"],
    definitions: {
      MONTRE: "Petit objet rond porté au poignet qui donne l'heure.",
      LAMPE: "Objet qui éclaire une pièce ou une table.",
      CHAISE: "Siège en bois avec un dossier pour s'asseoir.",
      MIROIR: "Verre qui reflète votre visage.",
      LIVRE: "Pages reliées qui racontent une histoire.",
      TABLE: "Meuble plat posé sur des pieds pour manger ou écrire.",
      ARMOIRE: "Grand meuble avec des portes pour ranger les vêtements.",
      CADRE: "Bordure qui entoure un tableau ou une photo.",
      BOUGIE: "Bâton de cire qui brûle avec une petite flamme.",
      CLE: "Petit objet de métal qui ouvre une serrure.",
    },
  },
  {
    id: "bord-de-mer",
    title: "Le bord de mer",
    intro: "Le vent marin souffle sur la plage et fait danser les vagues.",
    accent: "#2f6f78",
    illustration: "themes/bord-de-mer.webp",
    ambience: "mer",
    words: ["PLAGE", "VAGUE", "MOUETTE", "SABLE", "PHARE", "BATEAU", "ECUME", "MAREE", "CRABE", "VOILE"],
    definitions: {
      PLAGE: "Bande de sable ou de galets au bord de la mer.",
      VAGUE: "Mouvement de la mer qui roule vers la plage.",
      MOUETTE: "Oiseau blanc et gris qui vole près de la mer.",
      SABLE: "Grains fins et dorés qui couvrent la plage.",
      PHARE: "Grande tour avec une lumière pour guider les bateaux.",
      BATEAU: "Navire qui flotte et navigue sur l'eau.",
      ECUME: "Mousse blanche qui se forme sur les vagues.",
      MAREE: "Mouvement de la mer qui monte et descend.",
      CRABE: "Animal à pinces qui marche de côté sur le sable.",
      VOILE: "Grande toile qui attrape le vent pour faire avancer le bateau.",
    },
  },
  {
    id: "foret",
    title: "La forêt",
    intro: "Sous les grands arbres, les animaux se cachent et les feuilles bruissent.",
    accent: "#2f5d34",
    illustration: "themes/foret.webp",
    ambience: "campagne",
    words: ["SAPIN", "RENARD", "CHENE", "SOURCE", "OISEAU", "FEUILLE", "LOUP", "BICHE", "GLAND", "SENTIER"],
    definitions: {
      SAPIN: "Grand arbre à aiguilles vertes et en forme de cône.",
      RENARD: "Animal roux à la longue queue touffue.",
      CHENE: "Grand arbre robuste aux feuilles découpées.",
      SOURCE: "Eau qui jaillit de la terre et commence un ruisseau.",
      OISEAU: "Animal à plumes qui chante et vole dans les arbres.",
      FEUILLE: "Partie verte d'une plante qui pousse sur une branche.",
      LOUP: "Animal gris qui vit en meute et hurle la nuit.",
      BICHE: "Femelle du cerf, sans bois sur la tête.",
      GLAND: "Fruit du chêne que les écureuils adorent.",
      SENTIER: "Petit chemin étroit qui traverse la forêt.",
    },
  },
  {
    id: "cuisine",
    title: "La cuisine",
    intro: "Autour du four, les ingrédients se mélangent pour préparer de bons plats.",
    accent: "#a8452f",
    illustration: "themes/cuisine.webp",
    ambience: "maison",
    words: ["CUISINE", "FOUR", "POELE", "LOUCHE", "BEURRE", "SUCRE", "RECETTE", "COUTEAU", "EPICE", "FARINE"],
    definitions: {
      CUISINE: "Pièce de la maison où l'on prépare les repas.",
      FOUR: "Appareil qui chauffe pour cuire gâteaux et plats.",
      POELE: "Ustensile plat à longue queue pour faire revenir les aliments.",
      LOUCHE: "Grande cuillère pour servir la soupe.",
      BEURRE: "Matière grasse jaune fabriquée avec le lait.",
      SUCRE: "Poudre blanche au goût doux qui adoucit les desserts.",
      RECETTE: "Liste des ingrédients et des étapes pour préparer un plat.",
      COUTEAU: "Outil avec une lame pour couper les aliments.",
      EPICE: "Plante odorante qui donne du goût aux plats.",
      FARINE: "Poudre blanche obtenue en broyant le blé.",
    },
  },
  {
    id: "grenier",
    title: "Le grenier",
    intro: "Sous le toit, de vieilles affaires attendent dans la poussière et la lumière.",
    accent: "#74552f",
    illustration: "themes/grenier.webp",
    ambience: "maison",
    words: ["GRENIER", "MALLE", "PHOTO", "CARTON", "LAMPE", "HORLOGE", "JOUET", "VALISE", "LETTRE", "CADRE"],
    definitions: {
      GRENIER: "Pièce sous le toit où l'on range de vieux objets.",
      MALLE: "Grande boîte en bois ou en toile pour voyager.",
      PHOTO: "Image prise avec un appareil pour garder un souvenir.",
      CARTON: "Boîte en papier épais pour ranger des affaires.",
      LAMPE: "Objet qui éclaire le grenier quand il fait sombre.",
      HORLOGE: "Appareil muni de deux aiguilles qui indique l'heure.",
      JOUET: "Objet avec lequel les enfants s'amusent.",
      VALISE: "Bagage rectangulaire avec une poignée pour partir en voyage.",
      LETTRE: "Feuille de papier écrite envoyée à quelqu'un.",
      CADRE: "Bordure en bois ou en métal qui entoure un portrait.",
    },
  },
  {
    id: "montagne",
    title: "La montagne",
    intro: "Les sommets enneigés dominent les alpages et les chalets de bois.",
    accent: "#485a78",
    illustration: "themes/montagne.webp",
    ambience: "campagne",
    words: ["SOMMET", "NEIGE", "REFUGE", "CHALET", "CHEVRE", "GLACE", "ROCHE", "PRAIRIE", "VALLON", "LAC"],
    definitions: {
      SOMMET: "Point le plus haut d'une montagne.",
      NEIGE: "Flocons blancs et froids qui recouvrent la montagne.",
      REFUGE: "Petite maison où les randonneurs s'abritent en altitude.",
      CHALET: "Maison de montagne en bois avec un toit penché.",
      CHEVRE: "Animal grimpeur à cornes qui vit dans les montagnes.",
      GLACE: "Eau gelée et dure, ou dessert froid sucré.",
      ROCHE: "Pierre dure qui forme la montagne.",
      PRAIRIE: "Grande étendue d'herbe verte en montagne.",
      VALLON: "Vallée étroite entre deux montagnes.",
      LAC: "Grande étendue d'eau calme entourée de terres.",
    },
  },
  {
    id: "marche",
    title: "Le marché",
    intro: "Sur la place, les étals débordent de fruits, de légumes et de bonnes odeurs.",
    accent: "#7d530f",
    illustration: "themes/marche.webp",
    ambience: "campagne",
    words: ["MARCHE", "FROMAGE", "POMME", "PAIN", "FLEUR", "PANIER", "LEGUME", "POTIRON", "MIEL", "COMPOTE"],
    definitions: {
      MARCHE: "Lieu où l'on achète des produits sur des étals.",
      FROMAGE: "Aliment fabriqué avec du lait, doux ou fort.",
      POMME: "Fruit rond et sucré, rouge, jaune ou vert.",
      PAIN: "Aliment fait de farine et d'eau, cuit au four.",
      FLEUR: "Partie colorée et parfumée d'une plante.",
      PANIER: "Corbeille avec une anse pour porter les courses.",
      LEGUME: "Aliment végétal que l'on mange avec les repas.",
      POTIRON: "Gros légume orange et sucré, cousin de la citrouille.",
      MIEL: "Produit sucré et doré fabriqué par les abeilles.",
      COMPOTE: "Dessert fait de fruits cuits et écrasés.",
    },
  },
  {
    id: "pluie",
    title: "La pluie",
    intro: "Quand le ciel devient gris, les gouttes tombent et les flaques se forment.",
    accent: "#3d5b86",
    illustration: "themes/pluie.webp",
    ambience: "pluie",
    words: ["PLUIE", "NUAGE", "ORAGE", "FLAQUE", "MANTEAU", "BOTTES", "AVERSE", "GRELE", "TEMPETE", "CAPUCHE"],
    definitions: {
      PLUIE: "Gouttes d'eau qui tombent des nuages.",
      NUAGE: "Amas de gouttelettes dans le ciel.",
      ORAGE: "Perturbation avec éclairs, tonnerre et forte pluie.",
      FLAQUE: "Petite étendue d'eau sur le sol après la pluie.",
      MANTEAU: "Vêtement chaud que l'on enfile pour sortir.",
      BOTTES: "Chaussures qui montent aux jambes pour marcher dans l'eau.",
      AVERSE: "Pluie soudaine et forte qui ne dure pas longtemps.",
      GRELE: "Petits grains de glace qui tombent avec la pluie.",
      TEMPETE: "Vent très fort accompagné de pluie ou de neige.",
      CAPUCHE: "Capuchon attaché à un manteau pour protéger la tête.",
    },
  },
  {
    id: "verger",
    title: "Le verger",
    intro: "Dans le verger, les arbres fruitiers offrent leurs fruits au fil des saisons.",
    accent: "#963b4c",
    illustration: "themes/verger.webp",
    ambience: "campagne",
    words: ["POMME", "POIRE", "CERISE", "PRUNE", "FRAISE", "MELON", "RAISIN", "PECHE", "ABRICOT", "KIWI"],
    definitions: {
      POMME: "Fruit du pommier, rond, sucré et croquant.",
      POIRE: "Fruit du poirier, en forme de goutte et juteux.",
      CERISE: "Petit fruit rouge et sucré avec un noyau.",
      PRUNE: "Fruit violet ou jaune, sucré, avec un gros noyau.",
      FRAISE: "Petit fruit rouge parfumé couvert de graines.",
      MELON: "Gros fruit rond à la peau brodée et à la chair orange.",
      RAISIN: "Grappes de petits fruits ronds qui poussent sur la vigne.",
      PECHE: "Fruit rond et velouté, jaune et rose, très juteux.",
      ABRICOT: "Petit fruit orange et sucré du début de l'été.",
      KIWI: "Petit fruit brun velu à la chair verte.",
    },
  },
  {
    id: "musique",
    title: "La musique",
    intro: "Des instruments résonnent dans la salle et laissent éclore de belles mélodies.",
    accent: "#653b7a",
    illustration: "themes/musique.webp",
    ambience: "maison",
    words: ["VIOLON", "GUITARE", "PIANO", "FLUTE", "TAMBOUR", "NOTE", "ACCORD", "SCENE", "CHANSON", "CONCERT"],
    definitions: {
      VIOLON: "Instrument à cordes que l'on frotte avec un archet.",
      GUITARE: "Instrument à cordes que l'on pince ou que l'on gratte.",
      PIANO: "Grand instrument à touches noires et blanches.",
      FLUTE: "Instrument à vent en forme de long tube percé.",
      TAMBOUR: "Instrument que l'on frappe pour marquer le rythme.",
      NOTE: "Petit signe placé sur une portée pour écrire un son.",
      ACCORD: "Plusieurs notes jouées en même temps.",
      SCENE: "Estrade où se produisent les musiciens devant le public.",
      CHANSON: "Morceau de musique avec des paroles à chanter.",
      CONCERT: "Représentation musicale donnée devant un public.",
    },
  },
];

export function definitionOf(theme: Theme, word: string): string {
  return theme.definitions[word] ?? "";
}

const BASE_URL = (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL;
const BASE_PATH = (BASE_URL || "/mots-a-plumer/").replace(/\/+$/, "");

export function assetUrl(path: string): string {
  const clean = path.replace(/^\/+/, "");
  return clean ? `${BASE_PATH}/${clean}` : `${BASE_PATH}/`;
}

export function illustrationUrl(theme: Theme): string {
  return assetUrl(theme.illustration);
}

export function illustrationThumbUrl(theme: Theme): string {
  return assetUrl(theme.illustration.replace(/^themes\//, "themes/thumbs/"));
}
