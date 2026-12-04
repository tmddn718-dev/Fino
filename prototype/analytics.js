'use strict';

globalThis.FINO_ANALYTICS = (() => {
  const origin = 'https://fino-prototype-rosy.vercel.app';
  const consentKey = 'fino.analytics-consent.v1';
  const loginKey = 'fino.analytics-google-login';
  const disableKey = 'ga-disable-G-2W4K2F87B4';
  const routes = new Set(['onboarding', 'home', 'ai', 'tasks', 'money', 'settings']);
  const events = new Set(['google_login_started', 'google_login_completed', 'transaction_saved', 'chat_answered', 'task_created', 'explanation_viewed']);
  const adsDenied = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
  let consent = false, loaded = false, lastRoute;

  try { consent = localStorage.getItem(consentKey) === 'yes'; } catch {}

  const enabled = () => consent;
  const gtag = function(){ globalThis.dataLayer.push(arguments); };
  const allowed = () => consent && location.origin === origin;

  function send(name){
    if (!allowed()) return;
    if (!loaded){
      globalThis.dataLayer ??= [];
      globalThis[disableKey] = false;
      gtag('consent', 'default', {...adsDenied, analytics_storage:'denied'});
      gtag('consent', 'update', {...adsDenied, analytics_storage:'granted'});
      gtag('set', {page_location:origin + '/', page_referrer:''});
      globalThis.dataLayer.push({'gtm.start':Date.now(), event:'gtm.js'});
      const tag = document.createElement('script');
      tag.async = true;
      tag.referrerPolicy = 'no-referrer';
      tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-WVQPGV9T';
      document.head.append(tag);
      loaded = true;
    }
    globalThis.dataLayer.push({event:'fino_' + name});
  }

  function applyConsent(value){
    if (consent === value) return;
    consent = value;
    lastRoute = undefined;
    globalThis[disableKey] = !value;
    if (loaded) gtag('consent', 'update', {...adsDenied, analytics_storage:value ? 'granted' : 'denied'});
    if (!value){
      try { sessionStorage.removeItem(loginKey); } catch {}
      for (const cookie of document.cookie.split(';')){
        const name = cookie.split('=', 1)[0].trim();
        if (name !== '_ga' && !name.startsWith('_ga_')) continue;
        document.cookie = `${name}=; Max-Age=0; Path=/`;
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}`;
      }
    }
  }

  function setConsent(value){
    applyConsent(value);
    try { localStorage.setItem(consentKey, value ? 'yes' : 'no'); } catch {}
  }

  function view(route){
    if (!allowed() || route === lastRoute) return;
    lastRoute = route;
    if (routes.has(route)) send('view_' + route);
  }

  function event(name){
    if (events.has(name)) send(name);
  }

  function startGoogleLogin(){
    if (!allowed()) return;
    try { sessionStorage.setItem(loginKey, Date.now().toString()); } catch {}
    event('google_login_started');
  }

  function finishGoogleLogin(signedIn){
    let started;
    try {
      started = Number(sessionStorage.getItem(loginKey));
      sessionStorage.removeItem(loginKey);
    } catch {}
    if (signedIn && started && Date.now() - started <= 600_000) event('google_login_completed');
  }

  globalThis.addEventListener('storage', change => {
    if (change.key === consentKey || change.key === null){
      applyConsent(change.newValue === 'yes');
      const toggle = document.querySelector('[data-pref="analytics"]');
      if (toggle) toggle.checked = enabled();
    }
  });

  return {enabled, setConsent, view, event, startGoogleLogin, finishGoogleLogin};
})();
