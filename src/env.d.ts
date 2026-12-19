// Globals defined by the inline script in Analytics.astro.
interface Window {
  toolzimoLoadAnalytics?: () => void;
  toolzimoAnalyticsLoaded?: boolean;
  dataLayer: unknown[];
  gtag: (...args: unknown[]) => void;
}
