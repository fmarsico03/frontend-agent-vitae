import { Chat } from "./chat";
import { ThemeToggle } from "./theme-toggle";

export default function Home() {
  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">Vitae</span>
          <span className="text-xs text-foreground/40">· agente de CV</span>
        </div>
        <ThemeToggle />
      </header>
      <Chat />
    </div>
  );
}
