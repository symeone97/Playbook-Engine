// Playbook Engine — εγγραφή service worker (εγκατάσταση ως εφαρμογή + offline).
// Δουλεύει μόνο σε https:// ή σε localhost· αν ανοίξεις το index.html απευθείας
// από αρχείο (file://), η εφαρμογή λειτουργεί κανονικά, απλώς χωρίς offline/εγκατάσταση.
(function () {
  if (!('serviceWorker' in navigator)) return;
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  if (location.protocol !== 'https:' && !local) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker:', err));
  });
})();
