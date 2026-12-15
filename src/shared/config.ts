export interface AppConfig {
  apiBaseUrl: string;
  apiMode: 'mock' | 'http';
  keycloakUrl: string;
  keycloakRealm: string;
  keycloakClientId: string;
  supersetDomain?: string;
}

declare global {
  interface Window {
    __APP_CONFIG__?: Partial<AppConfig>;
  }
}

const env = import.meta.env;
const runtime = typeof window !== 'undefined' ? window.__APP_CONFIG__ ?? {} : {};

export const cfg: AppConfig = {
  apiBaseUrl: runtime.apiBaseUrl ?? env.VITE_API_BASE_URL ?? 'http://localhost:8080',
  apiMode: (runtime.apiMode ?? env.VITE_API_MODE ?? 'mock') as 'mock' | 'http',
  keycloakUrl: runtime.keycloakUrl ?? env.VITE_KEYCLOAK_URL ?? 'http://localhost:8081',
  keycloakRealm: runtime.keycloakRealm ?? env.VITE_KEYCLOAK_REALM ?? 'mrta-dev',
  keycloakClientId: runtime.keycloakClientId ?? env.VITE_KEYCLOAK_CLIENT_ID ?? 'web-portal',
  supersetDomain: runtime.supersetDomain ?? env.VITE_SUPERSET_DOMAIN ?? 'http://localhost:8088',
};
