/*
 * AlápAI chat widget loader — the one <script> customers paste into their site.
 *
 *   <script src=".../chat/widget-loader.js" data-client-id="<key>" async></script>
 *
 * 1. Reads the widget's config (colour, icon, title, hidden paths) from the
 *    API before drawing anything, so the button never flashes the default blue.
 * 2. Stays off the pages the owner listed as hidden (their admin / account
 *    pages) and re-checks on every single-page-app navigation — otherwise a
 *    widget opened on a public page stays on screen in the dashboard.
 * 3. Gives the site a switch for what paths can't express (same URLs for
 *    guests and logged-in users):
 *
 *      AlapaiWidget('hide');  AlapaiWidget('show');
 *
 *    To call it before this async script has loaded, paste this stub first:
 *      window.AlapaiWidget = window.AlapaiWidget || function () {
 *        (window.AlapaiWidget.q = window.AlapaiWidget.q || []).push(arguments);
 *      };
 *
 * Plain ES5 on purpose: it runs on every customer site, whatever browsers
 * their shoppers use.
 */
(function () {
  if (window.__ALAPAI_WIDGET_LOADER__) return;
  window.__ALAPAI_WIDGET_LOADER__ = true;

  var CDN = "https://alap-prod.sgp1.cdn.digitaloceanspaces.com/chat";
  // A new file name, not a query string: browsers that still hold the old
  // loader keep fetching the old app, which works with it.
  var APP_SRC = CDN + "/widget-app-v2.js";

  var scriptTag = document.currentScript;
  if (!scriptTag) {
    var scripts = document.getElementsByTagName("script");
    scriptTag = scripts[scripts.length - 1];
  }

  var clientId = scriptTag && scriptTag.getAttribute("data-client-id");
  if (!clientId) {
    window.console && console.warn("Alapai Widget: data-client-id missing");
    return;
  }
  var apiBase = (
    scriptTag.getAttribute("data-api-base") || "https://api.alapai.app"
  ).replace(/\/+$/, "");

  var state = {
    domReady: false,
    configLoaded: false,
    blocked: false, // widget switched off or this site not allowed
    appearance: null,
    hiddenPatterns: [],
    manualHidden: false,
    appRequested: false,
    appReady: false,
    lastVisible: null,
  };

  /* ---- Public command API (keeps anything queued by the stub) ---------- */
  var queued = (window.AlapaiWidget && window.AlapaiWidget.q) || [];
  var api = function (command) {
    if (command === "hide") state.manualHidden = true;
    else if (command === "show") state.manualHidden = false;
    else return;
    update();
  };
  window.AlapaiWidget = api;
  for (var i = 0; i < queued.length; i++) api.apply(null, queued[i]);

  /* ---- Path rules ------------------------------------------------------ */
  // "/admin" covers "/admin" and everything under it (not "/administrator");
  // "*" matches anything, so "/account*" also covers "/accounts/...".
  function toPattern(path) {
    var escaped = String(path).replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    var body = escaped.replace(/\*/g, ".*");
    var tail = /\*$/.test(path) || path === "/" ? "" : "(/.*)?";
    return new RegExp("^" + body + tail + "$", "i");
  }

  function currentPath() {
    var path = window.location.pathname || "/";
    return path.length > 1 ? path.replace(/\/+$/, "") || "/" : path;
  }

  function pathHidden() {
    var path = currentPath();
    for (var i = 0; i < state.hiddenPatterns.length; i++) {
      if (state.hiddenPatterns[i].test(path)) return true;
    }
    return false;
  }

  /* ---- Show / hide ----------------------------------------------------- */
  function update() {
    if (!state.domReady || !state.configLoaded || state.blocked) return;
    var visible = !state.manualHidden && !pathHidden();

    if (!state.appReady) {
      if (visible) loadApp();
      return;
    }
    if (visible !== state.lastVisible) {
      state.lastVisible = visible;
      window.AlapaiWidget.setVisible(visible);
    }
  }

  function loadApp() {
    if (state.appRequested) return;
    state.appRequested = true;

    var script = document.createElement("script");
    script.src = APP_SRC;
    script.async = true;
    script.type = "text/javascript";
    script.onload = function () {
      if (typeof window.AlapaiWidget.init !== "function") return;
      window.AlapaiWidget.init({
        clientId: clientId,
        apiBase: apiBase,
        appearance: state.appearance,
      });
      state.appReady = true;
      state.lastVisible = true;
      // The page may have changed while the bundle downloaded.
      update();
    };
    script.onerror = function () {
      window.console && console.error("Alapai Widget: failed to load the chat app");
    };
    document.head.appendChild(script);
  }

  /* ---- Single-page-app navigation -------------------------------------- */
  function watchNavigation() {
    var history = window.history;
    ["pushState", "replaceState"].forEach(function (name) {
      var original = history[name];
      if (typeof original !== "function") return;
      history[name] = function () {
        var result = original.apply(this, arguments);
        update();
        return result;
      };
    });
    window.addEventListener("popstate", update);
  }

  /* ---- Config ---------------------------------------------------------- */
  function applyConfig(config) {
    state.appearance = config;
    var paths = (config && config.hidden_paths) || [];
    for (var i = 0; i < paths.length; i++) {
      if (paths[i]) state.hiddenPatterns.push(toPattern(paths[i]));
    }
    state.configLoaded = true;
    update();
  }

  function fetchConfig() {
    var xhr = new window.XMLHttpRequest();
    xhr.open("GET", apiBase + "/api/public/widget/" + encodeURIComponent(clientId) + "/config/");
    xhr.onload = function () {
      if (xhr.status === 403 || xhr.status === 404) {
        // Off, deleted or not allowed here — the chat would be refused too.
        state.blocked = true;
        window.console && console.warn("Alapai Widget: not available on this site (" + xhr.status + ")");
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          applyConfig(JSON.parse(xhr.responseText));
          return;
        } catch (e) {
          /* fall through to the default look */
        }
      }
      applyConfig(null);
    };
    // An API hiccup should not take the chat off a shop: default look.
    xhr.onerror = function () {
      applyConfig(null);
    };
    xhr.send();
  }

  // The config needs no DOM, so it is requested straight away; drawing
  // (the app mounts on <body>) waits for the page.
  function onDomReady() {
    state.domReady = true;
    update();
  }

  watchNavigation();
  fetchConfig();
  if (document.readyState === "complete" || document.readyState === "interactive") {
    onDomReady();
  } else {
    document.addEventListener("DOMContentLoaded", onDomReady);
  }
})();
