// Autenticación del front ante el agente Vitae, que en Cloud Run es privado.
//
// En Cloud Run, el servidor de metadatos entrega un ID token de Google de la cuenta de
// servicio del front (vitae-front), que tiene roles/run.invoker sobre el agente. La
// audiencia del token es la URL del agente. En local (agente en http://localhost) no
// hace falta token.

const METADATA_IDENTITY_URL =
  "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity";

// Los ID tokens duran 1 hora; se renuevan 5 minutos antes.
const TOKEN_TTL_MS = 55 * 60 * 1000;

let cached: { audience: string; token: string; expiresAt: number } | undefined;

function needsAuth(agentUrl: string): boolean {
  return agentUrl.startsWith("https://");
}

async function fetchIdToken(audience: string): Promise<string> {
  const url = `${METADATA_IDENTITY_URL}?audience=${encodeURIComponent(audience)}`;
  const res = await fetch(url, {
    headers: { "Metadata-Flavor": "Google" },
    cache: "no-store",
    signal: AbortSignal.timeout(3_000),
  });
  if (!res.ok) {
    throw new Error(`Servidor de metadatos respondió ${res.status}`);
  }
  return (await res.text()).trim();
}

/** Headers de autorización para llamar al agente (vacío si corre en local). */
export async function agentAuthHeaders(agentUrl: string): Promise<Record<string, string>> {
  if (!needsAuth(agentUrl)) {
    return {};
  }
  const audience = new URL(agentUrl).origin;
  if (!cached || cached.audience !== audience || Date.now() >= cached.expiresAt) {
    const token = await fetchIdToken(audience);
    cached = { audience, token, expiresAt: Date.now() + TOKEN_TTL_MS };
  }
  return { Authorization: `Bearer ${cached.token}` };
}
