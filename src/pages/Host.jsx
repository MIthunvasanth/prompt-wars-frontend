import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import confetti from "canvas-confetti";
import { api } from "../api.js";
import { usePoll } from "../usePoll.js";

export default function Host() {
  const { code } = useParams();
  const { state, error, secondsLeft } = usePoll(code, 2000);
  const [busy, setBusy] = useState(false);

  const joinUrl = useMemo(
    () => `${window.location.origin}/play/${code}`,
    [code]
  );

  async function action(fn) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (error && !state) {
    return <Center>Connecting…</Center>;
  }
  if (!state) return <Center>Loading…</Center>;

  const phase = state.phase;
  const timeLeft = secondsLeft(state.round_ends_at);
  const lastRound = state.round_number >= state.total_rounds;

  return (
    <div className="min-h-full flex flex-col">
      {/* top bar */}
      <div className="flex items-center justify-between px-8 py-5">
        <div className="font-display font-bold text-2xl">
          <span className="text-accent">Prompt</span>
          <span className="text-accent2">Clash</span>
        </div>
        <div className="text-white/50 font-display">
          {phase !== "lobby" && (
            <>Round {state.round_number} / {state.total_rounds}</>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-display uppercase tracking-widest text-white/40 border border-white/15 rounded-full px-3 py-1">
            {state.judge_provider
              ? `${state.judge_provider} · ${state.judge_model}`
              : "built-in scorer"}
          </span>
          <span className="font-display text-xl tracking-widest text-white/70">
            {code}
          </span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-8 pb-10">
        {phase === "lobby" && (
          <Lobby
            code={code}
            joinUrl={joinUrl}
            players={state.players}
            busy={busy}
            onStart={() => action(() => api.start(code))}
          />
        )}
        {phase === "writing" && (
          <Writing
            challenge={state.challenge}
            timeLeft={timeLeft}
            submitted={state.submitted_count}
            total={state.players.length}
          />
        )}
        {phase === "judging" && <Judging />}
        {phase === "results" && (
          <Results
            results={state.results}
            challenge={state.challenge}
            lastRound={lastRound}
            busy={busy}
            onNext={() => action(() => api.start(code))}
          />
        )}
      </div>
    </div>
  );
}

function Center({ children }) {
  return (
    <div className="min-h-full flex items-center justify-center text-white/60 text-2xl font-display">
      {children}
    </div>
  );
}

function Lobby({ code, joinUrl, players, busy, onStart }) {
  return (
    <div className="w-full max-w-6xl grid md:grid-cols-2 gap-10 items-center">
      <div className="text-center md:text-left">
        <p className="text-white/50 font-display uppercase tracking-widest mb-2">
          Join at this screen's URL — enter code
        </p>
        <div className="font-display font-bold text-[9rem] leading-none tracking-tight text-accent drop-shadow-[0_0_45px_rgba(0,229,255,0.55)]">
          {code}
        </div>
        <div className="mt-8 flex items-center gap-4 justify-center md:justify-start">
          <div className="rounded-2xl bg-white p-3">
            <QRCodeSVG value={joinUrl} size={140} />
          </div>
          <p className="text-white/50 max-w-[16rem] text-left text-sm">
            Scan to join on your phone, or type the code at the landing page.
          </p>
        </div>
        <button
          onClick={onStart}
          disabled={busy || players.length === 0}
          className="btn-accent mt-8 text-2xl px-10 py-4"
        >
          {players.length === 0 ? "Waiting for players…" : "Start Round"}
        </button>
      </div>

      <div>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl text-white/80">Players</h2>
          <span className="font-display text-4xl text-accent2">
            {players.length}
          </span>
        </div>
        <div className="flex flex-wrap gap-3 content-start min-h-[8rem]">
          {players.length === 0 && (
            <p className="text-white/30">No one here yet…</p>
          )}
          {players.map((p) => (
            <span
              key={p}
              className="animate-popin card px-5 py-2 text-lg font-display font-bold text-white shadow-glow"
            >
              {p}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Writing({ challenge, timeLeft, submitted, total }) {
  const danger = timeLeft <= 10;
  return (
    <div className="w-full max-w-5xl">
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="text-accent font-display uppercase tracking-widest">
            {challenge.title}
          </p>
          <h1 className="font-display font-bold text-4xl mt-1 max-w-3xl">
            {challenge.task_text}
          </h1>
        </div>
        <div
          className={`font-display font-bold text-8xl leading-none ${
            danger ? "text-accent2 animate-pulseglow" : "text-accent"
          }`}
        >
          {timeLeft}
        </div>
      </div>

      <div className="card mt-6 p-6">
        <p className="text-white/40 uppercase text-xs tracking-widest mb-2">
          Input players see
        </p>
        <pre className="whitespace-pre-wrap font-body text-white/80 text-lg">
          {challenge.shown_input}
        </pre>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <div className="flex-1 h-3 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: total ? `${(submitted / total) * 100}%` : "0%" }}
          />
        </div>
        <span className="font-display text-xl text-white/70">
          {submitted} / {total} submitted
        </span>
      </div>
    </div>
  );
}

function Judging() {
  return (
    <div className="text-center">
      <div className="font-display font-bold text-6xl text-accent animate-pulseglow">
        Judging…
      </div>
      <p className="text-white/50 mt-4 text-xl">Scoring every prompt.</p>
    </div>
  );
}

function Results({ results, challenge, lastRound, busy, onNext }) {
  // Animated reveal 5th -> 1st.
  const top = (results || []).slice(0, 5);
  const [revealed, setRevealed] = useState(0);
  const firedConfetti = useRef(false);

  useEffect(() => {
    setRevealed(0);
    firedConfetti.current = false;
    const timers = [];
    top.forEach((_, i) => {
      timers.push(setTimeout(() => setRevealed(i + 1), 700 * (i + 1)));
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge?.id, results?.length]);

  useEffect(() => {
    if (revealed >= top.length && top.length > 0 && !firedConfetti.current) {
      firedConfetti.current = true;
      confetti({ particleCount: 160, spread: 90, origin: { y: 0.6 } });
      setTimeout(
        () => confetti({ particleCount: 120, spread: 120, origin: { y: 0.5 } }),
        400
      );
    }
  }, [revealed, top.length]);

  // show from the bottom of the visible set upward
  const shownCount = revealed;
  return (
    <div className="w-full max-w-3xl">
      <h1 className="font-display font-bold text-5xl text-center mb-8">
        <span className="text-gold">Leaderboard</span>
      </h1>

      <div className="space-y-3">
        {top.map((r, i) => {
          const isVisible = top.length - i <= shownCount; // reveal 5th first
          const isFirst = r.rank === 1;
          return (
            <div
              key={r.nickname}
              className={`card px-6 py-4 flex items-center gap-4 transition-all duration-500 ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6"
              } ${isFirst && isVisible ? "shadow-glow border-gold/60" : ""}`}
            >
              <div
                className={`font-display font-bold text-3xl w-12 ${
                  isFirst ? "text-gold" : "text-white/50"
                }`}
              >
                #{r.rank}
              </div>
              <div className="flex-1">
                <div className="font-display font-bold text-2xl">
                  {r.nickname}
                </div>
                <div className="text-white/50 text-sm">{r.feedback}</div>
              </div>
              <div
                className={`font-display font-bold text-4xl ${
                  isFirst ? "text-gold" : "text-accent"
                }`}
              >
                {r.score}
              </div>
            </div>
          );
        })}
        {top.length === 0 && (
          <p className="text-center text-white/40">No submissions this round.</p>
        )}
      </div>

      <div className="text-center mt-10">
        <button
          onClick={onNext}
          disabled={busy || lastRound}
          className="btn-accent text-2xl px-10 py-4"
        >
          {lastRound ? "Game Over 🏆" : "Next Round"}
        </button>
      </div>
    </div>
  );
}
