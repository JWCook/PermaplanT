// Runtime config injected by the Docker entrypoint script via /config.js.
// Falls back to build-time VITE_* variables for local development.
interface AppConfig {
  baseApiUrl?: string;
  nextcloudUri?: string;
}
const windowConfig: AppConfig =
  (window as Window & { __APP_CONFIG__?: AppConfig }).__APP_CONFIG__ ?? {};

const resolvedBaseApiUrl = windowConfig.baseApiUrl ?? import.meta.env.VITE_BASE_API_URL;
if (typeof resolvedBaseApiUrl !== 'string') {
  throw new Error('BASE_API_URL not set (provide via /config.js or VITE_BASE_API_URL)');
}
export const baseApiUrl = resolvedBaseApiUrl;

export const nextcloudUri = windowConfig.nextcloudUri ?? import.meta.env.VITE_NEXTCLOUD_URI;

export const isDev = import.meta.env.DEV;
export const isProd = import.meta.env.PROD;

// define this variable in a `.env.local` file,
// queries and mutations will be executed even if no internet connection is available
export const queryOffline = !isProd && Boolean(import.meta.env.VITE_QUERY_OFFLINE);
