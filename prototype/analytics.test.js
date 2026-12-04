'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, 'analytics.js'), 'utf8');
const host = 'fino-prototype-rosy.vercel.app';
const origin = 'https://' + host;
const consentKey = 'fino.analytics-consent.v1';

function browser({production = true, prefs = new Map(), tab = new Map()} = {}){
  const tags = [], listeners = new Map();
  const storage = map => ({getItem:key => map.get(key), setItem:(key,value) => map.set(key,value), removeItem:key => map.delete(key)});
  const context = vm.createContext({
    location:{origin:production ? origin : 'http://localhost', hostname:host, search:'?code=private', hash:'#money?label=private'},
    localStorage:storage(prefs), sessionStorage:storage(tab),
    document:{cookie:'_ga=123; fino=keep', createElement:() => ({}), head:{append:tag => tags.push(tag)}, querySelector:() => null},
    addEventListener:(name, handler) => listeners.set(name, handler),
  });
  vm.runInContext(script, context);
  return {context, tags, listeners, analytics:context.FINO_ANALYTICS,
    events:() => Array.from(context.dataLayer || []).map(entry => entry.event).filter(Boolean)};
}

test('only a consenting production browser loads GTM and queues permitted events', () => {
  const {analytics, context, tags, events} = browser();
  analytics.view('home');
  analytics.event('transaction_saved');
  assert.equal(tags.length, 0);
  assert.equal(context.dataLayer, undefined);

  analytics.setConsent(true);
  analytics.view('home');
  analytics.view('home');
  analytics.view('money?label=private');
  analytics.view('money');
  analytics.event('transaction_saved', {amount:123, label:'private'});
  analytics.event('private');
  assert.equal(tags.length, 1);
  assert.equal(tags[0].referrerPolicy, 'no-referrer');
  assert.deepEqual(events(), ['gtm.js','fino_view_home','fino_view_money','fino_transaction_saved']);
  assert.doesNotMatch(JSON.stringify(context.dataLayer), /private|amount/);
  assert.equal(context.dataLayer[2][1].page_location, origin + '/');
  assert.equal(context.dataLayer[2][1].page_referrer, '');

  const preview = browser({production:false, prefs:new Map([[consentKey, 'yes']])});
  preview.analytics.view('home');
  assert.equal(preview.tags.length, 0);
});

test('login completion is counted once and consent withdrawal stops subsequent events', () => {
  const prefs = new Map(), tab = new Map();
  const first = browser({prefs, tab});
  first.analytics.setConsent(true);
  first.analytics.startGoogleLogin();
  assert.deepEqual(first.events(), ['gtm.js','fino_google_login_started']);

  const second = browser({prefs, tab});
  second.analytics.finishGoogleLogin(true);
  second.analytics.finishGoogleLogin(true);
  second.analytics.setConsent(false);
  second.analytics.view('home');
  assert.equal(second.context['ga-disable-G-2W4K2F87B4'], true);
  assert.deepEqual(second.events(), ['gtm.js','fino_google_login_completed']);
  assert.equal(browser({prefs}).analytics.enabled(), false);

  first.listeners.get('storage')({key:consentKey, newValue:'no'});
  first.analytics.event('chat_answered');
  assert.deepEqual(first.events(), ['gtm.js','fino_google_login_started']);
});
