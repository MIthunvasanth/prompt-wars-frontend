import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { usePoll } from "../usePoll.js";

export default function Play() {
  const { code } = useParams();
  const nav = useNavigate();
  const [nick, setNick] = useState(() => sessionStorage.getItem(`nick:${code}`) || "");
  const { state, error, secondsLeft } = usePoll(code, 2000);

  // no nickname stored (e.g. opened link directly) -> bounce to landing
  useEffect(() => {
    if (!nick) nav(`/`, { replace: true });
  }, [nick, nav]);

  if (error && !state) return <Screen><p className="text-white/60">Connecting…</p></Screen>;
  if (!state) return <Screen><p className="text-white/60">Loading…</p></Screen>;

  const timeLeft = secondsLeft(state.round_ends_at);

  return (
    <Screen>
      <Header code={code} nick={nick} round={state.round_number} total={state.total_rounds} phase={state.phase} />
      {state.phase === "lobby" && <Waiting players={state.players} />}
      {state.phase === "writing" && (
        <Writing code={code} nick={nick} challenge={state.challenge} timeLeft={timeLeft} />
      )}
      {state.phase === "judging" && (
        <Info title="Judging…" sub="The AI judge is scoring every prompt." pulse />
      )}
      {state.phase === "results" && <Result results={state.results} nick={nick} />}
    </Screen>
  );
}

function Screen({ children }) {
  return (
    <div className="min-h-full flex flex-col px-5 py-6 max-w-md mx-auto w-full">
      {children}
    </div>
  );
}

function Header({ code, nick, round, total, phase }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div className="font-display font-bold text-lg">
        <span className="text-accent">Prompt</span>
        <span className="text-accent2">Clash</span>
      </div>
      <div className="text-right">
        <div className="font-display font-bold text-accent2">{nick}</div>
        <div className="text-white/40 text-xs tracking-widest">
          {code}
          {phase !== "lobby" && ` · R${round}/${total}`}
        </div>
      </div>
    </div>
  );
}

function Info({ title, sub, pulse }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">
      <div className={`font-display font-bold text-4xl text-accent ${pulse ? "animate-pulseglow" : ""}`}>
        {title}
      </div>
      {sub && <p className="text-white/50 mt-3">{sub}</p>}
    </div>
  );
}

function Waiting({ players }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">
      <div className="font-display font-bold text-4xl animate-pulseglow">You're in!</div>
      <p className="text-white/50 mt-3">Waiting for the host to start…</p>
      <div className="mt-8 flex flex-wrap gap-2 justify-center">
        {players.map((p) => (
          <span key={p} className="card px-3 py-1 text-sm font-display">
            {p}
          </span>
        ))}
      </div>
    </div>
  );
}

function Writing({ code, nick, challenge, timeLeft }) {
  const [prompt, setPrompt] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const danger = timeLeft <= 10;

  async function submit() {
    if (!prompt.trim()) {
      setErr("Write a prompt first.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await api.submit(code, nick, prompt);
      setSent(true);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="font-display font-bold text-4xl text-accent">Locked in! ✅</div>
        <p className="text-white/50 mt-3">Waiting for the round to end…</p>
        <div className="font-display text-6xl mt-6 text-white/70">{timeLeft}</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-accent font-display uppercase text-xs tracking-widest">
            {challenge.title}
          </p>
          <h1 className="font-display font-bold text-xl mt-1">{challenge.task_text}</h1>
        </div>
        <div className={`font-display font-bold text-4xl ${danger ? "text-accent2 animate-pulseglow" : "text-accent"}`}>
          {timeLeft}
        </div>
      </div>

      <div className="card mt-3 p-3">
        <p className="text-white/40 uppercase text-[10px] tracking-widest mb-1">Input</p>
        <pre className="whitespace-pre-wrap font-body text-white/75 text-sm max-h-40 overflow-auto">
          {challenge.shown_input}
        </pre>
      </div>

      <textarea
        className="input mt-3 flex-1 min-h-[9rem] resize-none text-base"
        placeholder="Write your prompt…"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />

      {err && <p className="text-accent2 text-sm mt-2">{err}</p>}

      <button onClick={submit} disabled={busy} className="btn-pink w-full mt-3 text-lg">
        {busy ? "Sending…" : "Submit prompt"}
      </button>
    </div>
  );
}

function Result({ results, nick }) {
  const mine = (results || []).find((r) => r.nickname === nick);
  const total = (results || []).length;

  if (!mine) {
    return <Info title="Round over" sub="No score this round." />;
  }
  const top = mine.rank === 1;
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center">
      <p className="text-white/50 font-display uppercase tracking-widest">Your score</p>
      <div className={`font-display font-bold text-8xl ${top ? "text-gold" : "text-accent"}`}>
        {mine.score}
      </div>
      <div className="mt-2 font-display text-3xl">
        {top ? "🏆 " : ""}Rank #{mine.rank}
        <span className="text-white/40 text-xl"> / {total}</span>
      </div>
      <div className="card mt-6 p-4 max-w-sm">
        <p className="text-white/40 uppercase text-[10px] tracking-widest mb-1">Judge feedback</p>
        <p className="text-white/85">{mine.feedback}</p>
      </div>
      <p className="text-white/40 mt-6 text-sm">Waiting for the host…</p>
    </div>
  );
}
