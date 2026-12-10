import { useEffect, useState } from "react";
import {
  ARCHIVES,
  DIFFICULTY_COPY,
  DISPUTES,
  FOCUSES,
  MODELS,
  NATIONS,
  NODES,
  QUIZ,
  STORY,
  allCatalog,
  buyCost,
  canFight,
  difficultyLabel,
  getDef,
  getNode,
  isPrologue,
  kindName,
  layerName,
  nationTitle,
  nextPrologue,
  serviceThisYear,
} from "@/game/catalog";
import { deskPage, loadDaily, todayKey, type DailyPage } from "@/game/daily";
import { CardFace, PORTRAIT_RATIO } from "@/components/steel/card-face";
import { researchOnce } from "@/game/research";
import { projectMonth, SAVE_KEY, useGame } from "@/game/store";
import type { Layer, NationId } from "@/game/types";
import { writeBulletin } from "@/lib/dossier.functions";
import { openFeed30, openHero30, type FeedPlay } from "./hero30";
import { cardSpec } from "@/game/cards";
import { dossierFor, type Dossier } from "@/game/history-dossier";
import { LiveMap } from "./live-map";
import { Btn, Field, Panel } from "./bits";
import { SerialTeaser } from "./serial";

function Resources() {
  const s = useGame();
  return (
    <div className="grid grid-cols-4 gap-3">
      <Field k="鋼" v={s.steel} />
      <Field k="油" v={s.oil} />
      <Field k="膠" v={s.rubber} />
      <Field k="鋁" v={s.alu} />
      <Field k="人" v={s.mp} />
      <Field k="政" v={s.pp} />
      <Field k="補" v={s.supply} />
      <Field k="裝" v={s.eq} />
    </div>
  );
}

function DailyCard() {
  const [page, setPage] = useState<DailyPage | null>(null);
  useEffect(() => {
    let cancel = false;
    setPage(deskPage(todayKey()));
    void loadDaily().then((next) => {
      if (!cancel) setPage(next);
    });
    return () => {
      cancel = true;
    };
  }, []);
  if (!page) return null;
  return (
    <Panel>
      <p className="text-xs text-subtle">
        {page.source === "llm" ? "今日劇本 · MiniMax" : "今日劇本 · 真實索引"} · {page.k}
      </p>
      <h2 className="mt-1 font-display text-xl">{page.t}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{page.b}</p>
    </Panel>
  );
}

function NeedLine() {
  return (
    <div className="grid gap-4">
      <div>
        <p className="text-xs tracking-widest text-accent">Cu · Te</p>
        <h1 className="mt-2 font-display text-3xl">還沒有時間線</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">總部、軍工和戰役要先從一九一四年選一個國家。歷史和鑑賞可以先看。</p>
      </div>
      <Btn kind="primary" onClick={() => useGame.getState().setScreen("title")}>
        回到封面
      </Btn>
      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={() => useGame.getState().setScreen("history")}>歷史</Btn>
        <Btn onClick={() => useGame.getState().setScreen("gallery")}>軍武鑑賞</Btn>
      </div>
    </div>
  );
}

export function Hq() {
  const s = useGame();
  const setScreen = useGame((st) => st.setScreen);
  if (!s.nation) return <NeedLine />;
  return (
    <div className="grid gap-4">
      <div>
        <p className="text-xs text-subtle">
          {s.y}年{s.m}月 · {difficultyLabel(s.difficulty)}
        </p>
        <h1 className="font-display text-3xl">{nationTitle(s.nation, s.modifiers)}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">先出卡，再翻歷史。三十秒玩法已取消。</p>
      </div>
      <DailyCard />
      {s.chronicle.length ? (
        <Panel>
          <p className="text-xs text-subtle">入役紀事</p>
          <ul className="mt-2 grid gap-2">
            {s.chronicle.map((line) => (
              <li key={line} className="text-sm leading-relaxed text-muted">
                {line}
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <Panel>
          <p className="text-xs text-subtle">{s.y} 年已在役的一部分</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {serviceThisYear(s.y)
              .map((u) => u.name)
              .slice(0, 8)
              .join("、") || "這一年沒有新的制式裝備寫進名冊。舊械仍在編制裡。"}
          </p>
        </Panel>
      )}
      <Panel>
        <Resources />
        <p className="mt-3 text-xs text-subtle">
          民用 {s.civ} · 軍用 {s.mil}
          {s.modifiers.includes("isolation") ? " · 孤立主義" : ""}
          {s.modifiers.includes("purge") ? " · 軍官團受創" : ""}
          {s.modifiers.includes("rivalry") ? " · 陸海軍不和" : ""}
          {s.modifiers.includes("radar") ? " · 雷達" : ""}
        </p>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={() => setScreen("history")}>歷史</Btn>
        <Btn onClick={() => setScreen("gallery")}>軍武鑑賞</Btn>
        <Btn onClick={() => setScreen("focus")}>國家專注</Btn>
        <Btn onClick={() => setScreen("lecture")}>講堂</Btn>
        <Btn onClick={() => setScreen("industry")}>軍工</Btn>
      </div>
      <Panel>
        <p className="text-sm text-muted">難度可隨時改，下一場戰鬥生效。</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {(["arcade", "realistic", "simulator"] as const).map((d) => (
            <Btn key={d} kind={s.difficulty === d ? "primary" : "ghost"} onClick={() => useGame.getState().setDifficulty(d)}>
              {difficultyLabel(d)}
            </Btn>
          ))}
        </div>
      </Panel>
      <div className="flex gap-2">
        <Btn
          kind="quiet"
          onClick={() => {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return;
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
            a.download = "copper-tellurium.json";
            a.click();
          }}
        >
          匯出
        </Btn>
        <label className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm text-muted">
          匯入
          <input
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const data = JSON.parse(await file.text()) as { version?: number };
                if (!data || typeof data.version !== "number") throw new Error("bad");
                useGame.getState().importData(data);
              } catch {
                useGame.setState({ toast: "這份時間線讀不了。" });
              }
            }}
          />
        </label>
        <Btn kind="quiet" onClick={() => useGame.getState().abandon()}>
          捨棄時間線
        </Btn>
      </div>
    </div>
  );
}

export function Industry() {
  const s = useGame();
  const lines = projectMonth(s);
  const [filing, setFiling] = useState(false);
  if (!s.nation) return <NeedLine />;
  return (
    <div className="grid gap-4">
      <h1 className="font-display text-3xl">軍工</h1>
      <Panel>
        <Resources />
      </Panel>
      <Panel>
        <p className="text-sm text-fg">工廠</p>
        <p className="mt-1 text-sm text-muted">民用建造與貿易，軍用變成裝備存量。轉產會花一點鋼。</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="font-mono tabular-nums">民 {s.civ}</span>
          <div className="flex gap-2">
            <Btn onClick={() => useGame.getState().convert(false)}>轉民用</Btn>
            <Btn onClick={() => useGame.getState().convert(true)}>轉軍用</Btn>
          </div>
          <span className="font-mono tabular-nums">軍 {s.mil}</span>
        </div>
      </Panel>
      <Panel>
        <p className="text-sm">貿易</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Btn onClick={() => useGame.getState().trade("oil")}>4 鋼換 3 油</Btn>
          <Btn onClick={() => useGame.getState().trade("rubber")}>4 鋼換 2 膠</Btn>
        </div>
      </Panel>
      <Panel>
        <p className="text-sm">下一個月</p>
        <ul className="mt-2 grid gap-1 text-sm text-muted">
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <div className="mt-3 grid gap-2">
          <Btn
            kind={s.autoResearch ? "primary" : "ghost"}
            onClick={() => useGame.getState().setAutoResearch(!s.autoResearch)}
          >
            {s.autoResearch ? "推進時自動考證：開" : "推進時自動考證：關"}
          </Btn>
          <Btn
            testid="btn-month"
            kind="primary"
            disabled={filing}
            onClick={() => {
              const g = useGame.getState();
              const auto = g.autoResearch;
              const nation = g.nation;
              const layer: Layer = (["land", "air", "sea"] as const)[g.m % 3] ?? "land";
              g.advanceMonth();
              if (!auto || !nation) return;
              setFiling(true);
              void researchOnce(nation, layer, { quietCooldown: true }).finally(() => setFiling(false));
            }}
          >
            {filing ? "考證中" : "推進一個月"}
          </Btn>
        </div>
      </Panel>
    </div>
  );
}

export function Template() {
  const s = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const [span, setSpan] = useState<"now" | "all">("now");
  if (!s.nation) return <NeedLine />;
  const owned = s.owned
    .map((id) => getDef(id))
    .filter((u) => u != null);
  const shop = [...allCatalog(), ...s.extras].filter((u) => {
    if (s.owned.includes(u.id)) return false;
    if (span === "all") return true;
    if (s.extras.some((e) => e.id === u.id)) return true;
    return u.year >= s.y - 3 && u.year <= s.y + 1;
  });
  const detail = open ? getDef(open) : undefined;
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-display text-3xl">編制</h1>
        <p className="mt-1 text-sm text-muted">六個位置。同一鋼印最多兩件。海陸空要對得上戰區。</p>
        <p className="mt-1 font-mono text-xs text-subtle">目前 {s.template.length} / 6</p>
      </div>
      <div className="grid gap-2">
        {owned.map((u) => {
          if (!u) return null;
          const count = s.template.filter((id) => id === u.id).length;
          return (
            <Panel key={u.id}>
              <button type="button" className="w-full text-left" onClick={() => setOpen(open === u.id ? null : u.id)}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{u.name}</span>
                  <span className="text-xs text-subtle">
                    {layerName(u.layer)} · {u.year}
                    {u.year > s.y + 1 ? " · 超前" : ""}
                  </span>
                </div>
                <p className="text-xs text-muted">{u.designation}</p>
              </button>
              <div className="mt-3 flex items-center gap-2">
                <Btn onClick={() => useGame.getState().adjustTemplate(u.id, -1)}>減</Btn>
                <span className="font-mono tabular-nums">{count}</span>
                <Btn onClick={() => useGame.getState().adjustTemplate(u.id, 1)}>加</Btn>
              </div>
            </Panel>
          );
        })}
      </div>
      {detail ? (
        <Panel>
          <p className="font-display text-xl">{detail.name}</p>
          <p className="text-xs text-subtle">{detail.epithet}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{detail.history}</p>
          <p className="mt-2 text-sm text-fg">「{detail.voice}」</p>
          <p className="mt-2 text-xs text-subtle">
            {detail.skill.name}：{detail.skill.blurb}
          </p>
        </Panel>
      ) : null}
      <h2 className="font-display text-xl">可列裝</h2>
      <Btn kind={span === "now" ? "primary" : "ghost"} onClick={() => setSpan((v) => (v === "now" ? "all" : "now"))}>
        {span === "now" ? "只看前後幾年" : "全部圖紙與舊械"}
      </Btn>
      <div className="grid gap-2">
        {shop.map((u) => (
          <div key={u.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm">{u.name}</p>
              <p className="text-xs text-subtle">
                {kindName(u.kind)} · {u.year}
                {u.year > s.y + 1 ? " · 圖紙" : ""} · {buyCost(u, s.y)} 裝
              </p>
            </div>
            <Btn onClick={() => useGame.getState().buy(u.id)}>列裝</Btn>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FocusScreen() {
  const s = useGame();
  if (!s.nation) return <NeedLine />;
  const list = FOCUSES.filter((f) => f.nation === s.nation);
  return (
    <div className="grid gap-3">
      <h1 className="font-display text-3xl">國家專注</h1>
      <p className="text-sm text-muted">一個月推進一次。標成岔路的選項會跟歷史路線互斥。</p>
      {list.map((f) => {
        const done = s.focuses.includes(f.id);
        const current = s.focusId === f.id;
        return (
          <Panel key={f.id}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-medium">
                {f.name}
                {f.alt ? " · 岔路" : ""}
              </h2>
              <span className="text-xs text-subtle">{done ? "完成" : current ? `剩餘 ${s.focusLeft} 月` : `${f.cost} 月`}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{f.blurb}</p>
            {!done && !current ? (
              <div className="mt-3">
                <Btn onClick={() => useGame.getState().startFocus(f.id)}>開始</Btn>
              </div>
            ) : null}
          </Panel>
        );
      })}
    </div>
  );
}

export function MapScreen() {
  const s = useGame();
  const [feed, setFeed] = useState<FeedPlay[]>([]);
  useEffect(() => {
    void fetch(`${import.meta.env.BASE_URL}feed.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setFeed(toFeed(data)))
      .catch(() => undefined);
  }, []);
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl">三十秒</h1>
        <Btn onClick={() => useGame.getState().setScreen("title")}>封面</Btn>
      </div>
      <p className="text-sm text-muted">一張圖看戰場。點關卡再走三十秒。</p>
      <div className="h-64 overflow-hidden rounded-3xl">
        <LiveMap theater="西線" label="戰役地圖" />
      </div>
      {feed.map((n) => (
        <Panel key={n.id}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-medium">{n.name}</h2>
            <span className="font-mono text-xs text-subtle">{n.y}</span>
          </div>
          <p className="mt-1 text-xs text-subtle">自動戰役 · {n.kitName}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{n.brief}</p>
          <div className="mt-3">
            <Btn kind="primary" onClick={() => openFeed30(n)}>
              三十秒
            </Btn>
          </div>
        </Panel>
      ))}
      {NODES.map((n) => (
        <Panel key={n.id}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-medium">{n.name}</h2>
            <span className="font-mono text-xs text-subtle">
              {n.y}.{String(n.m).padStart(2, "0")}
            </span>
          </div>
          <p className="mt-1 text-xs text-subtle">
            {n.theater} · {n.layers.map(layerName).join(" / ")}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{n.brief}</p>
          <div className="mt-3">
            <Btn testid={`node-${n.id}`} kind="primary" onClick={() => openHero30(n.id)}>
              {s.won.includes(n.id) ? "再走三十秒" : "三十秒"}
            </Btn>
          </div>
        </Panel>
      ))}
    </div>
  );
}

export function Codex() {
  const s = useGame();
  const [nation, setNation] = useState<NationId>(s.nation ?? "us");
  const [layer, setLayer] = useState<Layer>("land");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const left = ARCHIVES.filter((a) => !s.archiveSeen.includes(a.id)).length;
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-display text-3xl">檔案室</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          館藏一次揭一件。即時考證沒有件數上限，但每次只問一件、且要歇一下，避免一次燒光配額。考到的裝備進編制，用裝備存量列裝。鋼印是成年軍官的聲音。
        </p>
      </div>
      <Panel>
        <p className="text-sm">館藏還剩 {left} 件</p>
        <div className="mt-3">
          <Btn testid="btn-archive" kind="primary" onClick={() => useGame.getState().revealArchive()}>
            揭開下一件（4 裝）
          </Btn>
        </div>
      </Panel>
      <Panel>
        <p className="text-sm">即時考證</p>
        <p className="mt-1 text-xs text-subtle">已考證 {s.aiCount} 件。可一直問下去。</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-xs text-subtle">
            國家
            <select
              className="min-h-11 rounded-lg border border-line bg-bg px-2 text-sm text-fg"
              value={nation}
              onChange={(e) => setNation(e.target.value as NationId)}
            >
              {(Object.keys(NATIONS) as NationId[]).map((id) => (
                <option key={id} value={id}>
                  {NATIONS[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-xs text-subtle">
            領域
            <select
              className="min-h-11 rounded-lg border border-line bg-bg px-2 text-sm text-fg"
              value={layer}
              onChange={(e) => setLayer(e.target.value as Layer)}
            >
              <option value="land">陸</option>
              <option value="air">空</option>
              <option value="sea">海</option>
            </select>
          </label>
        </div>
        <div className="mt-3">
          <Btn
            testid="btn-ai"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setNote("");
              void researchOnce(nation, layer)
                .then((res) => {
                  if (!res.ok) setNote(res.error);
                  else setNote(`已考證：${res.name}。${res.history}`);
                })
                .finally(() => setBusy(false));
            }}
          >
            {busy ? "查閱中" : "考證一件"}
          </Btn>
        </div>
        {note ? <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p> : null}
      </Panel>
      <div className="grid gap-2">
        {s.extras.map((u) => (
          <Panel key={u.id}>
            <p className="font-medium">{u.name}</p>
            <p className="text-xs text-subtle">
              {u.designation} · {u.year} · {NATIONS[u.nation].name}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{u.history}</p>
          </Panel>
        ))}
      </div>
    </div>
  );
}

export function Lecture() {
  const claimed = useGame((s) => s.lectureClaimed);
  const [pick, setPick] = useState<Record<number, number>>({});
  return (
    <div className="grid gap-4">
      <div>
        <p className="text-xs text-subtle">講堂 · 風格取自袁騰飛的歷史講授，不是官方課程</p>
        <h1 className="font-display text-3xl">諸兵種，不是名冊</h1>
      </div>
      <h2 className="text-sm text-subtle">專家大致共用的五個模型</h2>
      {MODELS.map((m) => (
        <Panel key={m.t}>
          <h3 className="font-medium">{m.t}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{m.d}</p>
        </Panel>
      ))}
      <h2 className="text-sm text-subtle">三個真正的分歧</h2>
      {DISPUTES.map((d) => (
        <Panel key={d.t}>
          <h3 className="font-medium">{d.t}</h3>
          <p className="mt-2 text-sm leading-relaxed text-fg">{d.a}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.b}</p>
        </Panel>
      ))}
      <h2 className="text-sm text-subtle">十個能分開背誦與理解的問題</h2>
      {QUIZ.map((q, i) => (
        <Panel key={q.q}>
          <p className="text-sm leading-relaxed">{q.q}</p>
          <div className="mt-2 grid gap-2">
            {q.choices.map((c, ci) => (
              <Btn key={c} kind={pick[i] === ci ? "primary" : "ghost"} onClick={() => setPick((p) => ({ ...p, [i]: ci }))}>
                {c}
              </Btn>
            ))}
          </div>
          {pick[i] != null ? <p className="mt-2 text-sm text-muted">{q.why}</p> : null}
        </Panel>
      ))}
      <Btn kind="primary" disabled={claimed} onClick={() => useGame.getState().claimLecture()}>
        {claimed ? "筆記已收下" : "我讀完了"}
      </Btn>
    </div>
  );
}

export function Debrief() {
  const result = useGame((s) => s.lastResult);
  const [busy, setBusy] = useState(false);
  const nation = useGame((s) => s.nation);
  if (!result) return null;
  const q = QUIZ[result.quiz];
  return (
    <div className="grid gap-4">
      <p className="text-xs text-subtle">{result.win ? "戰報" : "中止"}</p>
      <h1 className="font-display text-3xl">{result.name}</h1>
      <Panel>
        <p className="text-sm leading-relaxed">{result.bulletin}</p>
        <div className="mt-3">
          <Btn
            disabled={busy}
            onClick={() => {
              const s = useGame.getState();
              if (Date.now() - s.lastAiAt < 40000) {
                useGame.setState({ toast: "檔案室需要歇一下。" });
                return;
              }
              setBusy(true);
              void writeBulletin({
                data: {
                  headline: result.name,
                  win: result.win,
                  nation: nation ? NATIONS[nation].name : "觀察員",
                },
              })
                .then((res) => {
                  if (!res.ok) useGame.setState({ toast: res.error });
                  else useGame.getState().setBulletin(res.text);
                })
                .catch(() => useGame.setState({ toast: "戰報沒有寫成。" }))
                .finally(() => setBusy(false));
            }}
          >
            {busy ? "撰寫中" : "請檔案室改寫戰報"}
          </Btn>
        </div>
      </Panel>
      {result.reward ? (
        <p className="font-mono text-sm tabular-nums text-muted">
          鋼 +{result.reward.steel} · 裝 +{result.reward.eq} · 政 +{result.reward.pp} · 油 +{result.reward.oil}
        </p>
      ) : (
        <p className="text-sm text-muted">{result.win ? "這場不再發獎。" : "人力與補給受損。"}</p>
      )}
      <Panel>
        {result.lines.map((l) => (
          <p key={l} className="text-xs leading-relaxed text-muted">
            {l}
          </p>
        ))}
      </Panel>
      {q ? (
        <Panel>
          <p className="text-sm leading-relaxed">{q.q}</p>
          <div className="mt-2 grid gap-2">
            {q.choices.map((c, i) => (
              <Btn key={c} kind={result.picked === i ? "primary" : "ghost"} disabled={result.picked !== null} onClick={() => useGame.getState().pickQuiz(i)}>
                {c}
              </Btn>
            ))}
          </div>
          {result.picked !== null ? (
            <p className="mt-2 text-sm text-muted">
              {result.picked === q.a ? "這是結構，不是口號。" : "再看一次解釋。"} {q.why}
            </p>
          ) : null}
        </Panel>
      ) : null}
      {isPrologue(result.nodeId) && !nation ? (
        result.win ? (
          nextPrologue(result.nodeId) ? (
            <Btn
              testid="btn-back-map"
              kind="primary"
              onClick={() => openHero30(nextPrologue(result.nodeId)!)}
            >
              下一章 · {getNode(nextPrologue(result.nodeId)!)?.name}
            </Btn>
          ) : (
            <Btn testid="btn-back-map" kind="primary" onClick={() => useGame.getState().setScreen("nation")}>
              選擇國家
            </Btn>
          )
        ) : (
          <Btn testid="btn-back-map" kind="primary" onClick={() => openHero30(result.nodeId)}>
            再攻一次
          </Btn>
        )
      ) : (
        <Btn testid="btn-back-map" kind="primary" onClick={() => useGame.getState().setScreen("map")}>
          回到戰役
        </Btn>
      )}
    </div>
  );
}

const ERAS: { id: string; name: string; from: number; to: number; lead: string }[] = [
  { id: "bc", name: "公元前", from: -99999, to: -1, lead: "方陣、長矛、戰車。城破以前先看糧道。" },
  { id: "early", name: "公元至一四九九", from: 0, to: 1499, lead: "弩、長弓、攻城器。騎兵改變會戰，城牆仍在。" },
  { id: "earlymodern", name: "一五〇〇至一七九九", from: 1500, to: 1799, lead: "火繩槍、輪發槍、線列。砲開始拆城。" },
  { id: "c19", name: "一八〇〇至一九一三", from: 1800, to: 1913, lead: "燧發槍、線膛砲、蒸汽鐵甲。鐵路把兵送出去。" },
  { id: "wwi", name: "一九一四至一九一八", from: 1914, to: 1918, lead: "動員表比將軍準時。機槍、鐵絲網、鐵路與彈藥庫，比白刃先決定。" },
  { id: "inter", name: "戰間期", from: 1919, to: 1935, lead: "停火沒有停掉產能。條約把石油、橡膠、鋼與船臺寫成下一場戰爭的理由。" },
  { id: "ww2", name: "一九三六至一九四五", from: 1936, to: 1945, lead: "油、護航距離與產量開始比單件名器重要。要害仍是彈藥、動力與乘員。" },
  { id: "cold", name: "冷戰", from: 1946, to: 1990, lead: "核威懾讓大國不敢直接對撞。局部戰爭仍用步槍、戰車與噴射機。這裡不計算爆心。" },
  { id: "now", name: "一九九一以後", from: 1991, to: 9999, lead: "夜視、精確導引與數據鏈沒有取消油料和維修。鏈路斷了，無人機就不是武器。" },
];

const REGIONS = [
  { id: "all", name: "全部地區" },
  { id: "east", name: "東亞" },
  { id: "europe", name: "歐洲" },
  { id: "mideast", name: "中東與北非" },
  { id: "south", name: "南亞" },
  { id: "americas", name: "美洲" },
  { id: "africa", name: "非洲" },
  { id: "other", name: "其他" },
] as const;

function regionOf(name: string) {
  const rules: [typeof REGIONS[number]["id"], string[]][] = [
    ["east", ["中國", "漢", "唐", "宋", "明", "清", "日本", "朝鮮", "蒙古", "匈奴", "契丹", "女真", "金朝", "遼", "西夏", "越南", "安南", "高句麗", "新羅", "百濟", "琉球", "台灣", "臺灣", "滿洲", "北伐", "抗日", "中原", "鴉片"]],
    ["europe", ["羅馬", "希臘", "英國", "法國", "德", "俄", "波蘭", "西班牙", "意大利", "義大利", "奧地利", "普魯士", "拜占庭", "瑞典", "丹麥", "荷蘭", "比利時", "芬蘭", "愛爾蘭", "葡萄牙", "匈牙利", "拿破崙", "反法", "巴爾幹", "塞爾維亞", "克里米亞"]],
    ["mideast", ["埃及", "波斯", "阿拉伯", "奧斯曼", "土耳其", "以色列", "伊拉克", "敘利亞", "伊朗", "巴比倫", "亞述", "赫梯", "巴勒斯坦", "黎巴嫩", "約旦", "也門", "沙特"]],
    ["south", ["印度", "馬拉塔", "莫卧兒", "莫臥兒", "錫克", "巴基斯坦", "孟加拉", "阿富汗", "尼泊爾", "斯里蘭卡"]],
    ["americas", ["美國", "墨西哥", "阿根廷", "智利", "秘魯", "巴西", "加拿大", "古巴", "印加", "阿茲特克", "哥倫比亞", "委內瑞拉"]],
    ["africa", ["衣索", "埃塞", "南非", "剛果", "安哥拉", "奈及利亞", "尼日利亞", "蘇丹", "摩洛哥", "阿爾及利亞", "突尼斯", "迦太基", "祖魯", "馬里"]],
  ];
  for (const [id, words] of rules) if (words.some((w) => name.includes(w))) return id;
  return "other";
}

function historicalYear(year: number) {
  return year < 0 ? `公元前${-year}` : `公元${year}`;
}

function useHistoryStats() {
  const [stats, setStats] = useState<{ total: number; written: number }>({ total: 0, written: 0 });
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetch(`${import.meta.env.BASE_URL}war-index.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${import.meta.env.BASE_URL}feed.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([index, feed]) => {
        const names = new Set<string>(
          ((index?.wars ?? []) as { name?: string }[]).map((war) => war.name).filter((name): name is string => Boolean(name)),
        );
        const written = new Set<string>([
          ...NODES.map((node) => node.name),
          ...((feed?.items ?? []) as { battle?: { name?: string } }[]).map((item) => item.battle?.name ?? ""),
        ].filter((name) => name && names.has(name)));
        if (!cancelled) setStats({ total: names.size, written: written.size });
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  return stats;
}

export function History() {
  const nation = useGame((s) => s.nation);
  const [extra, setExtra] = useState<FeedPlay[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  // The dossier is a file of its own now -- eight sections in two languages
  // for every campaign, and the feed holds a brief for all of them. It is
  // fetched when a campaign is opened rather than with the list.
  const [dossiers, setDossiers] = useState<Record<string, Dossier>>({});
  const [asking, setAsking] = useState<Record<string, boolean>>({});
  // The 1900+ scenarios of the history screen are not cards in the feed, so
  // their full text lives in its own file and is found by name.
  const [nodeUrls, setNodeUrls] = useState<Record<string, string>>({});
  // The whole pool of wars the source lists document, so the page can say
  // how much of it has been written and show the rest.
  const [pool, setPool] = useState<{ y: number; name: string }[]>([]);
  const [showPool, setShowPool] = useState(false);
  // The newest era opens first: the reader wants the latest, not the oldest.
  const [eraId, setEraId] = useState(ERAS[ERAS.length - 1]!.id);
  const [region, setRegion] = useState<(typeof REGIONS)[number]["id"]>("all");
  const [page, setPage] = useState(0);
  useEffect(() => {
    void fetch(`${import.meta.env.BASE_URL}feed.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setExtra(toFeed(data)))
      .catch(() => undefined);
    void fetch(`${import.meta.env.BASE_URL}history-dossiers.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setNodeUrls((data ?? {}) as Record<string, string>))
      .catch(() => undefined);
    void fetch(`${import.meta.env.BASE_URL}war-index.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const wars = (data?.wars ?? []) as { y?: number; name?: string }[];
        setPool(
          wars
            .filter((w) => typeof w.y === "number" && w.name)
            .map((w) => ({ y: w.y as number, name: w.name as string })),
        );
      })
      .catch(() => undefined);
  }, []);
  const written = new Set([...NODES.map((n) => n.name), ...extra.map((n) => n.name)]);
  const uniquePool = [...new Map(pool.map((w) => [w.name, w])).values()];
  const poolNames = new Set(uniquePool.map((w) => w.name));
  const writtenInPool = [...written].filter((name) => poolNames.has(name)).length;
  const unwritten = uniquePool.filter((w) => !written.has(w.name)).sort((a, b) => b.y - a.y);
  // A scenario that is also a card in the feed is shown once, as the card:
  // the card carries the real full text and the portrait.
  const feedNames = new Set(extra.map((n) => n.name));
  const events = [
    { y: 1914, m: 6, t: "薩拉熱窩以後", b: "各國按動員表前進。這一週比任何一次白刃衝鋒更早決定。", play: null as FeedPlay | null },
    { y: 1919, m: 6, t: "凡爾賽", b: "帳單寫進條約。產能還在，下一場戰爭的理由也寫好了。", play: null },
    { y: 1945, m: 8, t: "威懾寫進名冊", b: "核武是天花板，不是這一關的傷害數字，也不寫製造。", play: null },
    ...NODES.map((n) => ({ y: n.y, m: n.m, t: n.name, b: n.brief, play: null as FeedPlay | null })),
    ...extra.map((n) => ({ y: n.y, m: 1, t: n.name, b: n.brief, play: n })),
  ]
    .filter((e) => e.play || !feedNames.has(e.t))
    .sort((a, b) => b.y - a.y || b.m - a.m);

  const picked = events.find((e) => `${e.y}-${e.t}` === open);
  // A feed card brings its own file; a scenario war is found by name.
  const pickedId = picked?.play?.id ?? (picked ? `node:${picked.t}` : undefined);
  const pickedUrl = picked?.play?.dossierUrl ?? (picked ? nodeUrls[picked.t] : undefined);
  useEffect(() => {
    if (!pickedId || !pickedUrl) return;
    if (dossiers[pickedId] || asking[pickedId]) return;
    setAsking((prev) => ({ ...prev, [pickedId]: true }));
    void fetch(`${import.meta.env.BASE_URL}${pickedUrl}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d) setDossiers((prev) => ({ ...prev, [pickedId]: d as Dossier }));
      })
      .catch(() => undefined)
      .finally(() => setAsking((prev) => ({ ...prev, [pickedId]: false })));
  }, [pickedId, pickedUrl, dossiers, asking, nodeUrls]);
  if (picked) {
    const d: Dossier =
      (picked.play ? dossiers[picked.play.id] : undefined) ??
      dossiers[`node:${picked.t}`] ??
      picked.play?.dossier ??
      dossierFor(picked.t, picked.b, picked.y);
    const zh = [d.countries, d.people, d.kits, d.tactics, d.data, d.cause, d.impact, d.result].join("");
    const notedKit = picked.play ?? (d.kit?.year != null ? {
      designation: d.kit.designation || d.kit.name || "條目所述裝備",
      year: d.kit.year,
    } : null);
    return (
      <div className="grid gap-3">
        <Btn onClick={() => setOpen(null)}>返回列表</Btn>
        <h1 className="font-display text-3xl">{picked.t}</h1>
        <p className="font-mono text-xs text-subtle">戰役年份 {historicalYear(picked.y)} · {zh.length} 字</p>
        {notedKit ? (
          <p className="text-xs leading-relaxed text-subtle">條目所述兵器：{notedKit.designation}，列裝年 {historicalYear(notedKit.year)}。列裝年份只標示型號服役年代，不單獨證明該型號曾參與本場戰役。</p>
        ) : (
          <p className="text-xs leading-relaxed text-subtle">軍武與機械欄記錄條目所述裝備；型號年份與戰役年份是不同資料。</p>
        )}
        <div className="h-56 overflow-hidden rounded-2xl">
          <LiveMap
            theater={d.theater || d.battle?.theater || picked.play?.theater || "西線"}
            place={d.place ?? picked.play?.place}
            label={picked.t}
          />
        </div>
        <Panel>
          <p className="text-xs text-subtle">English</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">{String("en" in d ? d.en : d.resultEn)}</p>
        </Panel>
        {([
          ["國家與地理", d.countries, d.countriesEn],
          ["人物", d.people, d.peopleEn],
          ["軍武與機械", d.kits, d.kitsEn],
          ["戰術", d.tactics, d.tacticsEn],
          ["數據", d.data, d.dataEn],
          ["成因", d.cause, d.causeEn],
          ["影響", d.impact, d.impactEn],
          ["結果", d.result, d.resultEn],
        ] as const).map(([title, zh, en]) => (
          <Panel key={title}>
            <h2 className="font-medium">{title}{title === "軍武與機械" ? " · 條目所述" : ""}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{zh}</p>
            <p className="mt-2 text-sm leading-relaxed text-subtle">{en}</p>
          </Panel>
        ))}
      </div>
    );
  }
  return (
    <div className="history-screen grid gap-5">
      <div>
        <h1 className="font-display text-3xl">歷史</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          從上古排到鏈路。只寫部隊與裝備，不寫平民。來源總池有
          <b className="text-accent">{new Set(pool.map((w) => w.name)).size || "載入中"}</b>{" "}
          場，取自
          <a className="text-accent" href="https://zh.wikipedia.org/wiki/%E6%88%98%E4%BA%89%E5%88%97%E8%A1%A8">中文維基戰爭列表</a>
          及其按世紀分出的各頁；已寫的每場都有裝備同中英雙語全文。
        </p>
        {pool.length ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-subtle">
              已有全文 {writtenInPool} / 收錄 {poolNames.size} 場
            </span>
            <Btn onClick={() => setShowPool((v) => !v)}>
                {showPool ? "收起未寫嘅戰爭" : `睇未寫嘅 ${poolNames.size - writtenInPool} 場`}
            </Btn>
          </div>
        ) : null}
      </div>
      {(() => {
        const era = ERAS.find((e) => e.id === eraId) ?? ERAS[0]!;
        const writtenNames = new Set(events.map((e) => e.t));
        const rows = [
          ...events.map((e) => ({ ...e, written: Boolean(e.play) })),
          ...uniquePool
            .filter((w) => !writtenNames.has(w.name))
            .map((w) => ({ y: w.y, m: 1, t: w.name, b: "尚未寫全文。", play: null as FeedPlay | null, written: false })),
        ]
          .filter((e) => e.y >= era.from && e.y <= era.to)
          .filter((e) => region === "all" || regionOf(e.t) === region)
          .sort((a, b) => b.y - a.y || a.t.localeCompare(b.t, "zh-Hant"));
        const pageSize = 20;
        const pages = Math.max(1, Math.ceil(rows.length / pageSize));
        const safePage = Math.min(page, pages - 1);
        const slice = rows.slice(safePage * pageSize, safePage * pageSize + pageSize);
        return (
          <section className="history-results grid gap-3">
            <div className="flex gap-2 overflow-x-auto">
              {[...ERAS].reverse().map((e) => (
                <Btn key={e.id} kind={eraId === e.id ? "primary" : "ghost"} onClick={() => { setEraId(e.id); setPage(0); }}>{e.name}</Btn>
              ))}
            </div>
            <div className="flex gap-2 overflow-x-auto">
              {REGIONS.map((r) => (
                <Btn key={r.id} kind={region === r.id ? "primary" : "ghost"} onClick={() => { setRegion(r.id); setPage(0); }}>{r.name}</Btn>
              ))}
            </div>
            <div>
              <h2 className="font-display text-xl">{era.name}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{era.lead} 本頁 {slice.length} / {rows.length} 場。</p>
            </div>
            {slice.map((e) => {
              const hasFullText = Boolean(e.play || NODES.some((node) => node.name === e.t));
              return (
              <Panel key={`${e.y}-${e.t}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-medium">{e.t}</h3>
                  <span className="font-mono text-xs text-subtle">{e.y < 0 ? `前${-e.y}` : e.y}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">{e.b}</p>
                {e.play ? <p className="mt-2 text-xs leading-relaxed text-subtle">戰役年份 {historicalYear(e.y)} · 型號列裝年 {historicalYear(e.play.year)}。列裝不等於參戰證明。</p> : null}
                <p className="mt-1 text-xs text-subtle">{REGIONS.find((r) => r.id === regionOf(e.t))?.name} · {hasFullText ? "有全文" : "待補全文"}</p>
                {hasFullText ? (
                  <div className="mt-3 flex gap-2">
                    <Btn kind="primary" onClick={() => setOpen(`${e.y}-${e.t}`)}>戰役全文</Btn>
                  </div>
                ) : null}
              </Panel>
            );})}
            <div className="flex items-center justify-between gap-2">
              <Btn onClick={() => setPage((p) => Math.max(0, p - 1))}>上一頁</Btn>
              <span className="font-mono text-xs text-subtle">{safePage + 1} / {pages}</span>
              <Btn onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}>下一頁</Btn>
            </div>
          </section>
        );
      })()}
      {!nation ? <Btn onClick={() => useGame.getState().setScreen("title")}>回到封面</Btn> : null}
    </div>
  );
}

function toFeed(data: { items?: { id?: string; battle?: { y?: number; name?: string; theater?: string; brief?: string }; kit?: { name?: string; designation?: string; year?: number; layer?: Layer; history?: string }; place?: { lng?: number; lat?: number } | null; dossier?: Dossier; dossierUrl?: string }[] } | null): FeedPlay[] {
  // One card per war. A build once appended the same war 34 times and the
  // grid showed 34 copies of one card, 34 of them without a full text.
  const seen = new Set<string>();
  return (data?.items ?? [])
    .filter((it) => it.battle?.name && it.kit?.name)
    .filter((it) => {
      const id = it.id || it.battle!.name!;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((it) => ({
      id: it.id || it.battle!.name!,
      y: it.battle!.y || it.kit!.year || 1914,
      name: it.battle!.name!,
      theater: it.battle!.theater || "戰場",
      brief: it.battle!.brief || it.kit!.history || "",
      kitName: it.kit!.name!,
      designation: it.kit!.designation || it.kit!.name!,
      year: it.kit!.year || it.battle!.y || 1914,
      layer: it.kit!.layer || "land",
      history: it.kit!.history || "",
      place: it.place ?? null,
      dossierUrl: it.dossierUrl,
      dossier: it.dossier,
    }));
}

/** Nations that only ever appear on a campaign card. */
const FEED_NATIONS: Record<string, string> = { gr: "希臘", tr: "鄂圖曼" };

function nationName(id: string): string {
  return NATIONS[id as NationId]?.name ?? FEED_NATIONS[id] ?? id;
}

const GALLERY_ERAS = [
  { id: "all", name: "全部" },
  { id: "p01", name: "公元前" },
  { id: "p11", name: "1000–1499" },
  { id: "p16", name: "1500–1799" },
  { id: "p19", name: "1800–1899" },
  { id: "wwi", name: "一戰" },
  { id: "inter", name: "戰間" },
  { id: "ww2", name: "二戰" },
  { id: "cold", name: "冷戰" },
  { id: "now", name: "現代" },
] as const;

function uniqueKits<T extends { designation?: string; name: string; added?: string }>(list: T[]) {
  const best = new Map<string, T>();
  for (const unit of list) {
    const key = (unit.designation || unit.name).trim().toLowerCase().replace(/\s+/g, " ");
    if (!key) continue;
    const prev = best.get(key);
    if (!prev || (unit.added || "") > (prev.added || "")) best.set(key, unit);
  }
  return [...best.values()];
}

function galleryEra(year: number, era: (typeof GALLERY_ERAS)[number]["id"]) {
  if (era === "all") return true;
  // The pre-1900 spans. A BC service date is a negative year, which is how
  // the catalog stores it and how the war index stores the battle.
  if (era === "p01") return year <= 0;
  if (era === "p11") return year > 0 && year <= 1499;
  if (era === "p16") return year > 1499 && year <= 1799;
  if (era === "p19") return year > 1799 && year <= 1899;
  // The buckets are a partition: every card falls into exactly one. The
  // first-world-war bucket used to be "everything before 1919", which now
  // swallows the four pre-1900 buckets, so it starts where they end.
  if (era === "wwi") return year >= 1900 && year <= 1918;
  if (era === "inter") return year >= 1919 && year <= 1935;
  if (era === "ww2") return year >= 1936 && year <= 1945;
  if (era === "cold") return year >= 1946 && year <= 1990;
  return year >= 1991;
}

type ArenaRound = {
  id: string;
  name: string;
  weapon: string;
  year: number;
  yearBasis?: "service_entry";
  text: string;
  /** The 立繪 of the weapon this girl is. */
  portrait?: string | null;
};

type ArenaThread = {
  id: string;
  title: string;
  war?: {
    name?: string;
    year?: number;
    month?: number | null;
    theater?: string;
    brief?: string;
    dossier?: string | null;
  };
  rounds: ArenaRound[];
};

type ArenaDay = {
  date: string;
  topic: { id: string; name: string; brief: string; board?: string; thread?: number | null; replies?: number };
  rounds: ArenaRound[];
  /** The war edition: one thread per written war. */
  threads?: ArenaThread[];
};

/**
 * The daily trash talk.
 *
 * Every round the fifty-five 兵器娘 argue about one topic of the day -- 軍工,
 * 科技, 機械, 時局, 新聞 -- using the real history of the weapon they are.
 * The lines are written by the agents themselves and published as
 * arena.json, so the page never invents anything the characters did not say.
 */
export function Arena() {
  const [warDays, setWarDays] = useState<ArenaDay[]>([]);
  const [chanDays, setChanDays] = useState<ArenaDay[]>([]);
  const [warId, setWarId] = useState<string | null>(null);
  const [chanId, setChanId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    // Two writers publish this page: the hourly 4chan threads (arena.json) and
    // the daily war board (arena-daily.json). They are two different shows, so
    // they get their own shelf instead of one mixed tab strip.
    const get = (file: string) =>
      fetch(`${import.meta.env.BASE_URL}${file}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
    void Promise.all([get("arena.json"), get("arena-daily.json")]).then(([hourly, daily]) => {
      const all = [
        ...((hourly?.days ?? []) as ArenaDay[]),
        ...((daily?.days ?? []) as ArenaDay[]),
      ]
        .filter((d, i, arr) => arr.findIndex((x) => x.date === d.date) === i)
        .sort((a, b) => b.date.localeCompare(a.date));
      const wars = all.filter((d) => d.threads?.length);
      const chans = all.filter((d) => !d.threads?.length);
      setWarDays(wars);
      setChanDays(chans);
      setWarId((cur) => cur ?? wars[0]?.date ?? null);
      setChanId((cur) => cur ?? chans[0]?.date ?? null);
      if (!all.length) setMissing(true);
    });
  }, []);

  const war = warDays.find((d) => d.date === warId) ?? warDays[0] ?? null;
  const chan = chanDays.find((d) => d.date === chanId) ?? chanDays[0] ?? null;

  return (
    <div className="grid gap-5">
      <div className="min-w-0">
        <h1 className="font-display text-3xl">每日筆戰</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          兵器娘自己開枱。上面係<b className="text-accent">每日戰爭互噴</b>：每場都係本站已經寫咗全文嘅戰爭，
          佢哋用自己打過嘅仗互相駁嘴；串內年份標示武器列裝年，戰役年份另列於標頭。下面係每鐘更新嘅 4chan 熱帖串。
        </p>
      </div>

      {missing ? (
        <Panel>
          <p className="text-sm text-muted">今日嘅筆戰仲未開台。寫手每輪出一批，出咗就會出現喺呢度。</p>
        </Panel>
      ) : null}

      {war ? (
        <section className="min-w-0">
          <div className="mb-2 flex items-baseline gap-3">
            <h2 className="font-display text-xl text-accent">每日戰爭互噴</h2>
            <span className="text-xs text-subtle">{war.topic.brief}</span>
          </div>
          {warDays.length > 1 ? (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {warDays.map((d) => {
                const first = d.threads?.[0]?.title ?? d.topic.name;
                const more = (d.threads?.length ?? 1) - 1;
                return (
                  <Btn
                    key={`${d.date}-${d.topic.id}`}
                    kind={d.date === war?.date ? "primary" : "ghost"}
                    className="shrink-0 whitespace-nowrap"
                    onClick={() => setWarId(d.date)}
                  >
                    {d.date.slice(5, 10)} {first}
                    {more > 0 ? ` +${more}` : ""}
                  </Btn>
                );
              })}
            </div>
          ) : null}
          <div className="grid gap-4">
            {(war.threads ?? []).map((t) => (
              <div key={t.id} className="lihkg-thread">
                <div className="lihkg-title">{t.title}</div>
                <p className="px-3 py-2 text-xs text-[#888]">
                  {t.war?.year ? `${t.war.year < 0 ? `前${-t.war.year}` : t.war.year} · ` : ""}
                  {t.war?.theater ?? ""}
                  {t.war?.dossier ? (
                    <>
                      {" "}
                      <a className="text-accent" href={`${import.meta.env.BASE_URL}${t.war.dossier}`} target="_blank" rel="noreferrer">
                        全文
                      </a>
                    </>
                  ) : null}
                </p>
                {t.rounds.map((r, i) => (
                  <ArenaPost key={r.id} round={r} floor={i + 1} last={i === t.rounds.length - 1} />
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {chan ? (
        <section className="min-w-0">
          <div className="mb-2 flex items-baseline gap-3">
            <h2 className="font-display text-xl">4chan 熱帖串</h2>
            <span className="text-xs text-subtle">每鐘開一串，答帖唔答自己</span>
          </div>
          {chanDays.length > 1 ? (
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {chanDays.map((d) => (
                <Btn key={`${d.date}-${d.topic.id}`} kind={d.date === chan?.date ? "primary" : "ghost"} className="shrink-0 whitespace-nowrap" onClick={() => setChanId(d.date)}>
                  {d.date.slice(5, 16)} {d.topic.name}
                </Btn>
              ))}
            </div>
          ) : null}
          <div className="lihkg-thread">
            <div className="lihkg-title">{chan.topic.name}</div>
            <p className="px-3 py-2 text-xs text-[#888]">
              {chan.topic.brief}
              {chan.topic.thread ? (
                <>
                  {" "}
                  <a className="text-accent" href={`https://boards.4chan.org/${chan.topic.board}/thread/${chan.topic.thread}`} target="_blank" rel="noreferrer">
                    原帖
                  </a>
                </>
              ) : null}
            </p>
            {[...(chan.rounds ?? [])].reverse().map((r) => (
              <ArenaPost key={r.id} round={r} floor={(chan.rounds ?? []).indexOf(r) + 1} last={false} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}


/** One post in a thread. */
function ArenaPost({ round, floor, last }: { round: ArenaRound; floor: number; last: boolean }) {
  const up = 8 + ((round.name.length * 7 + floor * 13) % 150);
  const replies = 1 + (floor % 6);
  const hue = (round.name.charCodeAt(0) * 47) % 360;
  return (
    <article className="lihkg-post">
      <div className="lihkg-meta">
        {round.portrait ? (
          <img
            src={`${import.meta.env.BASE_URL}${round.portrait}`}
            alt=""
            className="h-8 w-8 shrink-0 rounded-full border border-line object-cover"
          />
        ) : null}
        <span className="lihkg-floor">#{floor}{last ? " 最新" : ""}</span>
        <span className="lihkg-name" style={{ color: `hsl(${hue} 70% 70%)` }}>{round.name}</span>
        <span>· 列裝年 {historicalYear(round.year)}</span>
        <span className="ml-auto">👁 {20 + floor * 3}</span>
      </div>
      <p className="lihkg-body">{round.text}</p>
      <div className="lihkg-actions">
        <button type="button">↑ {up}</button>
        <button type="button">↓</button>
        <button type="button">↩ {replies}</button>
      </div>
    </article>
  );
}

type RoleDossier = {
  name?: string;
  designation?: string;
  historical_anchor?: { name?: string; year?: string | number; theater?: string; participation_status?: string; summary?: string; sources?: number[] };
  technical_profile?: {
    model?: string;
    data?: { label?: string; value?: string | number; certainty?: string; sources?: number[] }[];
    firepower?: string;
    protection?: string;
    mechanical_design?: string;
    combat_record?: { battle?: string; year?: string | number; role?: string; outcome?: string; sources?: number[] }[];
  };
  novel?: { title?: string; text?: string };
  han_character_count?: number;
  fiction_notice?: string;
  references?: { id: number; title: string; url: string; publisher?: string; supports?: string }[];
};

type RoleDossierIndex = { items?: { key: string; path: string }[]; novel_order?: string[] };

function roleDossierKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function Gallery() {
  const extras = useGame((s) => s.extras);
  const playing = useGame((s) => s.nation);
  const [layer, setLayer] = useState<Layer | "all">("all");
  const [era, setEra] = useState<(typeof GALLERY_ERAS)[number]["id"]>("all");
  const [pick, setPick] = useState<string | null>(null);
  const [feedKits, setFeedKits] = useState<ReturnType<typeof allCatalog>>([]);
  const [roleDossierPaths, setRoleDossierPaths] = useState<Record<string, string>>({});
  const [roleDossierOrder, setRoleDossierOrder] = useState<Record<string, number>>({});
  const [roleDossier, setRoleDossier] = useState<RoleDossier | null>(null);
  const [roleDossierLoading, setRoleDossierLoading] = useState(true);
  useEffect(() => {
    void fetch(`${import.meta.env.BASE_URL}feed.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: { id: string; added?: string; kit?: { name: string; designation: string; year: number; yearBasis?: "service_entry"; nation: NationId; layer: Layer; history: string; portrait?: string } }[] } | null) => {
        const rows = (data?.items ?? [])
          .filter((it) => it.kit?.name)
          .map((it) => ({
            id: `feed-${it.id}`,
            added: it.added || "",
            name: it.kit!.name,
            designation: it.kit!.designation,
            epithet: "每小時考證",
            // "gr" and "tr" are campaign-only nations: the game roster has no
            // campaign for them, but a campaign card still needs to say which
            // country the weapon belongs to.
            nation: (["de", "us", "ussr", "uk", "jp", "cn", "fr", "it", "se", "il", "gr", "tr"].includes(it.kit!.nation) ? it.kit!.nation : "us") as NationId,
            layer: it.kit!.layer,
            kind: "infantry" as const,
            year: it.kit!.year,
            speed: "fast" as const,
            pen: 0,
            armor: 0,
            rof: 0,
            rounds: 0,
            targets: [it.kit!.layer],
            skill: { id: "salvo" as const, name: "考證", blurb: "每小時新增。", energy: 0 },
            voice: "這一件是 MiniMax 按年份補上的。",
            history: it.kit!.history,
            portrait: it.kit!.portrait,
          }));
        setFeedKits(rows);
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    let active = true;
    void fetch(`${import.meta.env.BASE_URL}characters/index.json`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RoleDossierIndex | null) => {
        if (!active) return;
        const items = data?.items ?? [];
        setRoleDossierPaths(Object.fromEntries(items.map((item) => [roleDossierKey(item.key), item.path])));
        const novelOrder = data?.novel_order ?? items.map((item) => item.key);
        setRoleDossierOrder(Object.fromEntries(novelOrder.map((key, index) => [roleDossierKey(key), index])));
        setRoleDossierLoading(false);
      })
      .catch(() => {
        if (active) setRoleDossierLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const units = uniqueKits([...allCatalog(), ...extras, ...feedKits])
    .filter((u) => (layer === "all" || u.layer === layer) && galleryEra(u.year, era))
    .sort((a, b) => {
      const orderA = roleDossierOrder[roleDossierKey(a.designation || a.name)] ?? Number.MAX_SAFE_INTEGER;
      const orderB = roleDossierOrder[roleDossierKey(b.designation || b.name)] ?? Number.MAX_SAFE_INTEGER;
      return orderA - orderB
        || ((b as { added?: string }).added || "").localeCompare((a as { added?: string }).added || "")
        || b.year - a.year;
    });
  const shown = units.find((u) => u.id === pick) ?? units[0];
  const spec = shown ? cardSpec(shown.id, shown.year, shown.history) : null;
  const dossierPath = shown ? roleDossierPaths[roleDossierKey(shown.designation || shown.name)] : undefined;
  useEffect(() => {
    let active = true;
    if (!dossierPath) {
      setRoleDossier(null);
      setRoleDossierLoading(false);
      return () => {
        active = false;
      };
    }
    setRoleDossierLoading(true);
    void fetch(`${import.meta.env.BASE_URL}${dossierPath}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RoleDossier | null) => {
        if (!active) return;
        setRoleDossier(data);
        setRoleDossierLoading(false);
      })
      .catch(() => {
        if (active) {
          setRoleDossier(null);
          setRoleDossierLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [dossierPath]);
  return (
    <div className="gallery-screen grid gap-4">
      <div>
        <h1 className="font-display text-3xl">軍武鑑賞</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">翻看型號、列裝年份和它在體系裡的位置。同一正式型號只留一張卡；年份是型號服役時間，不代表它參與某一場戰役。</p>
        <p className="mt-2 text-xs text-subtle">目前篩選結果：{units.length} 種型號</p>
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {(["all", "land", "air", "sea"] as const).map((l) => (
          <Btn key={l} kind={layer === l ? "primary" : "ghost"} onClick={() => setLayer(l)}>
            {l === "all" ? "全層" : layerName(l)}
          </Btn>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto">
        {GALLERY_ERAS.map((e) => (
          <Btn key={e.id} kind={era === e.id ? "primary" : "ghost"} onClick={() => setEra(e.id)}>
            {e.name}
          </Btn>
        ))}
      </div>
      {shown && spec ? (
        <div className="overflow-hidden rounded-3xl border border-accent bg-surface">
          <div className="flex items-center justify-between bg-accent px-3 py-2 text-accent-fg">
            <span className="text-xs">兵器娘卡</span>
            <span className="font-mono text-xs">列裝年 {historicalYear(shown.year)}</span>
          </div>
          <div className="w-full" style={{ aspectRatio: PORTRAIT_RATIO }}>
            <CardFace unit={shown} size="lg" />
          </div>
          <div className="border-t border-accent px-3 py-3">
            <h2 className="font-display text-3xl">{shown.name}</h2>
            <p className="text-sm text-muted">{shown.designation}</p>
            <p className="mt-1 text-xs text-subtle">{nationName(shown.nation)} · {layerName(shown.layer)} · {kindName(shown.kind)}</p>
          </div>
          <div className="grid gap-3 px-3 pb-4">
            <div>
              <p className="text-xs text-subtle">型號</p>
              <p className="mt-1 text-sm">{shown.designation}</p>
              <p className="text-sm text-muted">{kindName(shown.kind)} · 列裝年 {historicalYear(shown.year)}</p>
            </div>
            <div>
              <p className="text-xs text-subtle">原卡資料與遊戲刻度</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{spec.gun}</p>
              <p className="text-sm leading-relaxed text-muted">{spec.armor}</p>
              <p className="mt-1 text-sm">遊戲火力刻度 {shown.pen}</p>
              <p className="text-sm">遊戲防護刻度 {shown.armor}</p>
              <p className="mt-1 text-xs text-subtle">以上數字為遊戲平衡值，不代表真實口徑、穿透力或裝甲厚度；史實規格見下方補完。</p>
            </div>
            <div>
              <p className="text-xs text-subtle">機械</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{spec.crew}</p>
              <p className="text-sm leading-relaxed text-muted">{spec.engine}</p>
              <p className="text-sm leading-relaxed text-muted">{spec.speed}</p>
            </div>
            <div>
              <p className="text-xs text-subtle">戰績</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{spec.record}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{shown.history}</p>
            </div>
          </div>
          <section className="grid gap-4 border-t border-line px-3 py-4">
            <div>
              <h3 className="font-display text-xl text-accent">史實規格與戰役小說</h3>
              {roleDossier?.historical_anchor ? (
                <p className="mt-1 text-xs leading-relaxed text-subtle">
                  戰役背景：{roleDossier.historical_anchor.name ?? "未標示"}{roleDossier.historical_anchor.year ? ` · ${roleDossier.historical_anchor.year}` : ""}
                  {roleDossier.historical_anchor.theater ? ` · ${roleDossier.historical_anchor.theater}` : ""}
                  {roleDossier.historical_anchor.participation_status !== "documented" ? " · 參戰關係未獲證實，故事不將其寫成史實" : ""}
                </p>
              ) : null}
            </div>
            {roleDossier ? (
              <>
                <div className="grid gap-3">
                  <div>
                    <p className="text-xs text-subtle">型號與數據</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{roleDossier.technical_profile?.model ?? roleDossier.designation ?? shown.designation}</p>
                    {roleDossier.technical_profile?.data?.map((item, i) => (
                      <p key={`${item.label}-${i}`} className="text-sm leading-relaxed text-muted">
                        {item.label}：{item.value}{item.certainty && item.certainty !== "documented" ? `（${item.certainty}）` : ""}
                        {item.sources?.length ? ` [${item.sources.join(", ")}]` : ""}
                      </p>
                    ))}
                  </div>
                  <div>
                    <p className="text-xs text-subtle">火力</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{roleDossier.technical_profile?.firepower ?? "資料未提供"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-subtle">防護</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{roleDossier.technical_profile?.protection ?? "資料未提供"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-subtle">機械設計</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{roleDossier.technical_profile?.mechanical_design ?? "資料未提供"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-subtle">戰績</p>
                    {roleDossier.technical_profile?.combat_record?.length ? roleDossier.technical_profile.combat_record.map((record, i) => (
                      <p key={`${record.battle}-${i}`} className="mt-1 text-sm leading-relaxed text-muted">
                        {record.battle}{record.year ? `（${record.year}）` : ""}：{record.role ?? ""}{record.outcome ? `；${record.outcome}` : ""}{record.sources?.length ? ` [${record.sources.join(", ")}]` : ""}
                      </p>
                    )) : <p className="mt-1 text-sm text-muted">未提供可核對戰績。</p>}
                  </div>
                </div>
                <details className="rounded-xl border border-line bg-elevated p-3">
                  <summary className="cursor-pointer font-medium">閱讀小說〈{roleDossier.novel?.title ?? shown.name}〉{roleDossier.han_character_count ? ` · 約 ${roleDossier.han_character_count.toLocaleString("zh-Hant")} 字` : ""}</summary>
                  <p className="mt-2 text-xs leading-relaxed text-subtle">{roleDossier.fiction_notice}</p>
                  <article className="mt-3 whitespace-pre-wrap text-sm leading-7">{roleDossier.novel?.text}</article>
                </details>
                {roleDossier.references?.length ? (
                  <div>
                    <p className="text-xs text-subtle">史實資料來源</p>
                    <ul className="mt-1 grid gap-1 text-xs">
                      {roleDossier.references.map((ref) => (
                        <li key={ref.id}><a className="text-accent underline" href={ref.url} target="_blank" rel="noreferrer">[{ref.id}] {ref.title}</a></li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted">{roleDossierLoading ? "正在讀取角色補完資料……" : "此型號的史實規格與小說尚未上線。"}</p>
            )}
          </section>
        </div>
      ) : (
        <Panel>
          <p className="text-sm text-muted">這個範圍沒有館藏。</p>
        </Panel>
      )}
      <div className="grid grid-cols-2 gap-2">
        {units.map((u) => {
          const on = shown?.id === u.id;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => setPick(u.id)}
              className={`overflow-hidden rounded-2xl border text-left ${on ? "border-accent" : "border-line"}`}
            >
              <div className="relative grid h-28 place-items-center bg-elevated">
                <CardFace unit={u} />
                <span className="absolute left-2 top-1 text-[10px] text-[#f6d9cb]">{u.year}</span>
              </div>
              <div className="bg-surface px-2 py-2">
                <p className="font-medium leading-tight">{u.name}</p>
                <p className="text-xs text-subtle">{nationName(u.nation)} · {layerName(u.layer)}</p>
              </div>
            </button>
          );
        })}
      </div>
      {!playing ? <Btn onClick={() => useGame.getState().setScreen("title")}>回到封面</Btn> : null}
    </div>
  );
}

export function Title({ onStart }: { onStart: () => void }) {
  const difficulty = useGame((s) => s.difficulty);
  const muted = useGame((s) => s.muted);
  const [menu, setMenu] = useState(false);
  const historyStats = useHistoryStats();
  const go = (screen: "clash" | "hold" | "identify" | "map" | "history" | "gallery") => {
    setMenu(false);
    useGame.getState().setScreen(screen);
  };
  const cats = [
    { t: "卡牌對撞", d: "海克陸，空克海，陸克空。先到兩分。", go: () => go("clash") },
    { t: "占三格", d: "灘頭、高地、補給。先占兩格。", go: () => go("hold") },
    { t: "鑑定關", d: "這一年，哪一件已經列裝。", go: () => go("identify") },
    { t: "歷史", d: `${historyStats.total ? historyStats.total.toLocaleString("zh-Hant") : "…"} 場收錄；${historyStats.written.toLocaleString("zh-Hant")} 場已有全文。`, go: () => go("history") },
    { t: "軍武鑑賞", d: "兵器娘卡，同一型號只留一張。", go: () => go("gallery") },
  ];
  const why = [
    ["每一張卡，都是一件真兵器", "年份、型號、海陸空都在卡面上。選錯年份就是時代錯誤。"],
    ["三條線同時打", "卡牌對撞是一張對一張。占三格是同一套克制，放到三個點上。"],
    ["戰役是可以翻的", "收錄數與全文數即時由戰役索引和已發表條目計算，不再使用過期的固定數字。"],
    ["輸一局，不是結局", "對撞、占格、鑑定都可以再來。研究點會扣，不會清掉已看過的卡。"],
  ];
  return (
    <div className="title-screen grid gap-6">
      <div className="title-header flex items-center justify-between">
        <button type="button" className="text-xl" onClick={() => setMenu((v) => !v)} aria-label="選單">☰</button>
        <span className="text-xs text-subtle">銅與碲</span>
        <button type="button" className="text-xs text-subtle" onClick={() => useGame.getState().toggleMute()}>{muted ? "聲關" : "聲開"}</button>
      </div>
      {menu ? (
        <Panel className="title-menu">
          <div className="grid gap-2">
            {cats.map((c) => (
              <button key={c.t} type="button" className="flex items-center justify-between py-2 text-left" onClick={c.go}>
                <span>{c.t}</span><span className="text-accent">→</span>
              </button>
            ))}
          </div>
        </Panel>
      ) : null}
      <div className="title-hero">
        <h1 className="font-display text-4xl leading-tight">銅與碲</h1>
        <p className="mt-2 text-sm text-muted">從馬恩河走到鏈路。兵器娘卡，真實軍武，真實戰役。</p>
        <p className="mt-3 text-sm leading-relaxed">出一張卡，或翻一場真實戰役。</p>
        <SerialTeaser />
      </div>
      <div className="title-stats grid grid-cols-4 gap-2 text-center">
        {[[historyStats.total ? historyStats.total.toLocaleString("zh-Hant") : "…", "收錄戰役"], ["3", "玩法"], ["海陸空", "三線"], ["卡", "兵器"]].map(([n, l]) => (
          <div key={l} className="rounded-2xl border border-line bg-surface py-3">
            <p className="font-display text-xl">{n}</p>
            <p className="text-[10px] text-subtle">{l}</p>
          </div>
        ))}
      </div>
      <section className="title-cats grid gap-2">
        <h2 className="font-display text-xl">玩法分類</h2>
        <p className="text-sm text-muted">先選一種打法。歷史同鑑賞可以先看。</p>
        {cats.map((c) => (
          <button key={c.t} type="button" onClick={c.go} className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 text-left">
            <span>
              <span className="block font-medium">{c.t}</span>
              <span className="mt-1 block text-xs text-subtle">{c.d}</span>
            </span>
            <span className="text-accent">→</span>
          </button>
        ))}
      </section>
      <section className="title-why grid gap-3">
        <h2 className="font-display text-xl">為什麼這樣玩</h2>
        {why.map(([t, b], i) => (
          <div key={t} className="rounded-2xl border border-line bg-surface p-4">
            <p className="font-mono text-xs text-accent">0{i + 1}</p>
            <h3 className="mt-1 font-medium">{t}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{b}</p>
          </div>
        ))}
      </section>
      <section className="title-difficulty grid gap-2">
        <h2 className="font-display text-xl">難度</h2>
        <div className="grid grid-cols-3 gap-2">
          {(["arcade", "realistic", "simulator"] as const).map((d) => (
            <Btn key={d} testid={`diff-${d}`} kind={difficulty === d ? "primary" : "ghost"} onClick={() => useGame.getState().setDifficulty(d)}>
              {difficultyLabel(d)}
            </Btn>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-subtle">{DIFFICULTY_COPY[difficulty]}</p>
        <Btn testid="btn-start" kind="primary" onClick={onStart}>進入故事</Btn>
      </section>
    </div>
  );
}

export function Story() {
  const step = useGame((s) => s.story);
  const page = STORY[Math.min(step, STORY.length - 1)]!;
  return (
    <div className="grid min-h-full content-between gap-8">
      <div>
        <p className="font-mono text-xs text-subtle">
          0{Math.min(step, STORY.length - 1) + 1} / 0{STORY.length}
        </p>
        <p className="mt-6 text-xs text-subtle">{page.k}</p>
        <h1 className="mt-2 font-display text-4xl leading-tight">{page.t}</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">{page.b}</p>
      </div>
      <Btn testid="btn-story" kind="primary" onClick={() => useGame.getState().nextStory()}>
        {step >= STORY.length - 1 ? "進入馬恩河" : "繼續"}
      </Btn>
    </div>
  );
}

export function NationPick() {
  // A country in NATIONS with no campaign has nothing to play, so it is not
  // offered here. Greece and the Ottomans are in the roster as card art
  // only, and become playable the day they get a campaign.
  const ids = (Object.keys(NATIONS) as NationId[]).filter((id) =>
    FOCUSES.some((f) => f.nation === id),
  );
  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-display text-3xl">選擇國家</h1>
        <p className="mt-2 text-sm text-muted">1936 的家底不會預先發放 1944 的名車。想要虎式、野馬或大和，就得把工廠轉起來。</p>
      </div>
      <div className="grid gap-2">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            data-testid={`nation-${id}`}
            onClick={() => useGame.getState().chooseNation(id)}
            className="rounded-3xl border border-line bg-surface p-4 text-left"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-medium">{NATIONS[id].name}</span>
              <span className="text-xs text-subtle">{NATIONS[id].trait}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{NATIONS[id].blurb}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
