const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const monthLabel = (month) => monthFormat.format(new Date(`${month}-01`));
export const dayLabel = (date) => dayFormat.format(new Date(date));
export const count = (n) => n.toLocaleString('en');
export const percent = (value) => (value > 0 && value < 0.001 ? '<0.001%' : `${value.toFixed(value < 0.1 ? 3 : 2)}%`);
export function points(value) {
  const size = Math.abs(value);
  return `${value < 0 ? '−' : '+'}${size.toFixed(size < 0.1 ? 3 : 2)}`;
}
// Months since year 0, to place months on a time axis.
export const monthNumber = (month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1;
