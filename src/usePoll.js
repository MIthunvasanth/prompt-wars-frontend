import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";

// Poll GET /state every `ms`. Returns { state, error }.
// Also tracks a clock offset so countdowns use server time, not the phone's.
export function usePoll(code, ms = 2000) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const offsetRef = useRef(0); // serverNow - clientNow (seconds)

  useEffect(() => {
    if (!code) return;
    let alive = true;
    let timer;

    async function tick() {
      try {
        const s = await api.state(code);
        if (!alive) return;
        offsetRef.current = s.server_now - Date.now() / 1000;
        setState(s);
        setError(null);
      } catch (e) {
        if (alive) setError(e.message || "Connection lost");
      } finally {
        if (alive) timer = setTimeout(tick, ms);
      }
    }
    tick();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [code, ms]);

  // seconds remaining until `endsAt`, using server-synced clock
  const secondsLeft = (endsAt) => {
    if (!endsAt) return 0;
    const serverNow = Date.now() / 1000 + offsetRef.current;
    return Math.max(0, Math.round(endsAt - serverNow));
  };

  return { state, error, secondsLeft };
}
