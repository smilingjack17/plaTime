const colorScheme = document.querySelector('meta[name="color-scheme"]');

try {
  const theme = localStorage.getItem('playtime-color-scheme');
  if (theme === 'light' || theme === 'dark') {
    colorScheme.content = theme;
    document.documentElement.dataset.theme = theme;
  }
} catch {
  // If browser storage is unavailable, CSS follows the system preference.
}
