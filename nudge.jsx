import { useState, useCallback, useRef, useEffect } from "react";

/* ─────────────────────────────────────────────────────────────────
   👇 ONLY THING YOU NEED TO EDIT — paste your Lemon Squeezy URLs
──────────────────────────────────────────────────────────────────── */
const LS_MONTHLY_URL = "https://YOUR-STORE.lemonsqueezy.com/buy/YOUR-MONTHLY-ID";
const LS_ANNUAL_URL  = "https://YOUR-STORE.lemonsqueezy.com/buy/YOUR-ANNUAL-ID";
/* ─────────────────────────────────────────────────────────────────── */

const MOODS = [
  { id: "any",     label: "Anything",  emoji: "🎲", free: true  },
  { id: "learn",   label: "Learn",     emoji: "🧠", free: true  },
  { id: "watch",   label: "Watch",     emoji: "🎬", free: true  },
  { id: "laugh",   label: "Laugh",     emoji: "😂", free: false },
  { id: "create",  label: "Create",    emoji: "✦",  free: false },
  { id: "explore", label: "Explore",   emoji: "🌍", free: false },
  { id: "weird",   label: "Weird",     emoji: "👁",  free: false },
  { id: "chill",   label: "Chill",     emoji: "🌊", free: false },
];

const CAT_COLORS = {
  Watch: "#ff4d6d", Learn: "#4cc9f0", Do: "#f9c74f",
  Read: "#06d6a0", Explore: "#f8961e", Create: "#b5179e",
  Listen: "#7b2fff", Play: "#ff9f1c",
};

const SAVE_LIMIT_FREE = 3;
const LS_KEY = "nudge_pro_key";   // localStorage key name

const SYSTEM_PROMPT = `You are the world's greatest curator of human delight. Cure someone's boredom with ONE specific suggestion.

Return ONLY raw valid JSON — no markdown fences, no commentary. Exactly these fields:
{
  "title": "3-5 word catchy title",
  "hook": "One electrifying sentence (max 16 words) that makes this irresistible",
  "description": "2-3 sentences of vivid, specific, sensory detail. Name real things.",
  "action": "Verb phrase: 'Search YouTube for' / 'Google' / 'Go to' / 'Open Spotify and search'",
  "searchQuery": "Exact search term or full URL",
  "category": "One of: Watch, Learn, Do, Read, Explore, Create, Listen, Play",
  "duration": "e.g. '4 min' '30 min' '1 hr+'",
  "vibe": "Single emoji"
}

Be SURGICALLY specific. Not 'a nature documentary' but 'the 1979 BBC film where Attenborough discovers a tribe that had never seen outsiders'. Pull from forgotten films, weird subcultures, niche YouTube, unsolved mysteries, 10-minute crafts, lateral thinking puzzles. Vary category every time.`;

const getMoodNote = (id) => ({
  learn:   " Focus on something educational or a surprising skill.",
  watch:   " Focus on something to watch — video, short film, stream.",
  laugh:   " Focus on something hilarious, absurd, or delightfully unhinged.",
  create:  " Focus on making or building something, even in 10 minutes.",
  explore: " Focus on a place, culture, or subculture to dive into.",
  weird:   " Focus on something genuinely bizarre or unexplainably fascinating.",
  chill:   " Focus on something peaceful, beautiful, or meditative.",
  any:     "",
}[id] || "");

/* ─── Validate license key with Lemon Squeezy ─────────────────── */
async function validateLSKey(key) {
  try {
    const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ license_key: key, instance_name: "nudge-web" }),
    });
    const data = await res.json();
    return data.valid === true;
  } catch {
    return false;
  }
}

/* ─── Category pill ─────────────────────────────────────────────── */
function CategoryPill({ label }) {
  const color = CAT_COLORS[label] || "#aaa";
  return (
    <span style={{
      display: "inline-block", background: color + "22", color,
      border: `1px solid ${color}55`, padding: "3px 11px", borderRadius: 2,
      fontSize: "0.65rem", letterSpacing: "0.18em", textTransform: "uppercase",
      fontFamily: "'Outfit',sans-serif", fontWeight: 600,
    }}>{label}</span>
  );
}

/* ─── Key input modal ───────────────────────────────────────────── */
function KeyModal({ onClose, onSuccess }) {
  const [key, setKey]         = useState("");
  const [status, setStatus]   = useState("idle"); // idle | checking | error
  const inputRef              = useRef(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  const handleCheck = async () => {
    const trimmed = key.trim();
    if (!trimmed) return;
    setStatus("checking");
    const valid = await validateLSKey(trimmed);
    if (valid) {
      localStorage.setItem(LS_KEY, trimmed);
      onSuccess();
    } else {
      setStatus("error");
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="key-modal">
        <h2 className="key-modal-title">Enter your key</h2>
        <p className="key-modal-sub">
          After purchasing, Lemon Squeezy emails you a license key.<br />
          Paste it below to unlock Pro instantly.
        </p>
        <input
          ref={inputRef}
          className={`key-input ${status === "error" ? "key-input-error" : ""}`}
          value={key}
          onChange={(e) => { setKey(e.target.value); setStatus("idle"); }}
          placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
          onKeyDown={(e) => e.key === "Enter" && handleCheck()}
          spellCheck={false}
        />
        {status === "error" && (
          <p className="key-error-msg">That key didn't work. Check your email and try again.</p>
        )}
        <button
          className="key-submit"
          onClick={handleCheck}
          disabled={status === "checking" || !key.trim()}
        >
          {status === "checking" ? "Checking…" : "Activate Pro →"}
        </button>
        <button className="pro-dismiss" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

/* ─── Pro modal ─────────────────────────────────────────────────── */
function ProModal({ onClose, onHaveKey }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pro-modal">
        <div className="pro-modal-tag">✦ PRO</div>
        <h2 className="pro-modal-title">Unlock everything.</h2>
        <p className="pro-modal-sub">
          8 mood filters. Unlimited saves. A curated weekly drop of the internet's best-kept secrets.
        </p>

        <div className="pro-plans">
          <div className="pro-plan featured">
            <span className="plan-badge">Best value</span>
            <div className="plan-price">$29<span>/yr</span></div>
            <div className="plan-label">Annual</div>
            <button className="plan-btn" onClick={() => window.open(LS_ANNUAL_URL, "_blank", "noopener")}>
              Get Annual →
            </button>
          </div>
          <div className="pro-plan">
            <div className="plan-price">$3.99<span>/mo</span></div>
            <div className="plan-label">Monthly</div>
            <button className="plan-btn plan-btn-ghost" onClick={() => window.open(LS_MONTHLY_URL, "_blank", "noopener")}>
              Get Monthly →
            </button>
          </div>
        </div>

        <ul className="pro-features">
          {[
            "All 8 mood filters",
            "Unlimited saved favourites",
            "No repeated suggestions",
            "Weekly curated Drops newsletter",
            "Early access to new features",
          ].map((f, i) => (
            <li key={i}><span className="feat-dot">◆</span>{f}</li>
          ))}
        </ul>

        <button className="pro-dismiss" style={{ marginTop: 8 }} onClick={onHaveKey}>
          Already bought? Enter your license key →
        </button>
        <br />
        <button className="pro-dismiss" onClick={onClose}>Maybe later</button>
      </div>
    </div>
  );
}

/* ─── Saved drawer ──────────────────────────────────────────────── */
function SavedDrawer({ saved, onClose, onClear, onOpen }) {
  return (
    <div className="drawer-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer">
        <div className="drawer-header">
          <span className="drawer-title">Saved</span>
          <button className="drawer-close" onClick={onClose}>✕</button>
        </div>
        {saved.length === 0 ? (
          <p className="drawer-empty">Nothing saved yet.<br />Hit the heart on a card.</p>
        ) : (
          <div className="drawer-list">
            {saved.map((item, i) => (
              <div key={i} className="drawer-item" onClick={() => { onOpen(item); onClose(); }}>
                <div className="drawer-item-top">
                  <CategoryPill label={item.category} />
                  <span className="drawer-item-duration">{item.duration}</span>
                </div>
                <p className="drawer-item-title">{item.title}</p>
                <p className="drawer-item-hook">{item.hook}</p>
              </div>
            ))}
            <button className="drawer-clear" onClick={onClear}>Clear all</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main App ──────────────────────────────────────────────────── */
export default function NudgeApp() {
  // Check localStorage on first load
  const savedKey        = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;

  const [phase, setPhase]           = useState("idle");
  const [card, setCard]             = useState(null);
  const [mood, setMood]             = useState("any");
  const [saved, setSaved]           = useState([]);
  const [justSaved, setJustSaved]   = useState(false);
  const [showSaved, setShowSaved]   = useState(false);
  const [showPro, setShowPro]       = useState(false);
  const [showKey, setShowKey]       = useState(false);
  const [isPro, setIsPro]           = useState(!!savedKey);
  const [error, setError]           = useState("");
  const [nudgeCount, setNudgeCount] = useState(0);
  const [isLeaving, setIsLeaving]   = useState(false);
  const [proFlash, setProFlash]     = useState(false);
  const cardRef = useRef(null);

  const handleProUnlocked = () => {
    setIsPro(true);
    setShowKey(false);
    setShowPro(false);
    setProFlash(true);
    setTimeout(() => setProFlash(false), 2500);
  };

  /* ── Claude call ── */
  const fetchNudge = useCallback(async (moodId, proOverride = false) => {
    const selectedMood = MOODS.find(m => m.id === moodId);
    const userIsPro = proOverride || isPro;
    if (!selectedMood?.free && !userIsPro) {
      setShowPro(true);
      setPhase(p => p === "loading" ? "idle" : p);
      return;
    }

    setIsLeaving(true);
    await new Promise(r => setTimeout(r, card ? 260 : 0));
    setCard(null);
    setIsLeaving(false);
    setPhase("loading");
    setError("");
    setJustSaved(false);

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 800,
          messages: [{ role: "user", content: SYSTEM_PROMPT + getMoodNote(moodId) + "\n\nGive me something now." }],
        }),
      });
      const data = await res.json();
      const raw   = data.content?.find(b => b.type === "text")?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setCard(parsed);
      setPhase("result");
      setNudgeCount(c => c + 1);
    } catch {
      setError("The void stirred but gave nothing. Try again.");
      setPhase("idle");
    }
  }, [card, isPro]);

  const handleNudge  = () => fetchNudge(mood);
  const handleMood   = (m) => {
    if (!m.free && !isPro) { setShowPro(true); return; }
    setMood(m.id);
    if (phase === "result") fetchNudge(m.id);
  };
  const handleSave   = () => {
    if (!card) return;
    if (!isPro && saved.length >= SAVE_LIMIT_FREE) { setShowPro(true); return; }
    if (!saved.find(s => s.title === card.title)) {
      setSaved(s => [...s, card]);
      setJustSaved(true);
    }
  };
  const handleSearch = () => {
    if (!card) return;
    const isUrl = card.searchQuery?.startsWith("http");
    const url = isUrl ? card.searchQuery : `https://www.google.com/search?q=${encodeURIComponent(card.searchQuery)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const isSaved = card && saved.some(s => s.title === card.title);

  /* ── Render ── */
  return (
    <>
      <style>{CSS}</style>
      <div className="app">

        {/* Pro flash banner */}
        {proFlash && (
          <div className="pro-flash">
            ✦ Nudge Pro unlocked — enjoy everything!
          </div>
        )}

        {/* Header */}
        <header className="hd">
          <span className="hd-logo">nudge</span>
          <div className="hd-right">
            {isPro && <span className="pro-badge">✦ PRO</span>}
            <button className="hd-saved-btn" onClick={() => setShowSaved(true)}>
              ♥{saved.length > 0 ? ` ${saved.length}` : ""}
            </button>
            {!isPro && (
              <button className="hd-pro" onClick={() => setShowPro(true)}>Go Pro</button>
            )}
          </div>
        </header>

        <main className="main">

          {/* Mood pills */}
          <div className="moods">
            {MOODS.map(m => (
              <button
                key={m.id}
                className={`mood-pill ${mood === m.id ? "mood-active" : ""} ${!m.free && !isPro ? "mood-locked" : ""}`}
                onClick={() => handleMood(m)}
                title={!m.free && !isPro ? "Pro only" : ""}
              >
                {m.emoji} {m.label}
                {!m.free && !isPro && <span className="mood-lock">PRO</span>}
              </button>
            ))}
          </div>

          {/* THE BUTTON */}
          <div className="btn-zone">
            <button
              className={`nudge-btn ${phase === "loading" ? "nudge-loading" : ""}`}
              onClick={handleNudge}
              disabled={phase === "loading"}
            >
              {phase === "loading" ? (
                <span className="btn-spinner" />
              ) : (
                <>
                  <span className="btn-label">{phase === "result" ? "Again" : "I'm Bored"}</span>
                  {phase !== "result" && <span className="btn-sub">hit it</span>}
                </>
              )}
            </button>
            {nudgeCount > 0 && phase !== "loading" && (
              <p className="nudge-count">{nudgeCount} cure{nudgeCount !== 1 ? "s" : ""} dispensed</p>
            )}
          </div>

          {error && <p className="error">{error}</p>}

          {/* Result card */}
          {card && (
            <div className={`card ${isLeaving ? "card-leave" : "card-enter"}`} ref={cardRef}>
              <div className="card-top">
                <CategoryPill label={card.category} />
                <div className="card-meta">
                  <span className="card-vibe">{card.vibe}</span>
                  <span className="card-duration">{card.duration}</span>
                </div>
              </div>
              <h2 className="card-title">{card.title}</h2>
              <p className="card-hook">{card.hook}</p>
              <p className="card-desc">{card.description}</p>
              <div className="card-actions">
                <button className="card-go" onClick={handleSearch}>{card.action} →</button>
                <button
                  className={`card-save ${isSaved || justSaved ? "card-saved" : ""}`}
                  onClick={handleSave}
                  title={!isPro && saved.length >= SAVE_LIMIT_FREE ? "Upgrade to save more" : "Save"}
                >
                  {isSaved || justSaved ? "♥" : "♡"}
                </button>
              </div>
              <div className="card-search-hint">
                <span className="hint-icon">⌕</span>
                <span className="hint-text">{card.searchQuery}</span>
              </div>
            </div>
          )}

          {phase === "idle" && !card && (
            <p className="tagline">
              AI-curated cures for boredom.<br />
              <em>Not links. Experiences.</em>
            </p>
          )}
        </main>

        <footer className="ft">
          <span>nudge — the AI antidote to boredom</span>
          {!isPro
            ? <button className="ft-pro" onClick={() => setShowPro(true)}>Unlock Pro ✦</button>
            : <span style={{ color: "var(--yellow)", fontSize: "0.72rem" }}>✦ Pro active</span>
          }
        </footer>

        {/* Modals */}
        {showSaved && (
          <SavedDrawer
            saved={saved}
            onClose={() => setShowSaved(false)}
            onClear={() => setSaved([])}
            onOpen={(c) => { setCard(c); setPhase("result"); }}
          />
        )}

        {showPro && !showKey && (
          <ProModal
            onClose={() => setShowPro(false)}
            onHaveKey={() => { setShowPro(false); setShowKey(true); }}
          />
        )}

        {showKey && (
          <KeyModal
            onClose={() => setShowKey(false)}
            onSuccess={handleProUnlocked}
          />
        )}

      </div>
    </>
  );
}

/* ─── CSS ───────────────────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Outfit:wght@300;400;500;600&family=Lora:ital,wght@1,400;1,500&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --bg: #0b0b0b; --surface: #141414; --surface2: #1c1c1c;
  --border: rgba(255,255,255,0.07); --border2: rgba(255,255,255,0.13);
  --yellow: #f5e200; --text: #efefef; --dim: rgba(239,239,239,0.38);
  --dim2: rgba(239,239,239,0.58); --red: #ff4d6d;
}
.app {
  min-height: 100vh; background: var(--bg); color: var(--text);
  font-family: 'Outfit', sans-serif;
  display: flex; flex-direction: column; align-items: center;
}

/* Pro flash */
.pro-flash {
  position: fixed; top: 0; left: 0; right: 0; z-index: 999;
  background: var(--yellow); color: #000;
  text-align: center; padding: 10px;
  font-family: 'Outfit', sans-serif; font-weight: 600;
  font-size: 0.85rem; letter-spacing: 0.08em;
  animation: flash-in 0.3s ease, flash-out 0.5s ease 2s forwards;
}
@keyframes flash-in  { from { transform: translateY(-100%); } to { transform: translateY(0); } }
@keyframes flash-out { to   { transform: translateY(-100%); opacity: 0; } }

/* Header */
.hd {
  width: 100%; max-width: 760px; padding: 20px 28px;
  display: flex; align-items: center; justify-content: space-between;
  border-bottom: 1px solid var(--border);
}
.hd-logo {
  font-family: 'Bebas Neue', sans-serif; font-size: 1.6rem;
  letter-spacing: 0.12em; color: var(--yellow); cursor: default;
}
.hd-right { display: flex; gap: 10px; align-items: center; }
.pro-badge {
  font-size: 0.68rem; letter-spacing: 0.2em; font-weight: 600;
  color: var(--yellow); background: rgba(245,226,0,0.1);
  border: 1px solid rgba(245,226,0,0.25); padding: 5px 12px;
}
.hd-saved-btn {
  background: var(--surface2); border: 1px solid var(--border2);
  color: var(--red); font-size: 0.8rem; padding: 7px 14px;
  cursor: pointer; font-family: 'Outfit', sans-serif;
  transition: background 0.2s;
}
.hd-saved-btn:hover { background: rgba(255,77,109,0.1); }
.hd-pro {
  background: var(--yellow); color: #000; border: none;
  font-family: 'Outfit', sans-serif; font-size: 0.75rem;
  font-weight: 600; letter-spacing: 0.08em;
  padding: 8px 18px; cursor: pointer; transition: filter 0.2s;
}
.hd-pro:hover { filter: brightness(1.1); }

/* Main */
.main {
  flex: 1; display: flex; flex-direction: column; align-items: center;
  padding: 48px 24px 40px; width: 100%; max-width: 680px;
}

/* Moods */
.moods { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 52px; }
.mood-pill {
  background: var(--surface); border: 1px solid var(--border);
  color: var(--dim2); font-family: 'Outfit', sans-serif;
  font-size: 0.78rem; font-weight: 500; letter-spacing: 0.04em;
  padding: 7px 16px; cursor: pointer; position: relative;
  display: flex; align-items: center; gap: 5px;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
.mood-pill:hover:not(.mood-locked) { background: var(--surface2); border-color: var(--border2); color: var(--text); }
.mood-active { background: var(--yellow) !important; border-color: var(--yellow) !important; color: #000 !important; font-weight: 600; }
.mood-locked { opacity: 0.45; }
.mood-locked:hover { opacity: 0.6; }
.mood-lock { font-size: 0.52rem; letter-spacing: 0.12em; background: rgba(245,226,0,0.12); color: var(--yellow); padding: 1px 5px; margin-left: 2px; }

/* Button */
.btn-zone { display: flex; flex-direction: column; align-items: center; gap: 14px; margin-bottom: 48px; }
.nudge-btn {
  width: 200px; height: 200px; border-radius: 50%;
  background: var(--yellow); border: none; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  transition: transform 0.12s cubic-bezier(0.34,1.56,0.64,1), filter 0.2s;
  animation: btn-pulse 3s ease-in-out infinite;
}
.nudge-btn:hover:not(:disabled) { transform: scale(1.06); filter: brightness(1.08); animation: none; box-shadow: 0 0 40px rgba(245,226,0,0.22); }
.nudge-btn:active:not(:disabled) { transform: scale(0.94); animation: none; }
.nudge-btn:disabled { cursor: default; animation: none; }
.nudge-loading { opacity: 0.85; animation: none !important; }
@keyframes btn-pulse {
  0%,100% { box-shadow: 0 0 0 0 rgba(245,226,0,0.22); }
  50%      { box-shadow: 0 0 0 18px rgba(245,226,0,0); }
}
.btn-label { font-family: 'Bebas Neue', sans-serif; font-size: 2rem; letter-spacing: 0.12em; color: #000; line-height: 1; }
.btn-sub { font-family: 'Outfit', sans-serif; font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase; color: rgba(0,0,0,0.4); font-weight: 500; }
.btn-spinner { width: 36px; height: 36px; border: 3px solid rgba(0,0,0,0.18); border-top-color: #000; border-radius: 50%; animation: spin 0.75s linear infinite; display: block; }
@keyframes spin { to { transform: rotate(360deg); } }
.nudge-count { font-size: 0.7rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--dim); }

.error { color: var(--red); font-size: 0.82rem; font-style: italic; margin-bottom: 20px; }
.tagline { text-align: center; color: var(--dim); font-size: 0.95rem; line-height: 1.75; font-family: 'Lora', serif; font-style: italic; margin-top: 8px; }
.tagline em { color: rgba(245,226,0,0.45); }

/* Card */
.card { width: 100%; max-width: 600px; background: var(--surface); border: 1px solid var(--border2); padding: 32px 32px 26px; }
.card-enter { animation: card-in 0.4s cubic-bezier(0.22,1,0.36,1) both; }
.card-leave { animation: card-out 0.25s ease both; }
@keyframes card-in  { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
@keyframes card-out { from { opacity: 1; } to { opacity: 0; transform: translateY(-12px); } }
.card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.card-meta { display: flex; align-items: center; gap: 10px; }
.card-vibe { font-size: 1.1rem; }
.card-duration { font-size: 0.68rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--dim); font-weight: 500; }
.card-title { font-family: 'Bebas Neue', sans-serif; font-size: clamp(2rem, 5vw, 3rem); letter-spacing: 0.05em; line-height: 0.95; color: var(--text); margin-bottom: 14px; }
.card-hook { font-family: 'Lora', serif; font-size: 1.05rem; font-style: italic; color: var(--yellow); line-height: 1.55; margin-bottom: 14px; }
.card-desc { font-size: 0.88rem; line-height: 1.72; color: var(--dim2); margin-bottom: 28px; }
.card-actions { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; }
.card-go { flex: 1; background: var(--yellow); color: #000; border: none; font-family: 'Outfit', sans-serif; font-size: 0.8rem; font-weight: 600; letter-spacing: 0.08em; padding: 13px 20px; cursor: pointer; text-align: left; transition: filter 0.2s; }
.card-go:hover { filter: brightness(1.08); }
.card-save { background: var(--surface2); border: 1px solid var(--border2); color: var(--dim); font-size: 1.2rem; width: 46px; height: 46px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
.card-save:hover { border-color: var(--red); color: var(--red); }
.card-saved { color: var(--red) !important; border-color: var(--red) !important; }
.card-search-hint { display: flex; gap: 8px; align-items: flex-start; background: var(--surface2); padding: 10px 14px; border: 1px solid var(--border); }
.hint-icon { color: var(--dim); font-size: 0.85rem; flex-shrink: 0; margin-top: 1px; }
.hint-text { font-size: 0.72rem; color: var(--dim); font-family: 'Outfit', monospace; line-height: 1.5; word-break: break-all; }

/* Footer */
.ft { width: 100%; max-width: 760px; padding: 18px 28px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: var(--dim); }
.ft-pro { background: transparent; border: none; color: var(--yellow); font-size: 0.72rem; cursor: pointer; letter-spacing: 0.1em; font-family: 'Outfit', sans-serif; font-weight: 500; transition: opacity 0.2s; }
.ft-pro:hover { opacity: 0.75; }

/* Drawer */
.drawer-overlay { position: fixed; inset: 0; background: rgba(11,11,11,0.75); z-index: 100; display: flex; justify-content: flex-end; backdrop-filter: blur(4px); animation: fadein 0.25s ease; }
.drawer { width: 360px; max-width: 95vw; height: 100vh; background: #111; border-left: 1px solid var(--border2); display: flex; flex-direction: column; animation: slide-in 0.3s cubic-bezier(0.22,1,0.36,1); }
@keyframes slide-in { from { transform: translateX(100%); } to { transform: translateX(0); } }
.drawer-header { display: flex; justify-content: space-between; align-items: center; padding: 24px 24px 20px; border-bottom: 1px solid var(--border); }
.drawer-title { font-family: 'Bebas Neue', sans-serif; font-size: 1.4rem; letter-spacing: 0.12em; }
.drawer-close { background: transparent; border: none; color: var(--dim); font-size: 1rem; cursor: pointer; transition: color 0.2s; }
.drawer-close:hover { color: var(--text); }
.drawer-empty { padding: 40px 24px; color: var(--dim); font-style: italic; font-size: 0.9rem; line-height: 1.7; text-align: center; }
.drawer-list { overflow-y: auto; flex: 1; padding: 16px; display: flex; flex-direction: column; gap: 10px; scrollbar-width: thin; scrollbar-color: var(--border2) transparent; }
.drawer-item { background: var(--surface2); border: 1px solid var(--border); padding: 16px; cursor: pointer; transition: border-color 0.2s; }
.drawer-item:hover { border-color: var(--yellow); }
.drawer-item-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.drawer-item-duration { font-size: 0.65rem; color: var(--dim); letter-spacing: 0.1em; }
.drawer-item-title { font-family: 'Bebas Neue', sans-serif; font-size: 1.15rem; letter-spacing: 0.06em; margin-bottom: 4px; }
.drawer-item-hook { font-size: 0.75rem; color: var(--dim2); font-style: italic; line-height: 1.5; }
.drawer-clear { background: transparent; border: 1px solid var(--border); color: var(--dim); font-size: 0.72rem; letter-spacing: 0.1em; padding: 9px; cursor: pointer; margin-top: 6px; font-family: 'Outfit', sans-serif; transition: all 0.2s; }
.drawer-clear:hover { border-color: var(--red); color: var(--red); }

/* Modals */
.modal-overlay { position: fixed; inset: 0; background: rgba(11,11,11,0.88); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 20px; backdrop-filter: blur(6px); animation: fadein 0.25s ease; }
@keyframes fadein { from { opacity: 0; } to { opacity: 1; } }

/* Pro modal */
.pro-modal { background: #111; border: 1px solid rgba(245,226,0,0.22); max-width: 480px; width: 100%; padding: 44px 40px; text-align: center; animation: modal-in 0.3s cubic-bezier(0.22,1,0.36,1); }
@keyframes modal-in { from { opacity: 0; transform: scale(0.94) translateY(12px); } to { opacity: 1; transform: scale(1) translateY(0); } }
.pro-modal-tag { font-family: 'Outfit', sans-serif; font-size: 0.65rem; letter-spacing: 0.35em; color: var(--yellow); margin-bottom: 14px; text-transform: uppercase; font-weight: 600; }
.pro-modal-title { font-family: 'Bebas Neue', sans-serif; font-size: 2.8rem; letter-spacing: 0.08em; color: var(--text); margin-bottom: 10px; }
.pro-modal-sub { font-size: 0.9rem; color: var(--dim2); line-height: 1.7; margin-bottom: 32px; }
.pro-plans { display: flex; gap: 12px; margin-bottom: 32px; }
.pro-plan { flex: 1; background: var(--surface2); border: 1px solid var(--border2); padding: 20px 14px 16px; position: relative; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pro-plan.featured { border-color: var(--yellow); }
.plan-badge { position: absolute; top: -11px; left: 50%; transform: translateX(-50%); background: var(--yellow); color: #000; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.1em; padding: 2px 10px; white-space: nowrap; text-transform: uppercase; }
.plan-price { font-family: 'Bebas Neue', sans-serif; font-size: 2.2rem; letter-spacing: 0.04em; color: var(--text); line-height: 1; }
.plan-price span { font-size: 1rem; color: var(--dim); }
.plan-label { font-size: 0.7rem; color: var(--dim); letter-spacing: 0.1em; text-transform: uppercase; }
.plan-btn { margin-top: 12px; width: 100%; background: var(--yellow); color: #000; border: none; font-family: 'Outfit', sans-serif; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; padding: 9px 0; cursor: pointer; transition: filter 0.2s; }
.plan-btn:hover { filter: brightness(1.1); }
.plan-btn-ghost { background: transparent; border: 1px solid var(--border2); color: var(--dim2); }
.plan-btn-ghost:hover { filter: none; background: var(--surface); border-color: var(--border2); color: var(--text); }
.pro-features { list-style: none; text-align: left; margin-bottom: 24px; display: flex; flex-direction: column; gap: 10px; }
.pro-features li { font-size: 0.85rem; color: var(--dim2); display: flex; gap: 10px; align-items: center; }
.feat-dot { color: var(--yellow); font-size: 0.6rem; flex-shrink: 0; }
.pro-dismiss { background: transparent; border: none; font-size: 0.75rem; color: var(--dim); cursor: pointer; font-family: 'Outfit', sans-serif; text-decoration: underline; text-underline-offset: 3px; transition: color 0.2s; padding: 4px 0; }
.pro-dismiss:hover { color: var(--text); }

/* Key modal */
.key-modal { background: #111; border: 1px solid rgba(245,226,0,0.22); max-width: 440px; width: 100%; padding: 44px 40px; text-align: center; animation: modal-in 0.3s cubic-bezier(0.22,1,0.36,1); }
.key-modal-title { font-family: 'Bebas Neue', sans-serif; font-size: 2rem; letter-spacing: 0.08em; color: var(--text); margin-bottom: 12px; }
.key-modal-sub { font-size: 0.85rem; color: var(--dim2); line-height: 1.7; margin-bottom: 28px; }
.key-input { width: 100%; background: var(--surface2); border: 1px solid var(--border2); color: var(--text); font-family: 'Outfit', monospace; font-size: 0.8rem; padding: 14px 16px; letter-spacing: 0.05em; outline: none; margin-bottom: 8px; transition: border-color 0.2s; }
.key-input:focus { border-color: rgba(245,226,0,0.5); }
.key-input-error { border-color: var(--red) !important; }
.key-error-msg { font-size: 0.78rem; color: var(--red); margin-bottom: 12px; font-style: italic; }
.key-submit { width: 100%; background: var(--yellow); color: #000; border: none; font-family: 'Outfit', sans-serif; font-size: 0.85rem; font-weight: 700; letter-spacing: 0.1em; padding: 15px; cursor: pointer; margin-bottom: 14px; transition: filter 0.2s; }
.key-submit:hover:not(:disabled) { filter: brightness(1.08); }
.key-submit:disabled { opacity: 0.4; cursor: default; }

@media (max-width: 500px) {
  .hd { padding: 16px 18px; }
  .main { padding: 32px 16px 32px; }
  .card { padding: 24px 20px 20px; }
  .pro-modal, .key-modal { padding: 36px 24px; }
  .pro-plans { flex-direction: column; }
  .nudge-btn { width: 170px; height: 170px; }
  .btn-label { font-size: 1.7rem; }
}
`;
