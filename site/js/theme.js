// White or black theme. Without a choice the site follows the system setting. index.html
// applies a saved choice before the first paint.
const KEY = 'theme';
const system = matchMedia('(prefers-color-scheme: dark)');

export const getTheme = () => document.documentElement.dataset.theme ?? (system.matches ? 'dark' : 'light');

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(KEY, theme); } catch { /* private window: not remembered */ }
}

export const onSystemThemeChange = (callback) => system.addEventListener('change', callback);
