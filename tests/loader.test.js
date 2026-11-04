/**
 * widget-loader.js — the snippet customers paste into their site header.
 *
 * Runs the real loader in a sandbox with a fake page (location, history,
 * XHR, <script> injection) and checks: it reads the widget's config before
 * drawing anything, stays off pages the owner listed as hidden (including
 * after single-page-app navigation), honours AlapaiWidget('hide'|'show')
 * — even when called before the loader arrived — and stays dark for a
 * switched-off or disallowed widget.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const LOADER = readFileSync(resolve(__dirname, '../public/widget-loader.js'), 'utf8');
const KEY = '62a83cee-caf9-44f4-9ec8-d049cbd84312';

function makePage({ path = '/', preCommands = [], readyState = 'complete' } = {}) {
  const listeners = {};
  const injected = [];
  const requests = [];
  const app = { init: [], visible: [] };

  const location = { pathname: path };
  const history = {
    pushState(_s, _t, url) { location.pathname = url; },
    replaceState(_s, _t, url) { location.pathname = url; },
  };

  function FakeXHR() { requests.push(this); }
  FakeXHR.prototype.open = function (method, url) { this.method = method; this.url = url; };
  FakeXHR.prototype.send = function () {};
  FakeXHR.prototype.respond = function (status, body) {
    this.status = status;
    this.responseText = body === undefined ? '' : JSON.stringify(body);
    this.onload && this.onload();
  };
  FakeXHR.prototype.fail = function () { this.onerror && this.onerror(); };

  const docListeners = {};
  const document = {
    readyState,
    currentScript: { getAttribute: (name) => (name === 'data-client-id' ? KEY : null) },
    createElement: () => ({}),
    head: { appendChild: (el) => injected.push(el) },
    getElementsByTagName: () => [],
    addEventListener: (type, fn) => { (docListeners[type] = docListeners[type] || []).push(fn); },
  };

  const window = {
    location, history, document, XMLHttpRequest: FakeXHR, console: { warn() {}, error() {} },
    addEventListener: (type, fn) => { (listeners[type] = listeners[type] || []).push(fn); },
  };
  window.window = window;

  // The documented stub a site may paste to call the API before the loader runs.
  if (preCommands.length) {
    window.AlapaiWidget = function () {
      (window.AlapaiWidget.q = window.AlapaiWidget.q || []).push(arguments);
    };
    preCommands.forEach((cmd) => window.AlapaiWidget(cmd));
  }

  vm.createContext(window);
  const run = () => vm.runInContext(LOADER, window);

  /** Pretend widget-app.js finished downloading and registered itself. */
  const finishAppLoad = () => {
    const script = injected[injected.length - 1];
    window.AlapaiWidget.init = (config) => app.init.push(config);
    window.AlapaiWidget.setVisible = (visible) => app.visible.push(visible);
    script.onload();
  };

  const navigate = (to) => window.history.pushState({}, '', to);
  const back = (to) => {
    location.pathname = to;
    (listeners.popstate || []).forEach((fn) => fn());
  };

  const domReady = () => (docListeners.DOMContentLoaded || []).forEach((fn) => fn());

  return { window, run, requests, injected, app, finishAppLoad, navigate, back, domReady };
}

const CONFIG = {
  primary_color: '#e11d48', icon: 'chat', icon_url: null, title: 'Rupkotha',
  greeting: '', position: 'right', hidden_paths: ['/admin', '/shop/*/edit', '/account*'],
};

describe('widget-loader', () => {
  it('reads the widget config before loading anything', () => {
    const page = makePage();
    page.run();

    expect(page.requests).toHaveLength(1);
    expect(page.requests[0].url).toBe(`https://api.alapai.app/api/public/widget/${KEY}/config/`);
    expect(page.injected).toHaveLength(0);
  });

  it('asks for the config while the page is still loading, draws once it has', () => {
    const page = makePage({ readyState: 'loading' });
    page.run();
    expect(page.requests).toHaveLength(1);
    page.requests[0].respond(200, CONFIG);
    expect(page.injected).toHaveLength(0);

    page.domReady();
    expect(page.injected).toHaveLength(1);
  });

  it('loads the app with its appearance on a public page', () => {
    const page = makePage({ path: '/products/12' });
    page.run();
    page.requests[0].respond(200, CONFIG);

    expect(page.injected).toHaveLength(1);
    expect(page.injected[0].src).toContain('/chat/widget-app');
    page.finishAppLoad();
    expect(page.app.init).toHaveLength(1);
    expect(page.app.init[0].clientId).toBe(KEY);
    expect(page.app.init[0].appearance.primary_color).toBe('#e11d48');
  });

  it.each([
    ['/admin', true],
    ['/admin/', true],
    ['/admin/orders/5', true],
    ['/administrator', false],
    ['/shop/12/edit', true],
    ['/shop/12/view', false],
    ['/account', true],
    ['/accounts/settings', true],
    ['/', false],
  ])('path %s hidden=%s', (path, hidden) => {
    const page = makePage({ path });
    page.run();
    page.requests[0].respond(200, CONFIG);
    expect(page.injected.length === 0).toBe(hidden);
  });

  it('never downloads the app on a hidden page, then shows it after client-side navigation', () => {
    const page = makePage({ path: '/admin/dashboard' });
    page.run();
    page.requests[0].respond(200, CONFIG);
    expect(page.injected).toHaveLength(0);

    page.navigate('/products');
    expect(page.injected).toHaveLength(1);
    page.finishAppLoad();
    expect(page.app.init).toHaveLength(1);
  });

  it('hides when a single-page app moves to a hidden page, and back', () => {
    const page = makePage({ path: '/' });
    page.run();
    page.requests[0].respond(200, CONFIG);
    page.finishAppLoad();

    page.navigate('/admin/orders');
    expect(page.app.visible.at(-1)).toBe(false);

    page.back('/');
    expect(page.app.visible.at(-1)).toBe(true);
    // Mounted once — moving around never re-creates the chat.
    expect(page.app.init).toHaveLength(1);
  });

  it('also follows replaceState', () => {
    const page = makePage({ path: '/' });
    page.run();
    page.requests[0].respond(200, CONFIG);
    page.finishAppLoad();

    page.window.history.replaceState({}, '', '/account/profile');
    expect(page.app.visible.at(-1)).toBe(false);
  });

  it('hide/show from the site override visibility', () => {
    const page = makePage({ path: '/' });
    page.run();
    page.requests[0].respond(200, CONFIG);
    page.finishAppLoad();

    page.window.AlapaiWidget('hide');
    expect(page.app.visible.at(-1)).toBe(false);
    page.navigate('/products');
    expect(page.app.visible.at(-1)).toBe(false);

    page.window.AlapaiWidget('show');
    expect(page.app.visible.at(-1)).toBe(true);
  });

  it('show never overrides a hidden path', () => {
    const page = makePage({ path: '/admin' });
    page.run();
    page.requests[0].respond(200, CONFIG);
    page.window.AlapaiWidget('show');
    expect(page.injected).toHaveLength(0);
  });

  it('honours a hide queued before the loader arrived', () => {
    const page = makePage({ path: '/', preCommands: ['hide'] });
    page.run();
    page.requests[0].respond(200, CONFIG);
    expect(page.injected).toHaveLength(0);

    page.window.AlapaiWidget('show');
    expect(page.injected).toHaveLength(1);
  });

  it.each([403, 404])('stays dark when the server answers %s', (status) => {
    const page = makePage();
    page.run();
    page.requests[0].respond(status, { detail: 'no' });
    expect(page.injected).toHaveLength(0);
  });

  it('falls back to the default look when the config cannot be fetched', () => {
    const page = makePage();
    page.run();
    page.requests[0].fail();
    expect(page.injected).toHaveLength(1);
    page.finishAppLoad();
    expect(page.app.init[0].appearance).toBeNull();
  });

  it('runs once even if the snippet is pasted twice', () => {
    const page = makePage();
    page.run();
    page.run();
    expect(page.requests).toHaveLength(1);
  });
});
