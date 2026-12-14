// Optional on HTTPS / localhost. Nothing here blocks starting the editor.
async function prepareOffline() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
  const status = document.querySelector('#offline-status');
  try {
    const registration = await navigator.serviceWorker.register(new URL('../sw.js', import.meta.url));
    if (!registration.active && registration.installing) {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !registration.active) status.textContent = 'Offline setup unavailable';
      });
    }
    await navigator.serviceWorker.ready;
    status.textContent = 'Editor ready offline';
  } catch {
    status.textContent = 'Offline setup unavailable';
  }
}
prepareOffline();
