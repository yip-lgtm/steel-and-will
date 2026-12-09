import { useEffect, useState } from "react";
import { useGame } from "@/game/store";
import { Btn, Panel } from "./bits";

type SerialReference = {
  id: number;
  title: string;
  url: string;
  publisher?: string;
  supports?: string;
};

type SerialEpisode = {
  id: string;
  published_on: string | null;
  role_slug: string;
  role_name: string;
  title: string;
  teaser: string;
  text: string;
  chapter_han_character_count: number;
  references: SerialReference[];
  reference_scope?: "episode" | "story";
  fiction_notice: string;
};

type SerialFeed = { items?: SerialEpisode[] };

function useSerialEpisodes() {
  const [episodes, setEpisodes] = useState<SerialEpisode[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch(`${import.meta.env.BASE_URL}serial/index.json`, { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("連載資料未能載入");
        return response.json() as Promise<SerialFeed>;
      })
      .then((data) => {
        if (!cancelled) setEpisodes(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { episodes, loading, failed };
}

function dateLabel(value: string | null) {
  if (!value) return "日期未記錄";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[1]}.${match[2]}.${match[3]}` : value;
}

export function SerialTeaser() {
  const { episodes, loading } = useSerialEpisodes();
  const latest = episodes[0];

  return (
    <section className="mt-5 rounded-2xl border border-line bg-surface p-4 text-left">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-accent">DAILY SERIAL</p>
          <h2 className="mt-1 font-display text-xl">每日連載</h2>
        </div>
        <span className="rounded-full border border-line px-2 py-1 text-[10px] text-subtle">每天一章</span>
      </div>
      {latest ? (
        <div className="mt-3">
          <p className="text-xs text-subtle">{dateLabel(latest.published_on)} · {latest.role_name}</p>
          <p className="mt-1 font-medium">{latest.title}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{latest.teaser}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">{loading ? "正在載入最新章節……" : "新章資料準備中。"}</p>
      )}
      <button
        type="button"
        data-testid="open-serial"
        onClick={() => useGame.getState().setScreen("serial")}
        className="mt-3 min-h-11 w-full rounded-xl bg-elevated px-3 text-left text-sm font-medium text-accent"
      >
        {latest ? "閱讀最新章節　→" : "開啟每日連載　→"}
      </button>
    </section>
  );
}

export function Serial() {
  const { episodes, loading, failed } = useSerialEpisodes();
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = episodes.find((episode) => episode.id === activeId) ?? episodes[0];

  return (
    <main className="serial-screen grid gap-4">
      <header>
        <p className="font-mono text-xs tracking-[0.18em] text-accent">COPPER & TELLURIUM · SERIAL</p>
        <h1 className="mt-2 font-display text-3xl">每日連載</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          每天一章，走進兵器娘的戰場故事。人物與情節是小說創作；歷史背景和查核來源列在章末。
        </p>
      </header>

      {loading ? <Panel><p className="text-sm text-muted">正在載入章節……</p></Panel> : null}
      {failed ? <Panel><p className="text-sm text-muted">連載資料暫時無法載入，請稍後再試。</p></Panel> : null}
      {!loading && !failed && episodes.length === 0 ? (
        <Panel><p className="text-sm text-muted">第一章正在準備中。</p></Panel>
      ) : null}

      {active ? (
        <article className="grid gap-4">
          <Panel>
            <p className="font-mono text-xs text-subtle">{dateLabel(active.published_on)} · {active.role_name} · 本章 {active.chapter_han_character_count.toLocaleString("zh-Hant")} 字</p>
            <h2 className="mt-2 font-display text-2xl">{active.title}</h2>
            <div className="mt-5 grid gap-4 text-sm leading-8 text-muted">
              {active.text.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => {
                const isNote = paragraph.startsWith("*") && paragraph.endsWith("*");
                const content = isNote ? paragraph.slice(1, -1) : paragraph;
                return (
                  <p key={`${active.id}-${index}`} className={isNote ? "rounded-xl border-l-2 border-accent bg-elevated p-3 text-xs leading-relaxed text-subtle" : "whitespace-pre-wrap"}>
                    {content}
                  </p>
                );
              })}
            </div>
            <p className="mt-5 border-t border-line pt-3 text-xs leading-relaxed text-subtle">{active.fiction_notice}</p>
          </Panel>

          {active.references.length > 0 ? (
            <details className="rounded-2xl border border-line bg-surface p-4">
              <summary className="cursor-pointer text-sm font-medium">{active.reference_scope === "story" ? "小說背景史實來源" : "本章史實來源"}（{active.references.length}）</summary>
              <ul className="mt-3 grid gap-3">
                {active.references.map((reference) => (
                  <li key={reference.id} className="text-xs leading-relaxed">
                    <a className="text-accent underline underline-offset-2" href={reference.url} target="_blank" rel="noreferrer">
                      [{reference.id}] {reference.title}
                    </a>
                    {reference.publisher ? <p className="mt-1 text-subtle">{reference.publisher}</p> : null}
                    {reference.supports ? <p className="mt-1 text-muted">{reference.supports}</p> : null}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </article>
      ) : null}

      {episodes.length > 1 ? (
        <details className="rounded-2xl border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">過往章節（{episodes.length - 1}）</summary>
          <div className="mt-3 grid gap-2">
            {episodes.slice(1).map((episode) => (
              <button
                key={episode.id}
                type="button"
                aria-pressed={episode.id === active?.id}
                onClick={() => setActiveId(episode.id)}
                className={`rounded-xl border px-3 py-3 text-left ${episode.id === active?.id ? "border-accent bg-elevated" : "border-line bg-bg"}`}
              >
                <span className="block text-xs text-subtle">{dateLabel(episode.published_on)} · {episode.role_name}</span>
                <span className="mt-1 block text-sm">{episode.title}</span>
              </button>
            ))}
          </div>
        </details>
      ) : null}

      <Btn onClick={() => useGame.getState().setScreen("title")}>回到封面</Btn>
    </main>
  );
}
