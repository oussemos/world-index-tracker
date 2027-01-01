// All text of the site in English and French. Values are strings or functions that build one.
// French puts a no-break space before : ; ? % and inside « ».

const STORAGE_KEY = 'language';
export const LANGUAGES = ['en', 'fr'];

const plural = (n, one, many) => (n === 1 ? one : many);

export const TEXT = {
  en: {
    asOf: (stocks, companies, date) => `MSCI World: ${stocks} stocks from ${companies} companies on ${date}`,
    language: 'Language',
    toLight: 'Switch to the white theme',
    toDark: 'Switch to the black theme',
    loadError: (reason) => `The index data could not be loaded (${reason}). Reload the page to try again.`,

    heroLabel: 'Largest company today',
    numberOne: 'Number one in the index',
    ofIndex: (weight) => `${weight} of the index`,
    firstSince: (month, previous) => `First since ${month}${previous ? `, when it overtook ${previous}` : ''}`,

    leadersTitle: 'Who has been number one',
    leadersText: 'Index weight of every company that has led the index since December 2014. The band shows the leader each month.',
    leadersChart: 'Index weight over time of each company that has been number one',
    firstIn: (held, total) => `first in ${held} of ${total} months`,

    concentrationTitle: 'How concentrated the index is',
    concentrationText: 'Share of the index held by its ten largest companies, and by all companies from the United States.',
    concentrationChart: 'Weight over time of the ten largest companies and of the United States',
    topTen: 'Top 10 companies',
    unitedStates: 'United States',
    nowAndThen: (now, before, month) => `${now}, up from ${before} in ${month}`,
    nowAndThenDown: (now, before, month) => `${now}, down from ${before} in ${month}`,

    period: 'Period to compare',
    from: 'From',
    to: 'To',
    presets: ['1 month', '3 months', '1 year', '5 years', 'All'],
    yearUntil: (year, month) => `${year}, until ${month}`,
    afterUntil: (from, to) => `After ${from}, until ${to}`,

    changesTitle: 'Joined and left',
    changesText: 'Select a bar to compare that period. MSCI reviews the index in February, May, August and November, so most changes fall there.',
    changesLabel: 'Companies joined and left per period. Use the left and right arrow keys to select a period.',
    groupBy: 'Group by',
    byYear: 'By year',
    byMonth: 'By month',
    joined: 'Joined',
    left: 'Left',
    joinedCount: 'joined',
    leftCount: 'left',
    summary: (from, to, a, b) => `${from} to ${to}: the index went from ${a.stocks} stocks (${a.companies} companies) to ${b.stocks} stocks (${b.companies} companies).`,
    none: 'None in this period.',
    showAll: (n) => `Show all ${n}`,

    company: 'Company',
    month: 'Month',
    weight: 'Weight',
    weightIn: (month) => `Weight ${month}`,
    rank: 'Rank',
    rankIn: (month) => `Rank ${month}`,
    change: 'Change',
    topTenIn: (month) => `Top 10 in ${month}`,
    notInIndex: 'not in index',
    isNew: 'new',
    leftIndex: 'left the index',
    noLongerTop: 'No longer in the top 10: ',
    moversTitle: 'Biggest weight changes',
    gained: 'Gained',
    lost: 'Lost',
    breakdownTitle: 'Weight by sector and country',
    breakdownBy: 'Break down by',
    sector: 'Sector',
    country: 'Country',

    listTitle: (month) => `All companies in ${month}`,
    search: 'Name, ticker, sector or country',
    searchLabel: 'Search companies',
    since: (month) => `Since ${month}`,
    noMatch: (query) => `No company in the index matches “${query}”.`,

    back: '← Back to the index',
    unknownStock: 'No company with this ISIN has been in the index since December 2014. ',
    lastWeight: 'Last weight',
    lastRank: 'Last rank',
    rankNumber: (n) => `#${n}`,
    ofCompanies: (n) => `of ${n} companies`,
    highestWeight: 'Highest weight',
    bestRank: 'Best rank',
    firstTime: (month) => `first in ${month}`,
    historyStart: (month) => `Already in the index in ${month}, where this history starts`,
    joinedOn: (when, weight, again) => `${again ? 'Joined again' : 'Joined'} ${when} with a weight of ${weight}`,
    leftOn: (when, weight) => `Left ${when}, last weight ${weight}`,
    inMonth: (month) => `in ${month}`,
    between: (a, b) => `between ${a} and ${b}`,
    classes: (n) => `${n} share ${plural(n, 'class', 'classes')} counted together: `,
    weightTitle: 'Weight in the index',
    weightChart: (name) => `Weight of ${name} over time`,
    rankTitle: 'Rank by weight',
    rankText: 'Number one is at the top.',
    rankChart: (name) => `Rank of ${name} over time`,
    yearsTitle: 'Year by year',

    source: 'Source: month-end holdings of the iShares Core MSCI World UCITS ETF (SWDA / EUNL), which tracks the index by holding nearly all of its stocks. It is a close stand-in for the official MSCI list, not the list itself: a few small stocks can be missing or move a little early or late, more so before mid-2017.',
    method: 'Share classes of one company, such as Alphabet A and C, are counted together. MSCI counts them separately, so its numbers of additions and deletions can differ slightly. New ISINs after a share split, renaming or change of legal seat are treated as the same company. iShares has no holdings for January to June 2017, so those changes are counted in July 2017.',
    disclaimer: 'Not affiliated with MSCI or BlackRock, and not investment advice.',
  },

  fr: {
    asOf: (stocks, companies, date) => `MSCI World : ${stocks} actions de ${companies} entreprises au ${date}`,
    language: 'Langue',
    toLight: 'Passer au thème blanc',
    toDark: 'Passer au thème noir',
    loadError: (reason) => `Impossible de charger les données de l’indice (${reason}). Rechargez la page pour réessayer.`,

    heroLabel: 'Première entreprise aujourd’hui',
    numberOne: 'Numéro un de l’indice',
    ofIndex: (weight) => `${weight} de l’indice`,
    firstSince: (month, previous) => `En tête depuis ${month}${previous ? `, devant ${previous}` : ''}`,

    leadersTitle: 'Qui a été numéro un',
    leadersText: 'Poids dans l’indice de chaque entreprise qui a été en tête depuis décembre 2014. La bande indique le numéro un de chaque mois.',
    leadersChart: 'Évolution du poids de chaque entreprise qui a été numéro un',
    firstIn: (held, total) => `en tête ${held} mois sur ${total}`,

    concentrationTitle: 'Concentration de l’indice',
    concentrationText: 'Part de l’indice détenue par les dix plus grandes entreprises, et par l’ensemble des entreprises américaines.',
    concentrationChart: 'Évolution du poids des dix plus grandes entreprises et des États-Unis',
    topTen: '10 premières entreprises',
    unitedStates: 'États-Unis',
    nowAndThen: (now, before, month) => `${now}, contre ${before} en ${month}`,
    nowAndThenDown: (now, before, month) => `${now}, contre ${before} en ${month}`,

    period: 'Période à comparer',
    from: 'De',
    to: 'À',
    presets: ['1 mois', '3 mois', '1 an', '5 ans', 'Tout'],
    yearUntil: (year, month) => `${year}, jusqu’à ${month}`,
    afterUntil: (from, to) => `Après ${from}, jusqu’à ${to}`,

    changesTitle: 'Entrées et sorties',
    changesText: 'Sélectionnez une barre pour comparer cette période. MSCI révise l’indice en février, mai, août et novembre : la plupart des changements ont lieu ces mois-là.',
    changesLabel: 'Entreprises entrées et sorties par période. Utilisez les flèches gauche et droite pour choisir une période.',
    groupBy: 'Regrouper',
    byYear: 'Par an',
    byMonth: 'Par mois',
    joined: 'Entrées',
    left: 'Sorties',
    joinedCount: 'entrées',
    leftCount: 'sorties',
    summary: (from, to, a, b) => `Du ${from} au ${to} : l’indice est passé de ${a.stocks} actions (${a.companies} entreprises) à ${b.stocks} actions (${b.companies} entreprises).`,
    none: 'Aucune sur cette période.',
    showAll: (n) => `Tout afficher (${n})`,

    company: 'Entreprise',
    month: 'Mois',
    weight: 'Poids',
    weightIn: (month) => `Poids ${month}`,
    rank: 'Rang',
    rankIn: (month) => `Rang ${month}`,
    change: 'Écart',
    topTenIn: (month) => `Top 10 en ${month}`,
    notInIndex: 'hors indice',
    isNew: 'nouveau',
    leftIndex: 'sortie de l’indice',
    noLongerTop: 'Sorties du top 10 : ',
    moversTitle: 'Plus fortes variations de poids',
    gained: 'En hausse',
    lost: 'En baisse',
    breakdownTitle: 'Poids par secteur et par pays',
    breakdownBy: 'Répartir par',
    sector: 'Secteur',
    country: 'Pays',

    listTitle: (month) => `Toutes les entreprises en ${month}`,
    search: 'Nom, symbole, secteur ou pays',
    searchLabel: 'Rechercher une entreprise',
    since: (month) => `Depuis ${month}`,
    noMatch: (query) => `Aucune entreprise de l’indice ne correspond à « ${query} ».`,

    back: '← Retour à l’indice',
    unknownStock: 'Aucune entreprise avec ce code ISIN n’a fait partie de l’indice depuis décembre 2014. ',
    lastWeight: 'Dernier poids',
    lastRank: 'Dernier rang',
    rankNumber: (n) => `n° ${n}`,
    ofCompanies: (n) => `sur ${n} entreprises`,
    highestWeight: 'Poids le plus élevé',
    bestRank: 'Meilleur rang',
    firstTime: (month) => `atteint en ${month}`,
    historyStart: (month) => `Déjà dans l’indice en ${month}, au début de cet historique`,
    joinedOn: (when, weight, again) => `${again ? 'Nouvelle entrée' : 'Entrée'} ${when} avec un poids de ${weight}`,
    leftOn: (when, weight) => `Sortie ${when}, dernier poids ${weight}`,
    inMonth: (month) => `en ${month}`,
    between: (a, b) => `entre ${a} et ${b}`,
    classes: (n) => `${n} ${plural(n, 'catégorie d’actions comptée', 'catégories d’actions comptées')} ensemble : `,
    weightTitle: 'Poids dans l’indice',
    weightChart: (name) => `Évolution du poids de ${name}`,
    rankTitle: 'Rang selon le poids',
    rankText: 'Le numéro un est en haut.',
    rankChart: (name) => `Évolution du rang de ${name}`,
    yearsTitle: 'Année par année',

    source: 'Source : positions de fin de mois de l’ETF iShares Core MSCI World UCITS (SWDA / EUNL), qui suit l’indice en détenant presque toutes ses actions. C’est une très bonne approximation de la liste officielle de MSCI, pas la liste elle-même : quelques petites valeurs peuvent manquer ou bouger un peu plus tôt ou plus tard, surtout avant mi-2017.',
    method: 'Les différentes catégories d’actions d’une même entreprise, comme Alphabet A et C, sont comptées ensemble. MSCI les compte séparément : ses nombres d’ajouts et de retraits peuvent donc différer légèrement. Un nouveau code ISIN après une division d’actions, un changement de nom ou de siège est considéré comme la même entreprise. iShares ne publie rien pour janvier à juin 2017 : ces changements sont comptés en juillet 2017.',
    disclaimer: 'Site sans lien avec MSCI ni BlackRock. Ceci n’est pas un conseil en investissement.',
  },
};

// Sector and country names as they appear in the data.
export const FRENCH_NAMES = {
  Communication: 'Communication',
  'Consumer Discretionary': 'Consommation discrétionnaire',
  'Consumer Staples': 'Consommation de base',
  Energy: 'Énergie',
  Financials: 'Finance',
  'Health Care': 'Santé',
  Industrials: 'Industrie',
  'Information Technology': 'Technologies de l’information',
  Materials: 'Matériaux',
  Other: 'Autres',
  'Real Estate': 'Immobilier',
  Utilities: 'Services publics',
  Australia: 'Australie',
  Austria: 'Autriche',
  Belgium: 'Belgique',
  Canada: 'Canada',
  Denmark: 'Danemark',
  Finland: 'Finlande',
  France: 'France',
  Germany: 'Allemagne',
  'Hong Kong': 'Hong Kong',
  Ireland: 'Irlande',
  Israel: 'Israël',
  Italy: 'Italie',
  Japan: 'Japon',
  Netherlands: 'Pays-Bas',
  'New Zealand': 'Nouvelle-Zélande',
  Norway: 'Norvège',
  Portugal: 'Portugal',
  Singapore: 'Singapour',
  Spain: 'Espagne',
  Sweden: 'Suède',
  Switzerland: 'Suisse',
  'United Kingdom': 'Royaume-Uni',
  'United States': 'États-Unis',
};

let language = 'en';
export const getLanguage = () => language;

export function setLanguage(next) {
  language = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch { /* private window: not remembered */ }
}

// The visitor's earlier choice, else the browser's language.
export function detectLanguage() {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* not available */ }
  if (LANGUAGES.includes(saved)) language = saved;
  else language = navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function t(key, ...values) {
  const text = TEXT[language][key];
  return typeof text === 'function' ? text(...values) : text;
}

// A sector or country in the current language.
export const translateName = (name) => (language === 'fr' ? FRENCH_NAMES[name] ?? name : name);
