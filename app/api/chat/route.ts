import { NextResponse } from "next/server";

import { agentAuthHeaders } from "./agent-auth";

const AGENT_URL = process.env.VITAE_AGENT_URL ?? "http://localhost:8000";
const REQUEST_TIMEOUT_MS = 45_000;
const MAX_MESSAGE_LENGTH = 1000;

type A2APart = { kind?: string; text?: string };
type A2AMessage = {
  kind: "message";
  role?: string;
  parts?: A2APart[];
  contextId?: string;
};
type A2ATask = {
  kind: "task";
  contextId?: string;
  artifacts?: { parts?: A2APart[] }[];
  history?: A2AMessage[];
  status?: { state?: string };
};

function textFromParts(parts: A2APart[] | undefined): string {
  return (parts ?? [])
    .filter((p) => p.kind === "text" && typeof p.text === "string")
    .map((p) => p.text)
    .join("");
}

function extractAgentReply(result: A2AMessage | A2ATask): {
  text: string;
  contextId?: string;
} {
  if (result.kind === "message") {
    return { text: textFromParts(result.parts), contextId: result.contextId };
  }

  const agentMessages = (result.history ?? []).filter((m) => m.role === "agent");
  const last = agentMessages[agentMessages.length - 1];
  if (last) {
    return { text: textFromParts(last.parts), contextId: result.contextId };
  }

  const artifactParts = (result.artifacts ?? []).flatMap((a) => a.parts ?? []);
  return { text: textFromParts(artifactParts), contextId: result.contextId };
}

export async function POST(request: Request) {
  let body: { message?: unknown; contextId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  const contextId = typeof body.contextId === "string" ? body.contextId : undefined;

  if (!message) {
    return NextResponse.json({ error: "El mensaje está vacío." }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `El mensaje supera los ${MAX_MESSAGE_LENGTH} caracteres.` },
      { status: 400 }
    );
  }

  const payload = {
    jsonrpc: "2.0",
    id: crypto.randomUUID(),
    method: "message/send",
    params: {
      message: {
        role: "user",
        parts: [{ kind: "text", text: message }],
        messageId: crypto.randomUUID(),
        kind: "message",
        ...(contextId ? { contextId } : {}),
      },
    },
  };

  let response: Response;
  try {
    response = await fetch(AGENT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await agentAuthHeaders(AGENT_URL)),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo conectar con Vitae. Probá de nuevo en un momento." },
      { status: 503 }
    );
  }

  if (!response.ok) {
    return NextResponse.json(
      { error: "Vitae no está disponible en este momento." },
      { status: 502 }
    );
  }

  const json = await response.json();

  if (json.error) {
    return NextResponse.json(
      { error: "Vitae no pudo procesar el mensaje." },
      { status: 502 }
    );
  }

  const { text, contextId: newContextId } = extractAgentReply(json.result);

  return NextResponse.json({
    text: text || "No tengo una respuesta para eso ahora mismo.",
    contextId: newContextId,
  });
}
