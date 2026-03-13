import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import Auth from "./Auth";

const mockData = {
  AAPL: {
    name: "Apple Inc.",
    price: 189.45,
    change: +2.34,
    changePct: +1.25,
    sentiment: 78,
    sentimentLabel: "Bullish",
    rsi: 62,
    analystRating: "Buy",
    analystScore: 4.2,
    buys: 28,
    holds: 6,
    sells: 2,
    news: [
      { title: "Apple hits record iPhone sales in Q2", source: "Bloomberg", time: "2h ago", sentiment: "positive" },
      { title: "Apple Vision Pro demand exceeds forecasts", source: "Reuters", time: "4h ago", sentiment: "positive" },
      { title: "Antitrust probe into App Store continues", source: "WSJ", time: "6h ago", sentiment: "negative" },
      { title: "Apple expands AI features in iOS 19", source: "TechCrunch", time: "8h ago", sentiment: "positive" },
    ],
    aiSummary: "Apple shows strong bullish momentum driven by record iPhone sales and expanding AI integration. Minor regulatory headwinds from App Store antitrust probe pose limited downside risk. Institutional sentiment remains overwhelmingly positive.",
  },
  TSLA: {
    name: "Tesla Inc.",
    price: 242.10,
    change: -5.67,
    changePct: -2.29,
    sentiment: 42,
    sentimentLabel: "Bearish",
    rsi: 38,
    analystRating: "Hold",
    analystScore: 3.1,
    buys: 12,
    holds: 14,
    sells: 10,
    news: [
      { title: "Tesla delivery numbers miss estimates", source: "Bloomberg", time: "1h ago", sentiment: "negative" },
      { title: "Musk hints at new affordable EV model", source: "Reuters", time: "3h ago", sentiment: "positive" },
      { title: "Tesla faces increased competition in China", source: "FT", time: "5h ago", sentiment: "negative" },
      { title: "Autopilot safety concerns raised by NHTSA", source: "WSJ", time: "9h ago", sentiment: "negative" },
    ],
    aiSummary: "Tesla faces near-term headwinds with delivery misses and intensifying Chinese competition. RSI approaching oversold territory may signal a short-term bounce opportunity. Long-term EV leadership position remains intact but margins under pressure.",
  },
  NVDA: {
    name: "NVIDIA Corp.",
    price: 875.30,
    change: +18.92,
    changePct: +2.21,
    sentiment: 91,
    sentimentLabel: "Strong Buy",
    rsi: 71,
    analystRating: "Strong Buy",
    analystScore: 4.8,
    buys: 38,
    holds: 3,
    sells: 0,
    news: [
      { title: "NVIDIA Blackwell chips see unprecedented demand", source: "Bloomberg", time: "30m ago", sentiment: "positive" },
      { title: "Data center revenue up 400% YoY", source: "Reuters", time: "2h ago", sentiment: "positive" },
      { title: "NVIDIA expands partnership with Microsoft Azure", source: "TechCrunch", time: "4h ago", sentiment: "positive" },
      { title: "Supply constraints may limit near-term growth", source: "WSJ", time: "7h ago", sentiment: "negative" },
    ],
    aiSummary: "NVIDIA continues its extraordinary AI-driven growth trajectory with Blackwell demand exceeding all projections. RSI at 71 indicates overbought conditions — short-term pullback possible but long-term bull case remains exceptionally strong.",
  },
};

const tierConfig = {
  free: { label: "Free", searches: 3, maxSearches: 5, color: "#6b7280", features: ["Basic sentiment"] },
  pro: { label: "Pro", searches: 47, maxSearches: null, color: "#3b82f6", features: ["All data sources", "Unlimited searches"] },
  elite: { label: "Elite", searches: 12, maxSearches: null, color: "#f59e0b", features: ["AI deep dives", "Alerts", "Early signals"] },
};

function SentimentGauge({ score }) {
  const color = score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#ef4444";
  const rotation = (score / 100) * 180 - 90;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
      <svg width="120" height="70" viewBox="0 0 120 70">
        <path d="M 10 65 A 50 50 0 0 1 110 65" fill="none" stroke="#1f2937" strokeWidth="10" strokeLinecap="round" />
        <path d="M 10 65 A 50 50 0 0 1 110 65" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${(score / 100) * 157} 157`} style={{ transition: "stroke-dasharray 0.8s ease" }} />
        <g transform={`rotate(${rotation}, 60, 65)`}>
          <line x1="60" y1="65" x2="60" y2="22" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <circle cx="60" cy="65" r="4" fill="white" />
        </g>
        <text x="60" y="58" textAnchor="middle" fill={color} fontSize="16" fontWeight="bold" fontFamily="monospace">{score}</text>
      </svg>
    </div>
  );
}

function RSIBar({ value }) {
  const color = value >= 70 ? "#ef4444" : value <= 30 ? "#10b981" : "#3b82f6";
  const label = value >= 70 ? "Overbought" : value <= 30 ? "Oversold" : "Neutral";
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ color: "#9ca3af", fontSize: "12px" }}>RSI (14)</span>
        <span style={{ color, fontSize: "12px", fontWeight: "600" }}>{value} — {label}</span>
      </div>
      <div style={{ background: "#1f2937", borderRadius: "4px", height: "8px", position: "relative" }}>
        <div style={{ position: "absolute", left: "30%", right: "30%", top: 0, bottom: 0, background: "#374151", borderRadius: "2px" }} />
        <div style={{ width: `${value}%`, height: "100%", background: `linear-gradient(90deg, #10b981, ${color})`, borderRadius: "4px", transition: "width 0.6s ease" }} />
        <div style={{ position: "absolute", left: "30%", top: "-4px", width: "1px", height: "16px", background: "#10b981", opacity: 0.5 }} />
        <div style={{ position: "absolute", left: "70%", top: "-4px", width: "1px", height: "16px", background: "#ef4444", opacity: 0.5 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "4px" }}>
        <span style={{ color: "#4b5563", fontSize: "10px" }}>0</span>
        <span style={{ color: "#4b5563", fontSize: "10px" }}>30</span>
        <span style={{ color: "#4b5563", fontSize: "10px" }}>70</span>
        <span style={{ color: "#4b5563", fontSize: "10px" }}>100</span>
      </div>
    </div>
  );
}

function AnalystBar({ buys, holds, sells }) {
  const total = buys + holds + sells;
  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", borderRadius: "6px", overflow: "hidden", height: "12px", marginBottom: "8px" }}>
        <div style={{ width: `${(buys / total) * 100}%`, background: "#10b981", transition: "width 0.6s ease" }} />
        <div style={{ width: `${(holds / total) * 100}%`, background: "#f59e0b" }} />
        <div style={{ width: `${(sells / total) * 100}%`, background: "#ef4444" }} />
      </div>
      <div style={{ display: "flex", gap: "16px" }}>
        <span style={{ color: "#10b981", fontSize: "12px" }}>● Buy {buys}</span>
        <span style={{ color: "#f59e0b", fontSize: "12px" }}>● Hold {holds}</span>
        <span style={{ color: "#ef4444", fontSize: "12px" }}>● Sell {sells}</span>
      </div>
    </div>
  );
}

export default function App() {
  const [ticker, setTicker] = useState("");
  const [activeStock, setActiveStock] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tier] = useState("free");
  const [searchHistory, setSearchHistory] = useState(["AAPL", "NVDA"]);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setActiveStock(null);
  };

  if (authLoading) return (
    <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: "#3b82f6", fontFamily: "monospace", fontSize: "14px" }}>Loading...</div>
    </div>
  );

  if (!user) return <Auth onLogin={setUser} />;

  const tierInfo = tierConfig[tier];

  const handleUpgrade = async () => {
    try {
      const response = await fetch("http://localhost:8000/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier: "pro" }),
      });
      const data = await response.json();
      if (data.url) window.location.href = data.url;
    } catch (err) {
      alert("Could not start checkout. Make sure backend is running.");
    }
  };

  const handleSearch = async (overrideTicker) => {
    const val = typeof overrideTicker === "string" ? overrideTicker : ticker;
    const symbol = val.toUpperCase().trim();
    if (!symbol) return;
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:8000/analyze/${symbol}`);
      if (!response.ok) throw new Error("Stock not found");
      const data = await response.json();
      setActiveStock(data);
      setSearchHistory(prev => [symbol, ...prev.filter(s => s !== symbol)].slice(0, 5));
    } catch (err) {
      alert(`Could not find data for "${symbol}". Try another ticker.`);
    } finally {
      setLoading(false);
    }
  };

  const sentimentColor = activeStock
    ? activeStock.sentiment >= 70 ? "#10b981" : activeStock.sentiment >= 40 ? "#f59e0b" : "#ef4444"
    : "#3b82f6";

  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb", fontFamily: "'Courier New', monospace" }}>
      {/* Top Nav */}
      <nav style={{ borderBottom: "1px solid #111827", padding: "0 32px", display: "flex", alignItems: "center", justifyContent: "space-between", height: "60px", background: "#030712", position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "28px", height: "28px", background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "bold" }}>S</div>
          <span style={{ fontSize: "16px", fontWeight: "700", letterSpacing: "0.05em", color: "white" }}>Signal<span style={{ color: "#3b82f6" }}>IQ</span></span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ background: "#0f172a", border: `1px solid ${tierInfo.color}`, borderRadius: "20px", padding: "4px 12px", fontSize: "11px", color: tierInfo.color, fontWeight: "600" }}>
            {tierInfo.label.toUpperCase()} TIER
          </div>
          {tier === "free" && (
            <div style={{ background: "#0f172a", border: "1px solid #1f2937", borderRadius: "20px", padding: "4px 12px", fontSize: "11px", color: "#6b7280" }}>
              {tierInfo.searches}/{tierInfo.maxSearches} searches
            </div>
          )}
          <button onClick={handleUpgrade} style={{ background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", border: "none", borderRadius: "6px", padding: "6px 14px", color: "white", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
            Upgrade
          </button>
          <button onClick={handleLogout} style={{ background: "transparent", border: "1px solid #1f2937", borderRadius: "6px", padding: "6px 14px", color: "#6b7280", fontSize: "12px", cursor: "pointer" }}>
            Logout
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px 24px" }}>
        {/* Hero Search */}
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <h1 style={{ fontSize: "36px", fontWeight: "800", letterSpacing: "-0.02em", marginBottom: "8px", background: "linear-gradient(135deg, #f9fafb, #6b7280)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            AI Stock Intelligence
          </h1>
          <p style={{ color: "#4b5563", fontSize: "14px", marginBottom: "32px" }}>Real-time sentiment · RSI · Analyst ratings · News</p>

          <div style={{ display: "flex", gap: "12px", maxWidth: "480px", margin: "0 auto" }}>
            <input
              value={ticker}
              onChange={e => setTicker(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Enter ticker (AAPL, TSLA, NVDA...)"
              style={{ flex: 1, background: "#0f172a", border: "1px solid #1f2937", borderRadius: "8px", padding: "12px 16px", color: "white", fontSize: "14px", outline: "none", fontFamily: "inherit", letterSpacing: "0.05em" }}
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              style={{ background: loading ? "#1f2937" : "linear-gradient(135deg, #3b82f6, #8b5cf6)", border: "none", borderRadius: "8px", padding: "12px 24px", color: "white", fontSize: "14px", fontWeight: "700", cursor: loading ? "not-allowed" : "pointer", letterSpacing: "0.05em", transition: "all 0.2s" }}>
              {loading ? "..." : "ANALYZE"}
            </button>
          </div>

          {/* Recent searches */}
          {searchHistory.length > 0 && (
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "16px", flexWrap: "wrap" }}>
              {searchHistory.map(s => (
                <button key={s} onClick={() => { setTicker(s); }} style={{ background: "#0f172a", border: "1px solid #1f2937", borderRadius: "4px", padding: "4px 10px", color: "#6b7280", fontSize: "11px", cursor: "pointer", fontFamily: "inherit" }}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results */}
        {activeStock && (
          <div style={{ animation: "fadeIn 0.4s ease" }}>
            {/* Stock Header */}
            <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "12px", padding: "24px", marginBottom: "20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "baseline", gap: "12px" }}>
                  <h2 style={{ fontSize: "28px", fontWeight: "800", color: "white", margin: 0 }}>{activeStock.symbol}</h2>
                  <span style={{ color: "#4b5563", fontSize: "14px" }}>{activeStock.name}</span>
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: "12px", marginTop: "8px" }}>
                  <span style={{ fontSize: "32px", fontWeight: "700", color: "white" }}>${Number(activeStock.price).toFixed(2)}</span>
                  <span style={{ fontSize: "16px", color: activeStock.change >= 0 ? "#10b981" : "#ef4444", fontWeight: "600" }}>
                    {activeStock.change >= 0 ? "+" : ""}{Number(activeStock.change).toFixed(2)} ({activeStock.change >= 0 ? "+" : ""}{Number(activeStock.changePct).toFixed(2)}%)
                  </span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "12px", color: "#4b5563", marginBottom: "4px" }}>OVERALL SIGNAL</div>
                <div style={{ fontSize: "20px", fontWeight: "800", color: sentimentColor }}>{activeStock.sentimentLabel.toUpperCase()}</div>
                <div style={{ fontSize: "12px", color: "#4b5563", marginTop: "4px" }}>Analyst: {activeStock.analystRating} ({activeStock.analystScore}/5)</div>
              </div>
            </div>

            {/* 3 Column Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px", marginBottom: "16px" }}>
              {/* Sentiment */}
              <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "12px", padding: "24px" }}>
                <div style={{ fontSize: "11px", color: "#4b5563", letterSpacing: "0.1em", marginBottom: "16px" }}>SENTIMENT SCORE</div>
                <SentimentGauge score={activeStock.sentiment} />
                <div style={{ textAlign: "center", marginTop: "8px" }}>
                  <span style={{ fontSize: "20px", fontWeight: "700", color: sentimentColor }}>{activeStock.sentimentLabel}</span>
                </div>
              </div>

              {/* RSI */}
              <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "12px", padding: "24px" }}>
                <div style={{ fontSize: "11px", color: "#4b5563", letterSpacing: "0.1em", marginBottom: "16px" }}>TECHNICAL INDICATOR</div>
                <RSIBar value={activeStock.rsi} />
              </div>

              {/* Analyst Ratings */}
              <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "12px", padding: "24px" }}>
                <div style={{ fontSize: "11px", color: "#4b5563", letterSpacing: "0.1em", marginBottom: "16px" }}>ANALYST RATINGS</div>
                <AnalystBar buys={activeStock.buys} holds={activeStock.holds} sells={activeStock.sells} />
              </div>
            </div>

            {/* AI Summary */}
            <div style={{ background: "#0a0f1a", border: "1px solid #1d4ed8", borderRadius: "12px", padding: "24px", marginBottom: "16px", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: "linear-gradient(90deg, #3b82f6, #8b5cf6)" }} />
              <div style={{ fontSize: "11px", color: "#3b82f6", letterSpacing: "0.1em", marginBottom: "12px" }}>⚡ AI DEEP DIVE</div>
              <p style={{ color: "#d1d5db", fontSize: "14px", lineHeight: "1.7", margin: 0 }}>{activeStock.aiSummary}</p>
              {tier === "free" && (
                <div style={{ marginTop: "16px", padding: "12px", background: "#0f172a", borderRadius: "8px", border: "1px dashed #1f2937", textAlign: "center" }}>
                  <span style={{ color: "#4b5563", fontSize: "12px" }}>🔒 Full AI analysis available on </span>
                  <span style={{ color: "#f59e0b", fontSize: "12px", fontWeight: "600" }}>Elite plan</span>
                </div>
              )}
            </div>

            {/* News Feed */}
            <div style={{ background: "#0a0f1a", border: "1px solid #111827", borderRadius: "12px", padding: "24px" }}>
              <div style={{ fontSize: "11px", color: "#4b5563", letterSpacing: "0.1em", marginBottom: "16px" }}>LATEST NEWS</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {activeStock.news.map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "12px", background: "#060d1a", borderRadius: "8px", border: "1px solid #0f172a" }}>
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", marginTop: "5px", flexShrink: 0, background: item.sentiment === "positive" ? "#10b981" : item.sentiment === "negative" ? "#ef4444" : "#f59e0b" }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontSize: "13px", color: "#e5e7eb", lineHeight: "1.4" }}>{item.title}</p>
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                        <span style={{ fontSize: "11px", color: "#4b5563" }}>{item.source}</span>
                        <span style={{ fontSize: "11px", color: "#374151" }}>·</span>
                        <span style={{ fontSize: "11px", color: "#4b5563" }}>{item.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!activeStock && !loading && (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <div style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.2 }}>📈</div>
            <p style={{ color: "#1f2937", fontSize: "14px" }}>Search a ticker to get started</p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "24px" }}>
              {["AAPL", "TSLA", "NVDA"].map(s => (
                <button key={s} onClick={() => { setTicker(s); handleSearch(s); }} style={{ background: "#0a0f1a", border: "1px solid #1f2937", borderRadius: "8px", padding: "10px 20px", color: "#4b5563", fontSize: "13px", cursor: "pointer", fontFamily: "inherit", fontWeight: "600" }}>
                  Try {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input::placeholder { color: #374151; }
        button:hover { opacity: 0.85; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #030712; } ::-webkit-scrollbar-thumb { background: #1f2937; }
      `}</style>
    </div>
  );
}