// A company gets a new ISIN when it splits its shares, moves its legal seat or renames itself
// (Google -> Alphabet). Comparing ISINs alone would report that as one stock leaving and
// another joining. This links such ISINs to a single id.

const NOISE = /\b(INC|CORP|CORPORATION|CO|COMPANY|LTD|LIMITED|PLC|AG|SA|NV|SE|CLASS|THE|GROUP|HOLDINGS?|REIT)\b/g;

export const normaliseName = (name) =>
  name.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(NOISE, ' ').replace(/\s+/g, ' ').trim();

const sameTicker = (a, b) => a[1] !== '' && a[1] === b[1] && a[4] === b[4];
const sameName = (a, b) => normaliseName(a[2]) !== '' && normaliseName(a[2]) === normaliseName(b[2]);

// Takes the holdings of each month in order; returns { isin: id } for ISINs whose id differs.
// Known links are applied as given, even if both ISINs were once held side by side.
export function linkIsins(monthlyHoldings, knownLinks = []) {
  // Each group is one company's share class: its ISINs and the months it was held in.
  const groups = new Map();
  monthlyHoldings.forEach((holdings, m) => {
    for (const [isin] of holdings) {
      if (!groups.has(isin)) groups.set(isin, { id: isin, isins: [isin], months: new Set() });
      groups.get(isin).months.add(m);
    }
  });

  const link = (oldIsin, newIsin, known = false) => {
    const a = groups.get(oldIsin);
    const b = groups.get(newIsin);
    if (a === b) return true;
    // Held side by side at some point: two different securities after all.
    if (!known && !a.months.isDisjointFrom(b.months)) return false;
    for (const month of b.months) a.months.add(month);
    for (const isin of b.isins) { a.isins.push(isin); groups.set(isin, a); }
    return true;
  };

  for (const [oldIsin, newIsin] of knownLinks) {
    for (const isin of [oldIsin, newIsin]) if (!groups.has(isin)) throw new Error(`Known link: ${isin} was never in the index`);
    link(oldIsin, newIsin, true);
  }

  for (let m = 1; m < monthlyHoldings.length; m++) {
    const before = new Set(monthlyHoldings[m - 1].map((row) => row[0]));
    const after = new Set(monthlyHoldings[m].map((row) => row[0]));
    let gone = monthlyHoldings[m - 1].filter((row) => !after.has(row[0]));
    let fresh = monthlyHoldings[m].filter((row) => !before.has(row[0]));
    for (const same of [(a, b) => sameTicker(a, b) && sameName(a, b), sameTicker, sameName]) {
      fresh = fresh.filter((row) => {
        const match = gone.find((old) => same(old, row) && link(old[0], row[0]));
        if (match) gone = gone.filter((old) => old !== match);
        return !match;
      });
    }
  }

  const alias = {};
  for (const [isin, { id }] of groups) if (isin !== id) alias[isin] = id;
  return alias;
}

// What is left of a name without its legal form and share class. GROUP and HOLDING stay:
// SoftBank Group and SoftBank Corp are two companies.
const LEGAL_FORM = /\b(INC|CORP|CORPORATION|CO|COMPANY|LTD|LIMITED|PLC|AG|SA|NV|SE|AB|ASA|KGAA|THE)\b/g;
const SHARE_CLASS = /\b((CLASS|SERIES|SER) [A-Z]|CLASS|SERIES|SER|PREF|NON VOTING|PAR|PS|SHS|SAVING|[ABCK])\b/g;
// The same share listed in a second country, such as NEWMONT CORPORATION CDI DEF.
const SECOND_LISTING = /\b(ADR|CDI|SDR)\b.*$/;

export const companyKey = (name) =>
  name.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').replace(SECOND_LISTING, ' ').replace(SHARE_CLASS, ' ').replace(LEGAL_FORM, ' ').replace(/\s+/g, ' ').trim();

// Gives all share classes of a company held in the same month one id (Alphabet A and C).
// Takes and returns the { isin: id } map of linkIsins.
export function combineClasses(monthlyHoldings, alias) {
  const parent = new Map();
  const root = (id) => {
    while (parent.has(id)) id = parent.get(id);
    return id;
  };
  const isins = new Set();
  for (const holdings of monthlyHoldings) {
    const companies = new Map();
    for (const [isin, , name, , country] of holdings) {
      isins.add(isin);
      const id = root(alias[isin] ?? isin);
      const key = `${companyKey(name)}|${country}`;
      if (!companies.has(key)) companies.set(key, id);
      else if (root(companies.get(key)) !== id) parent.set(id, root(companies.get(key)));
    }
  }
  return Object.fromEntries([...isins].map((isin) => [isin, root(alias[isin] ?? isin)]).filter(([isin, id]) => isin !== id));
}
