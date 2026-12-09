import { Component, useEffect, type ReactNode } from "react";
import { BookMarked, BookOpen, Flame, Home, Map, ScrollText } from "lucide-react";
import { unlockAudio } from "@/game/sfx";
import { useGame } from "@/game/store";
import type { Screen } from "@/game/types";
import { Clash, Hold, Identify } from "./modes";
import { Arena, Codex, Debrief, FocusScreen, Gallery, History, Hq, Industry, Lecture, NationPick, Story, Template, Title } from "./screens";
import { Serial } from "./serial";

const NAV: { id: Screen; label: string; icon: typeof Map }[] = [
  { id: "title", label: "封面", icon: Home },
  { id: "serial", label: "連載", icon: BookMarked },
  { id: "history", label: "歷史", icon: ScrollText },
  { id: "arena", label: "筆戰", icon: Flame },
  { id: "gallery", label: "鑑賞", icon: BookOpen },
];

class ScreenGuard extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message || "畫面中斷" };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="grid gap-3 p-4">
          <h1 className="font-display text-2xl">這一頁中斷了</h1>
          <p className="text-sm text-muted">{this.state.error}</p>
          <button type="button" className="rounded-2xl border border-line px-3 py-3" onClick={() => this.setState({ error: null })}>再試</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function GameApp() {
  const screen = useGame((s) => s.screen);
  const toast = useGame((s) => s.toast);
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  const showNav = screen === "title" || screen === "serial" || screen === "history" || screen === "arena" || screen === "gallery";
  return (
    <div className="phone-stage text-fg">
      <div className="phone-shell">
        <>
            <ScreenGuard key={screen}>
            <div className="phone-scroll">
              {toast ? (
                <button
                  type="button"
                  className="mb-3 w-full rounded-2xl border border-line bg-elevated px-3 py-3 text-left text-sm"
                  onClick={() => useGame.getState().clearToast()}
                >
                  {toast}
                </button>
              ) : null}
              {screen === "title" && <Title onStart={() => useGame.getState().beginStory()} />}
              {screen === "serial" && <Serial />}
              {screen === "story" && <Story />}
              {screen === "nation" && <NationPick />}
              {screen === "hq" && <Hq />}
              {screen === "industry" && <Industry />}
              {screen === "template" && <Template />}
              {screen === "focus" && <FocusScreen />}
              {screen === "history" && <History />}
              {screen === "arena" && <Arena />}
              {screen === "gallery" && <Gallery />}
              {screen === "clash" && <Clash />}
              {screen === "hold" && <Hold />}
              {screen === "identify" && <Identify />}
              {screen === "codex" && <Codex />}
              {screen === "lecture" && <Lecture />}
              {screen === "debrief" && <Debrief />}
            </div>
            </ScreenGuard>
            {showNav ? (
              <nav className="phone-nav">
                {NAV.map((item) => {
                  const Icon = item.icon;
                  const on = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`tab-${item.id}`}
                      onClick={() => useGame.getState().setScreen(item.id)}
                      className={`flex min-h-14 min-w-14 shrink-0 flex-1 flex-col items-center justify-center gap-1 text-xs ${on ? "text-fg" : "text-subtle"}`}
                    >
                      <Icon className={`size-4 ${on ? "text-accent" : "text-subtle"}`} aria-hidden />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            ) : null}
        </>
      </div>
    </div>
  );
}
