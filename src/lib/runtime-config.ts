/** Demonstração é opt-in local. Configuração ausente nunca implica sucesso fictício. */
export function getApiUrl() {
  return process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") || undefined;
}

export function isDemoMode() {
  return (
    process.env.NODE_ENV !== "production" && process.env.FHDOD_DEMO_MODE === "true" && !getApiUrl()
  );
}

export function isAppConfigured() {
  return Boolean(getApiUrl()) || isDemoMode();
}
