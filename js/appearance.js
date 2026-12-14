// Run in the head, before rendering the editor. Never write to a project.
(() => {
  const key = 'tpb.appearance';
  const system = window.matchMedia?.('(prefers-color-scheme: dark)');
  const valid = value => value === 'dark' || value === 'light' ? value : 'system';
  let choice = 'system';
  let control;

  function apply() {
    const mode = choice === 'system' ? (system?.matches ? 'dark' : 'light') : choice;
    document.documentElement.dataset.appearance = mode;
    if (control) {
      control.value = choice;
      control.title = 'Appearance: ' + (choice === 'system' ? 'System (' + mode + ')' : choice);
    }
  }

  try { choice = valid(localStorage.getItem(key)); } catch { /* use the system setting */ }
  apply();
  system?.addEventListener?.('change', () => {
    if (choice === 'system') apply();
  });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    if (event.storageArea && event.storageArea !== localStorage) return;
    choice = valid(event.newValue);
    apply();
  });

  document.addEventListener('DOMContentLoaded', () => {
    control = document.getElementById('appearance');
    if (!control) return;
    apply();
    control.addEventListener('change', () => {
      choice = valid(control.value);
      apply();
      try {
        if (choice === 'system') localStorage.removeItem(key);
        else localStorage.setItem(key, choice);
      } catch { /* retain the selection for this session */ }
    });
  });
})();
