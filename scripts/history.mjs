// Weight and rank of every stock that was ever in the index, one value per month.
// Months outside the index are null.
export function buildHistories(snapshots) {
  const histories = new Map();
  snapshots.forEach(({ stocks }, m) => {
    for (const { id, isin, ticker, name, sector, country, weight, rank } of stocks.values()) {
      if (!histories.has(id)) {
        const empty = () => new Array(snapshots.length).fill(null);
        histories.set(id, { weights: empty(), ranks: empty() });
      }
      const history = histories.get(id);
      Object.assign(history, { isin, ticker, name, sector, country }); // the latest month wins
      history.weights[m] = Number(weight.toFixed(5));
      history.ranks[m] = rank;
    }
  });
  return histories;
}
