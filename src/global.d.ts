/** The widget's look, as GET /api/public/widget/<key>/config/ returns it. */
export interface WidgetAppearance {
  primary_color: string;
  /** A preset icon name, or 'image' to draw `icon_url`. */
  icon: 'chat' | 'message' | 'headset' | 'sparkle' | 'image';
  icon_url: string | null;
  title: string;
  greeting: string;
  position: 'left' | 'right';
  hidden_paths: string[];
}

export interface AlapaiWidgetConfig {
  clientId: string;
  apiBase?: string;
  /** Set by the loader; null = config unavailable, use the default look.
   * Left out when a page calls init() directly — the app then fetches it. */
  appearance?: WidgetAppearance | null;
}

/** `AlapaiWidget('hide' | 'show')` from the loader, plus what the app adds. */
export interface AlapaiWidgetAPI {
  (command: string): void;
  q?: IArguments[];
  init?: (config: AlapaiWidgetConfig) => void;
  setVisible?: (visible: boolean) => void;
}

declare global {
  interface Window {
    AlapaiWidget: AlapaiWidgetAPI;
  }
}
