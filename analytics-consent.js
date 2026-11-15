/* Basic consent: no Google tag or analytics event before opt-in. */
(() => {
  'use strict';
  const id = 'G-RWSY60K7QZ', key = 'onn.analytics-consent.v1';
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  let accepted = false, started = false, panel, previousFocus;
  window.dataLayer = window.dataLayer || [];
  const queue = function () { window.dataLayer.push(arguments); };
  const consent = value => ({analytics_storage: value, ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'});
  window['ga-disable-' + id] = true;
  queue('consent', 'default', consent('denied'));
  // Keep existing successful-form conversions, but discard unconsented events.
  window.gtag = function () {
    if (accepted && arguments[0] === 'event') queue.apply(null, arguments);
  };
  function clearCookies() {
    const domains = location.hostname.split('.');
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_ga(?:_|$)|^_gid$|^_gat/.test(name)) continue;
      const base = name + '=; Max-Age=0; path=/';
      document.cookie = base;
      for (let i = 0; i < domains.length - 1; i++) {
        document.cookie = base + '; domain=.' + domains.slice(i).join('.');
      }
    }
  }
  function apply(value) {
    accepted = value === 'accepted';
    window['ga-disable-' + id] = !accepted;
    if (accepted) {
      queue('consent', 'update', consent('granted'));
      if (!started) {
        started = true;
        queue('js', new Date());
        queue('config', id, {allow_google_signals: false, allow_ad_personalization_signals: false});
        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
        document.head.appendChild(script);
      }
    } else {
      // Drop pending events too, including withdrawal while the tag is loading.
      for (let i = window.dataLayer.length - 1; i >= 0; i--) {
        if (window.dataLayer[i][0] === 'event') window.dataLayer.splice(i, 1);
      }
      // Disable collection before updating a previously loaded Google tag.
      if (started) queue('consent', 'update', consent('denied'));
      clearCookies();
    }
  }
  function choose(value) {
    apply(value);
    try { localStorage.setItem(key, JSON.stringify({value, expires: Date.now() + lifetime})); } catch (_) {}
    panel.hidden = true;
    if (previousFocus) previousFocus.focus();
  }
  let saved;
  try {
    const record = JSON.parse(localStorage.getItem(key));
    if (record && record.expires > Date.now() && record.expires <= Date.now() + lifetime &&
        ['accepted', 'rejected'].includes(record.value)) saved = record.value;
  } catch (_) {}
  // Policy pages offer controls but do not start analytics themselves.
  const homepage = location.pathname === '/' || /\/index\.html$/.test(location.pathname);
  if (saved === 'accepted' && homepage) apply(saved);
  else if (saved !== 'accepted') clearCookies();
  document.addEventListener('DOMContentLoaded', () => {
    panel = document.createElement('section');
    panel.setAttribute('aria-label', 'Analytics preferences');
    panel.style.cssText = 'position:relative;background:#101b34;color:white;padding:20px;font:16px/1.5 system-ui;';
    panel.innerHTML = '<strong>Optional website analytics</strong><p>Allow Google Analytics to measure visits and successful enquiries? You can use our forms and chatbot without analytics. Change your choice using Analytics preferences. <a href="/privacy-policy" style="color:#fff;text-decoration:underline">Privacy policy</a></p><p role="status">Current choice: ' + (saved || 'analytics off; no choice saved') + '</p><button type="button" data-choice="accepted">Accept analytics</button> <button type="button" data-choice="rejected">Reject analytics</button>';
    panel.querySelectorAll('button').forEach(button => {
      button.style.cssText = 'padding:12px;margin:4px;border:2px solid white;background:white;color:#101b34;font:inherit;cursor:pointer';
      button.addEventListener('click', () => choose(button.dataset.choice));
    });
    panel.hidden = Boolean(saved);
    document.body.prepend(panel);
    document.querySelectorAll('[data-analytics-preferences]').forEach(button => button.addEventListener('click', () => {
      previousFocus = button;
      panel.querySelector('[role="status"]').textContent = 'Current choice: ' + (accepted ? 'accepted' : 'analytics off');
      panel.hidden = false;
      panel.querySelector('button').focus();
    }));
  });
})();
