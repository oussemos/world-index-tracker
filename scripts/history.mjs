// Weight and rank of every company that was ever in the index, one value per month.
// Months outside the index are null.
export function buildHistories(snapshots) {
  const histories = new Map();
  snapshots.forEach(({ stocks }, m) => {
    for (const { id, ticker, name, sector, country, classes, weight, rank } of stocks.values()) {
      if (!histories.has(id)) {
        const empty = () => new Array(snapshots.length).fill(null);
        histories.set(id, { weights: empty(), ranks: empty() });
      }
      const history = histories.get(id);
      Object.assign(history, { ticker, name, sector, country, classes }); // the latest month wins
      history.weights[m] = Number(weight.toFixed(5));
      history.ranks[m] = rank;
    }
  });
  return histories;
}
