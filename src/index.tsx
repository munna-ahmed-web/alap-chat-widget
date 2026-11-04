import React from "react";
import { createRoot } from "react-dom/client";
import { ChatWidget } from "./widget/ChatWidget";
import { themeVars } from "./widget/theme";
import widgetStyles from "./styles/widget.css?inline";
import type { AlapaiWidgetAPI, AlapaiWidgetConfig, WidgetAppearance } from "./global";

const DEFAULT_API_BASE = "https://api.alapai.app";
const ROOT_ID = "alapai-widget-root";

/** Only when a page calls init() itself (dev demos) — the loader passes it. */
const fetchAppearance = async (config: AlapaiWidgetConfig): Promise<WidgetAppearance | null> => {
  try {
    const base = config.apiBase ?? DEFAULT_API_BASE;
    const response = await fetch(`${base}/api/public/widget/${encodeURIComponent(config.clientId)}/config/`);
    return response.ok ? ((await response.json()) as WidgetAppearance) : null;
  } catch {
    return null;
  }
};

const mount = (config: AlapaiWidgetConfig, appearance: WidgetAppearance | null) => {
  const container = document.createElement("div");
  container.id = ROOT_ID;
  // Inline custom properties on the host beat the stylesheet's :host
  // defaults and inherit into the shadow tree.
  Object.entries(themeVars(appearance?.primary_color)).forEach(([name, value]) =>
    container.style.setProperty(name, value),
  );
  document.body.appendChild(container);

  const shadowRoot = container.attachShadow({ mode: "open" });
  const styleElement = document.createElement("style");
  styleElement.textContent = widgetStyles as string;
  shadowRoot.appendChild(styleElement);

  const mountPoint = document.createElement("div");
  shadowRoot.appendChild(mountPoint);

  createRoot(mountPoint).render(
    <React.StrictMode>
      <ChatWidget config={config} appearance={appearance} />
    </React.StrictMode>,
  );
};

const initWidget = (config: AlapaiWidgetConfig) => {
  if (document.getElementById(ROOT_ID)) {
    console.warn("AlapaiWidget is already initialized.");
    return;
  }
  if (config.appearance !== undefined) {
    mount(config, config.appearance);
    return;
  }
  void fetchAppearance(config).then((appearance) => {
    if (!document.getElementById(ROOT_ID)) mount(config, appearance);
  });
};

/** Hidden, not unmounted: the chat and its socket survive a trip through the
 * site's dashboard and come back as they were. */
const setVisible = (visible: boolean) => {
  const container = document.getElementById(ROOT_ID);
  if (container) container.style.display = visible ? "" : "none";
};

// Attach to the loader's AlapaiWidget function (keeping hide/show working);
// a page with no loader gets a plain object.
if (typeof window !== "undefined") {
  const api = (window.AlapaiWidget ??
    (Object.assign(() => undefined, {}) as AlapaiWidgetAPI)) as AlapaiWidgetAPI;
  api.init = initWidget;
  api.setVisible = setVisible;
  window.AlapaiWidget = api;
}
