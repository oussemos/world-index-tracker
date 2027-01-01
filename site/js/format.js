import { getLanguage } from './i18n.js';

const dateFormat = (options) => {
  const formats = Object.fromEntries(['en', 'fr'].map((lang) => [lang, new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' })]));
  return (date) => formats[getLanguage()].format(new Date(date));
};
const month = dateFormat({ month: 'short', year: 'numeric' });
export const monthLabel = (key) => month(`${key}-01`);
export const dayLabel = dateFormat({ day: 'numeric', month: 'long', year: 'numeric' });

export const count = (n) => n.toLocaleString(getLanguage());

const decimals = (value, digits) => value.toLocaleString(getLanguage(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
const sign = () => (getLanguage() === 'fr' ? '\u00a0%' : '%');
// Small weights get a third decimal.
const precision = (value) => (value < 0.1 ? 3 : 2);

export const percent = (value) => (value > 0 && value < 0.001 ? `<${decimals(0.001, 3)}${sign()}` : `${decimals(value, precision(value))}${sign()}`);
export const shortPercent = (value) => `${decimals(value, 1)}${sign()}`;
export const axisPercent = (value) => `${value.toLocaleString(getLanguage())}${sign()}`;
export function points(value) {
  const size = Math.abs(value);
  return `${value < 0 ? '−' : '+'}${decimals(size, precision(size))}`;
}

// Months since year 0, to place months on a time axis.
export const monthNumber = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5)) - 1;
