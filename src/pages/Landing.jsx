import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

// provider -> { label, default model, needs endpoint }
const PROVIDERS = {
  openai: { label: "OpenAI", model: "gpt-4o-mini", endpoint: false },
  gemini: { label: "Gemini", model: "gemini-2.0-flash", endpoint: false },
  azure: { label: "Azure OpenAI", model: "gpt-4o-mini", endpoint: true },
};

export default function Landing() {
  const nav = useNavigate();
  const [code, setCode] = useState("");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showHost, setShowHost] = useState(false);

  async function createRoom(config) {
    setBusy(true);
    setErr("");
    try {
      const { code } = await api.createRoom(config);
      nav(`/host/${code}`);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  async function join(e) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    const n = nick.trim();
    if (c.length !== 4 || !n) {
      setErr("Enter the 4-letter code and a nickname.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      await api.join(c, n);
      sessionStorage.setItem(`nick:${c}`, n);
      nav(`/play/${c}`);
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full flex flex-col items-center justify-center px-6 py-12">
      <div className="text-center mb-10 animate-slideup">
        <h1 className="font-display font-bold text-6xl sm:text-7xl tracking-tight">
          <span className="text-accent drop-shadow-[0_0_25px_rgba(0,229,255,0.6)]">
            Prompt
          </span>
          <span className="text-accent2 drop-shadow-[0_0_25px_rgba(255,46,151,0.6)]">
            Clash
          </span>
        </h1>
        <p className="mt-3 text-white/60 text-lg">
          Live prompt-engineering battle. Best prompt wins.
        </p>
      </div>

      <div className="w-full max-w-md space-y-6">
        <button
          onClick={() => {
            setErr("");
            setShowHost(true);
          }}
          disabled={busy}
          className="btn-accent w-full text-xl py-4"
        >
          Host a game
        </button>

        <div className="flex items-center gap-3 text-white/30 text-sm">
          <div className="h-px flex-1 bg-white/15" />
          OR JOIN
          <div className="h-px flex-1 bg-white/15" />
        </div>

        <form onSubmit={join} className="card p-6 space-y-4">
          <input
            className="input font-display text-center text-3xl tracking-[0.3em] uppercase"
            placeholder="CODE"
            maxLength={4}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <input
            className="input"
            placeholder="Your nickname"
            maxLength={20}
            value={nick}
            onChange={(e) => setNick(e.target.value)}
          />
          <button type="submit" disabled={busy} className="btn-pink w-full text-lg">
            Join battle
          </button>
        </form>

        {err && <p className="text-center text-accent2 font-medium">{err}</p>}
      </div>

      {showHost && (
        <HostModal
          busy={busy}
          onClose={() => setShowHost(false)}
          onCreate={createRoom}
        />
      )}
    </div>
  );
}

function HostModal({ busy, onClose, onCreate }) {
  const [provider, setProvider] = useState(""); // "" = built-in scorer
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [localErr, setLocalErr] = useState("");

  const meta = PROVIDERS[provider];

  function pick(p) {
    setProvider(p);
    setLocalErr("");
    setModel(p ? PROVIDERS[p].model : "");
  }

  function create() {
    // built-in scorer: no config
    if (!provider) {
      onCreate(undefined);
      return;
    }
    if (!apiKey.trim()) {
      setLocalErr("Enter your API key (or pick Built-in scorer).");
      return;
    }
    if (meta.endpoint && !endpoint.trim()) {
      setLocalErr("Azure needs a resource endpoint URL.");
      return;
    }
    onCreate({
      provider,
      api_key: apiKey.trim(),
      model: model.trim() || meta.model,
      endpoint: endpoint.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md p-6 animate-popin"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display font-bold text-2xl mb-1">Set up the judge</h2>
        <p className="text-white/50 text-sm mb-5">
          Pick an AI judge and paste its key, or use the built-in scorer (no key
          needed). The key stays on the server and is never shown to players.
        </p>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <ProviderBtn active={!provider} onClick={() => pick("")}>
            Built-in
          </ProviderBtn>
          {Object.entries(PROVIDERS).map(([k, v]) => (
            <ProviderBtn key={k} active={provider === k} onClick={() => pick(k)}>
              {v.label}
            </ProviderBtn>
          ))}
        </div>

        {provider && (
          <div className="space-y-3">
            <input
              className="input"
              type="password"
              placeholder={`${meta.label} API key`}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoFocus
            />
            <label className="block">
              <span className="text-white/40 text-xs uppercase tracking-widest">
                {provider === "azure" ? "Deployment name" : "Model"}
              </span>
              <input
                className="input mt-1"
                placeholder={meta.model}
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </label>
            {meta.endpoint && (
              <label className="block">
                <span className="text-white/40 text-xs uppercase tracking-widest">
                  Azure endpoint
                </span>
                <input
                  className="input mt-1"
                  placeholder="https://my-res.openai.azure.com"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                />
              </label>
            )}
          </div>
        )}

        {localErr && <p className="text-accent2 text-sm mt-3">{localErr}</p>}

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-ghost flex-1">
            Cancel
          </button>
          <button onClick={create} disabled={busy} className="btn-accent flex-1">
            {busy ? "Creating…" : "Create room"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProviderBtn({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-xl px-3 py-2 text-sm font-display font-bold border transition ${
        active
          ? "bg-accent text-arena border-accent shadow-glow"
          : "border-white/15 text-white/70 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
