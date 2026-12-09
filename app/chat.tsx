"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CvEmbed } from "./cv-embed";

const GREETING_PROMPT = "Hola";

const markdownComponents = {
  a: (props: React.ComponentPropsWithoutRef<"a">) => (
    <a {...props} target="_blank" rel="noopener noreferrer" />
  ),
};

type ChatMessage = {
  id: string;
  role: "user" | "agent";
  text: string;
  isError?: boolean;
};

const PDF_URL_REGEX = /https?:\/\/\S+?\.pdf\b/i;

function splitCvLink(text: string): { text: string; cvUrl?: string } {
  const match = text.match(PDF_URL_REGEX);
  if (!match) return { text };
  const cvUrl = match[0];
  const cleaned = text
    .split(cvUrl)
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { text: cleaned, cvUrl };
}

export function Chat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const contextIdRef = useRef<string | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasGreetedRef = useRef(false);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  useEffect(() => {
    if (hasGreetedRef.current) return;
    hasGreetedRef.current = true;
    sendMessage(GREETING_PROMPT, { silent: true });
    // Fires once on mount to greet the visitor with the agent's real opening reply.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendMessage(text: string, { silent = false }: { silent?: boolean } = {}) {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    if (!silent) {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "user", text: trimmed },
      ]);
      setInput("");
    }
    setIsSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, contextId: contextIdRef.current }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "agent",
            text: data.error ?? "Algo salió mal. Probá de nuevo.",
            isError: true,
          },
        ]);
        return;
      }

      contextIdRef.current = data.contextId ?? contextIdRef.current;
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "agent", text: data.text },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "agent",
          text: "No se pudo conectar con Vitae. Probá de nuevo en un momento.",
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6">
          {messages.map((m) => {
            const { text, cvUrl } = m.role === "agent" ? splitCvLink(m.text) : { text: m.text, cvUrl: undefined };
            return (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "whitespace-pre-wrap bg-accent text-accent-foreground"
                      : m.isError
                        ? "bg-surface text-foreground/60 border border-border"
                        : "bg-surface text-foreground border border-border"
                  }`}
                >
                  {m.role === "agent" ? (
                    <div className="markdown">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                        {text}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    text
                  )}
                </div>
                {cvUrl && <CvEmbed url={cvUrl} />}
              </div>
            );
          })}
          {isSending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1 rounded-2xl border border-border bg-surface px-4 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-foreground/40 [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-foreground/40 [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-foreground/40" />
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="border-t border-border bg-background"
      >
        <div className="mx-auto flex w-full max-w-2xl items-end gap-2 px-4 py-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
            placeholder="Escribí tu pregunta..."
            rows={1}
            className="min-h-10 flex-1 resize-none rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none placeholder:text-foreground/40 focus:border-foreground/30"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-4 text-sm font-medium text-accent-foreground transition-opacity disabled:opacity-40"
          >
            Enviar
          </button>
        </div>
      </form>
    </div>
  );
}
