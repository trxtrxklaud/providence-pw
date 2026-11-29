/* Loaded before the application bundle: installation never waits for React or media. */
(function () {
  'use strict';
  if (window.providenceInstall) return;

  var dismissalKey = 'providence_install_dismissed_v1';
  var deferred = null;
  var listeners = new Set();
  var consumed = new WeakSet();
  var media = window.matchMedia('(display-mode: standalone)');
  var handled = false;
  var dismissed = false;
  try { dismissed = sessionStorage.getItem(dismissalKey) === '1'; } catch (_) {}

  function standalone() {
    return media.matches || navigator.standalone === true;
  }

  var state = Object.freeze({
    ready: false,
    standalone: standalone(),
    installed: false,
    dismissed: dismissed,
    status: 'idle'
  });

  function update(patch) {
    state = Object.freeze(Object.assign({}, state, patch));
    listeners.forEach(function (listener) { listener(); });
  }

  function rememberDismissal() {
    try { sessionStorage.setItem(dismissalKey, '1'); } catch (_) {}
  }

  window.providenceInstall = Object.freeze({
    getSnapshot: function () { return state; },
    subscribe: function (listener) {
      listeners.add(listener);
      return function () { listeners.delete(listener); };
    },
    dismiss: function () {
      deferred = null;
      rememberDismissal();
      update({ ready: false, dismissed: true });
    },
    request: async function () {
      if (!deferred || handled || state.dismissed || state.installed || state.standalone) return;
      var event = deferred;
      // Consume synchronously, before awaiting anything or allowing a second click.
      deferred = null;
      consumed.add(event);
      handled = true;
      rememberDismissal();
      update({ ready: false, status: 'prompting' });
      try {
        // Called synchronously from the user's button handler, never on a timer.
        var result = await event.prompt();
        var choice = event.userChoice ? await event.userChoice : result;
        if (state.installed || state.standalone) return;
        if (choice && choice.outcome === 'accepted') {
          // Acceptance is not installation completion; wait for appinstalled.
          update({ status: 'accepted' });
        } else {
          update({ status: 'dismissed', dismissed: true });
        }
      } catch (_) {
        if (!state.installed && !state.standalone) update({ status: 'error' });
      }
    }
  });

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    if (handled || state.dismissed || state.installed || state.standalone || consumed.has(event)) return;
    if (typeof event.prompt !== 'function') return;
    deferred = event;
    update({ ready: true });
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    handled = true;
    rememberDismissal();
    update({ ready: false, installed: true, status: 'installed' });
  });

  function syncDisplayMode() {
    var active = standalone();
    if (active) deferred = null;
    update({ standalone: active, ready: active ? false : !!deferred });
  }
  if (media.addEventListener) media.addEventListener('change', syncDisplayMode);
  else if (media.addListener) media.addListener(syncDisplayMode);
  window.addEventListener('pageshow', syncDisplayMode);
})();
