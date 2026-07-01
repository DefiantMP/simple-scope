'use client';
import { useState } from 'react';

const WATCHLIST = [
  { name: 'AMD', pe: 63 },
  { name: 'Intel', pe: 110 },
  { name: 'Marvell', pe: 52 },
  { name: 'Broadcom', pe: 30 },
  { name: 'Appl. Matl.', pe: 32 },
  { name: 'Nvidia', pe: 24 },
  { name: 'Lam Research', pe: 44 },
  { name: 'ASML', pe: 45 },
  { name: 'Micron', pe: 9 },
];

const MACRO = [
  { label: 'Oil Price',          unit: '$/bbl', threshold: 100, dir: 'above', value: null, warn: null, scanKey: 'oilPrice' },
  { label: '10-Yr Yield',        unit: '%',     threshold: 4.5, dir: 'above', value: null, warn: null, scanKey: 'tenYrYield' },
  { label: 'VIX',                unit: '',      threshold: 30,  dir: 'above', value: null, warn: null, scanKey: 'vix' },
  { label: 'Inflation Exp.',     unit: '%',     threshold: 4.5, dir: 'above', value: null, warn: null, scanKey: 'inflationExp' },
  { label: 'Earnings Proximity', unit: '',      threshold: null, dir: null,   value: null, warn: null, scanKey: 'earningsProximity' },
  { label: 'HY Credit Spread',   unit: 'bps',  threshold: 400, dir: 'above', value: null, warn: null, scanKey: 'hySpread' },
  { label: 'AI IPO Pipeline',    unit: '',      threshold: null, dir: null,   value: null, warn: null, scanKey: 'aiIpo' },
];

const BUY = [
  { label: 'VIX above 30',           met: false, scanKey: 'buyVixAbove30'    },
  { label: 'Fed not signaling hike',  met: true,  scanKey: 'buyFedNotHiking'  },
  { label: 'Deleveraging ≥ 1 month', met: false, scanKey: 'buyDeleveraging'   },
  { label: 'Strong leading sectors',  met: true,  scanKey: 'buyLeadingSectors' },
  { label: 'Healthy sector earnings', met: true,  scanKey: 'buySectorEarnings' },
];

const TRIGGERS = [
  { id: 'earnings', name: 'Earnings Miss', desc: 'Revenue or earnings warning from major tech / semi' },
  { id: 'fed', name: 'Fed Rate Hike', desc: 'Federal Reserve pivots toward raising interest rates' },
  { id: 'valuation', name: 'Valuation Breach', desc: 'Sector forward P/E median exceeds 50–60x' },
];

const GREEN = '#5cb87a';
const GREEN_DIM = '#2d6e45';
const GREEN_BG = 'rgba(26,77,46,0.25)';
const RED = '#e05c5c';
const RED_BG = 'rgba(122,31,31,0.2)';
const AMBER = '#c9962a';
const MUTED = '#6a6a6a';
const SURFACE = '#242424';
const SURFACE2 = '#2e2e2e';
const BORDER = 'rgba(255,255,255,0.07)';

function peColor(pe: number) {
  if (pe >= 60) return RED;
  if (pe >= 40) return AMBER;
  return GREEN;
}

function Badge({ status }: { status: 'clear' | 'hit' | 'scanning' }) {
  const cfg = {
    clear:    { bg: GREEN_BG,           color: GREEN, text: 'CLEAR' },
    hit:      { bg: RED_BG,             color: RED,   text: 'HIT' },
    scanning: { bg: 'rgba(122,92,26,0.2)', color: AMBER, text: '...' },
  }[status];
  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 5, background: cfg.bg, color: cfg.color, letterSpacing: '0.06em' }}>
      {cfg.text}
    </span>
  );
}

export default function Home() {
  const [screen, setScreen] = useState('triggers');
  const [loading, setLoading] = useState(false);
  const [analyses, setAnalyses] = useState<Record<string, {
    triggered?: boolean;
    met?: boolean;
    summary?: string;
    value?: string;
    rationale?: string;
    hypothetical?: string;
    dotPlotTrend?: string;
    votingSplit?: { higher: number; flatOrLower: number; abstain: number; total: number };
    inflationAcknowledged?: boolean;
  }>>({});
  const [openCards, setOpenCards] = useState<Record<string, boolean>>({});
  const [lastScan, setLastScan] = useState<Date | null>(null);
  const [email, setEmail] = useState('');
  const [emailSaved, setEmailSaved] = useState(false);
  const [autoScan, setAutoScan] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanCached, setScanCached] = useState(false);

  const anyHit = Object.values(analyses).some((a) => a?.triggered);
  const median = [...WATCHLIST.map((s) => s.pe)].sort((a, b) => a - b)[Math.floor(WATCHLIST.length / 2)];
  const metCount = BUY.filter((b) => analyses[b.scanKey]?.met ?? b.met).length;

  const toggleCard = (id: string) => setOpenCards((p) => ({ ...p, [id]: !p[id] }));

  const runScan = async () => {
    setLoading(true);
    setScanError('');
    setAnalyses({});
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 8000,
          tools: [{ type: 'web_search_20250305', name: 'web_search' }],
          system: 'You are a financial market monitor. Search for recent news and data, then return ONLY the JSON object below — nothing else. Your entire response must start with { and end with }. Do not include any analysis, explanation, thinking text, summary, or preamble before or after the JSON under any circumstances.\n{"earnings":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"..."},"fed":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","dotPlotTrend":"flat","votingSplit":{"higher":0,"flatOrLower":0,"abstain":0,"total":0},"inflationAcknowledged":false},"valuation":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"..."},"earningsProximity":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"hySpread":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"aiIpo":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"oilPrice":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"tenYrYield":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"vix":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"inflationExp":{"triggered":false,"summary":"...","rationale":"...","hypothetical":"...","value":"..."},"buyVixAbove30":{"met":false,"summary":"...","rationale":"...","hypothetical":"..."},"buyFedNotHiking":{"met":false,"summary":"...","rationale":"...","hypothetical":"..."},"buyDeleveraging":{"met":false,"summary":"...","rationale":"...","hypothetical":"..."},"buyLeadingSectors":{"met":false,"summary":"...","rationale":"...","hypothetical":"..."},"buySectorEarnings":{"met":false,"summary":"...","rationale":"...","hypothetical":"..."}}\nRules — TRIGGERS (triggered=true means risk present): earnings: triggered=true if AMD/Nvidia/Intel/ASML/Broadcom/Marvell/Lam/Micron/AMAT or big tech warned on revenue or earnings recently. fed: triggered=true if dot-plot median year-end rate trending rising vs prior FOMC meeting AND/OR majority of voting members favor higher rates; dotPlotTrend=rising/flat/falling vs prior meeting; votingSplit counts voting members favoring higher/flatOrLower/abstain (total must equal higher+flatOrLower+abstain exactly; distribute ambiguity into abstain); inflationAcknowledged=true if any Fed official explicitly stated inflation above target recently. valuation: triggered=true if tech/semi forward P/E medians widely reported above 50-60x. earningsProximity: triggered=true if major earnings from AMD/Nvidia/Intel/ASML/Broadcom/Marvell/Lam/Micron/AMAT/Apple/Microsoft/Meta/Alphabet within 2 weeks OR recent one showed weakness; include days-to-report and weakness signal in value. hySpread: triggered=true if ICE BofA HY spread above 400bps or widened meaningfully; include current bps in value. aiIpo: triggered=true if imminent IPO activity from major AI companies (OpenAI, Anthropic, xAI, Databricks, etc.) signals froth; include names and timing in value. oilPrice: triggered=true if WTI crude above $100/bbl; include current price in value (e.g. "$87.50/bbl"). tenYrYield: triggered=true if 10-year Treasury yield above 4.5%; include current yield in value (e.g. "4.52%"). vix: triggered=true if VIX above 30; include current level in value (e.g. "14.3"). inflationExp: triggered=true if 5-year breakeven or 1-year inflation expectations above 4.5%; include current reading in value (e.g. "4.8%"). BUY CONDITIONS (met=true means condition satisfied): buyVixAbove30: met=true if VIX currently above 30 (capitulation signal). buyFedNotHiking: met=true if Fed NOT signaling imminent rate hike. buyDeleveraging: met=true if market in sustained deleveraging for at least 1 month. buyLeadingSectors: met=true if tech/growth/semi showing relative strength vs defensives. buySectorEarnings: met=true if semiconductor and big tech earnings broadly healthy with no widespread revenue warnings. ALL 15 indicators: summary=1-2 plain sentences on current status. rationale=plain English why this matters for the portfolio. hypothetical=1-2 plain English sentences describing what the CURRENT real value or status from this scan actually implies right now — reference the specific number or condition found and say what it means in plain terms (e.g. "At $87/bbl, oil is well below the danger zone — no pressure on margins or transport costs right now." or "The HY spread at 320bps is comfortably inside the 400bps threshold, suggesting credit markets aren\'t pricing in stress."). No jargon, conversational, grounded in the actual scan finding.',
          messages: [{ role: 'user', content: 'Search for latest data on all of the following: 1) semiconductor and big tech earnings warnings or misses 2) Federal Reserve: latest dot-plot median year-end rate vs prior FOMC meeting, current voting member breakdown, any Fed chair or official statements on above-target inflation 3) tech and semiconductor forward P/E valuations vs 50-60x threshold 4) upcoming earnings dates and recent results for AMD/Nvidia/Intel/ASML/Broadcom/Marvell/Lam/Micron/AMAT/Apple/Microsoft/Meta/Alphabet 5) ICE BofA High Yield credit spread current level in basis points 6) AI company IPO rumors or filings (OpenAI, Anthropic, xAI, Databricks, etc.) 7) WTI crude oil current price 8) US 10-year Treasury yield current level 9) VIX current level 10) 5-year breakeven inflation rate or consumer 1-year inflation expectation surveys. Return ONLY the JSON object.' }],
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'API error');
      }

      const data = await res.json();
      console.log('⚠️ STOP REASON IS:', data.stop_reason, '| output_tokens used:', data.usage?.output_tokens, '/ 8000');
      const tb = data.content?.findLast((b: { type: string }) => b.type === 'text') as { text: string } | undefined;

      if (tb?.text) {
        const clean = tb.text.replace(/```json|```/g, '').trim();
        console.log('RAW SCAN RESPONSE (length:', clean.length, '):\n', clean);
        try {
          const match = clean.match(/\{[\s\S]*\}/);
          if (!match) throw new Error('no JSON object found in response');
          const parsed = JSON.parse(match[0]);
          console.log('output_tokens used:', data.usage?.output_tokens, '/ 8000');
          console.log('buyVixAbove30:', JSON.stringify(parsed.buyVixAbove30));
          console.log('buyFedNotHiking:', JSON.stringify(parsed.buyFedNotHiking));
          console.log('buyDeleveraging:', JSON.stringify(parsed.buyDeleveraging));
          console.log('buyLeadingSectors:', JSON.stringify(parsed.buyLeadingSectors));
          console.log('buySectorEarnings:', JSON.stringify(parsed.buySectorEarnings));
          setAnalyses(parsed);
          setLastScan(data.cachedAt ? new Date(data.cachedAt) : new Date());
          setScanCached(data.cached ?? false);
        } catch {
          setScanError('Could not parse response. Try again.');
        }
      } else {
        setScanError('No response from AI. Try again.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setScanError(`Scan failed: ${msg}`);
    }
    setLoading(false);
  };

  // ── Shared card shell ──────────────────────────────────────────
  const Card = ({ children, style = {} }: { children: React.ReactNode; style?: React.CSSProperties }) => (
    <div style={{ background: SURFACE, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 20, marginBottom: 12, ...style }}>
      {children}
    </div>
  );

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' as const, color: MUTED, marginBottom: 14 }}>
      {children}
    </div>
  );

  // ── Triggers panel ─────────────────────────────────────────────
  const TriggersPanel = () => (
    <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 0 }}>
      {/* Status */}
      <Card style={{ border: `1px solid ${anyHit ? 'rgba(224,92,92,0.35)' : BORDER}`, background: anyHit ? 'rgba(122,31,31,0.08)' : SURFACE }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase' as const, color: MUTED, marginBottom: 6 }}>Portfolio Status</div>
            <div style={{ fontSize: 32, fontWeight: 800, color: loading ? AMBER : anyHit ? RED : GREEN, marginBottom: 6, letterSpacing: '-0.5px' }}>
              {loading ? 'Scanning...' : anyHit ? 'Action Required' : 'No Alerts'}
            </div>
            <div style={{ fontSize: 12, color: MUTED }}>
              {scanError ? (
                <span style={{ color: RED }}>{scanError}</span>
              ) : lastScan ? (
                <span>
                  Last scanned: {lastScan.toLocaleTimeString()}
                  {scanCached && <span style={{ marginLeft: 6, fontSize: 11, color: AMBER }}>· cached result</span>}
                </span>
              ) : 'Click scan to check latest news'}
            </div>
          </div>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: anyHit ? RED_BG : GREEN_BG, border: `1px solid ${anyHit ? 'rgba(224,92,92,0.2)' : 'rgba(93,184,122,0.15)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>
            {loading ? '🔍' : anyHit ? '⚠️' : '🛡️'}
          </div>
        </div>
      </Card>

      {/* Scan button */}
      <button onClick={runScan} disabled={loading} style={{ width: '100%', padding: 15, borderRadius: 10, border: 'none', background: loading ? '#7a5c1a' : GREEN_DIM, color: '#fff', fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', marginBottom: 20, transition: 'background 0.2s', letterSpacing: '0.02em' }}>
        {loading ? '⟳  Scanning latest news...' : '⚡  Scan Latest News'}
      </button>

      {/* Trigger cards */}
      <SectionLabel>Sell Triggers</SectionLabel>
      {TRIGGERS.map((t) => {
        const hit = analyses[t.id]?.triggered;
        const open = openCards[t.id];
        const badgeStatus = loading ? 'scanning' : hit ? 'hit' : 'clear';
        return (
          <div key={t.id} style={{ background: hit ? 'rgba(122,31,31,0.1)' : SURFACE, border: `1px solid ${hit ? 'rgba(224,92,92,0.3)' : BORDER}`, borderRadius: 12, marginBottom: 8, overflow: 'hidden', transition: 'all 0.3s' }}>
            <div onClick={() => toggleCard(t.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', cursor: 'pointer', userSelect: 'none' as const }}>
              <div style={{ width: 38, height: 38, borderRadius: 9, background: hit ? RED_BG : SURFACE2, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                {t.id === 'earnings' ? '📉' : t.id === 'fed' ? '🏦' : '📊'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 3, color: '#fff' }}>{t.name}</div>
                <div style={{ fontSize: 12, color: MUTED, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as const }}>{t.desc}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                <Badge status={badgeStatus} />
                <span style={{ fontSize: 10, color: MUTED, display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
              </div>
            </div>
            {open && (
              <div style={{ margin: '0 18px', padding: '13px 0 17px', borderTop: `1px solid ${BORDER}`, fontSize: 13, color: '#b0b0b0', lineHeight: 1.7 }}>
                {analyses[t.id]?.summary || 'Run a scan to get the latest analysis.'}
              </div>
            )}
          </div>
        );
      })}

      {/* Email */}
      <Card style={{ marginTop: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Email Alerts</div>
        <div style={{ fontSize: 12, color: MUTED, marginBottom: 14, lineHeight: 1.5 }}>Get notified the moment a sell trigger is detected. Stored locally only.</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="your@email.com" style={{ flex: 1, background: '#1a1a1a', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '11px 13px', color: '#fff', fontSize: 14, outline: 'none' }} />
          <button onClick={() => setEmailSaved(true)} style={{ padding: '11px 16px', borderRadius: 8, border: `1px solid ${BORDER}`, background: emailSaved ? GREEN_BG : SURFACE2, color: emailSaved ? GREEN : '#b0b0b0', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' as const }}>
            {emailSaved ? '✓ Saved' : 'Save'}
          </button>
        </div>
      </Card>

      {/* Auto scan toggle */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>Auto-scan every 3 hours</div>
            <div style={{ fontSize: 12, color: MUTED }}>Page must remain open</div>
          </div>
          <div onClick={() => setAutoScan(!autoScan)} style={{ width: 48, height: 28, borderRadius: 14, background: autoScan ? GREEN_DIM : SURFACE2, border: `1px solid ${BORDER}`, cursor: 'pointer', position: 'relative' as const, transition: 'background 0.25s', flexShrink: 0 }}>
            <div style={{ position: 'absolute' as const, top: 4, left: autoScan ? 24 : 4, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.25s', boxShadow: '0 1px 4px rgba(0,0,0,0.4)' }} />
          </div>
        </div>
      </Card>
    </div>
  );

  // ── Dashboard panel ────────────────────────────────────────────
  const DashboardPanel = () => (
    <div>
      {/* Gauge */}
      <Card>
        <SectionLabel>Forward P/E — Median Reading</SectionLabel>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 48, fontWeight: 800, color: peColor(median), lineHeight: 1, letterSpacing: '-1px' }}>{median}x</div>
            <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>Current sector median</div>
          </div>
          <div style={{ textAlign: 'right' as const }}>
            <div style={{ fontSize: 11, color: MUTED, marginBottom: 3 }}>Sell consideration</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: RED }}>50 – 60x</div>
          </div>
        </div>
        <div style={{ height: 8, background: '#1a1a1a', borderRadius: 4, position: 'relative' as const, marginBottom: 8, overflow: 'hidden' }}>
          <div style={{ position: 'absolute' as const, top: 0, left: '41.67%', width: '8.33%', height: '100%', background: 'rgba(192,57,43,0.2)', borderLeft: '1px solid rgba(192,57,43,0.4)' }} />
          <div style={{ height: '100%', width: `${Math.min((median / 120) * 100, 100)}%`, background: peColor(median), borderRadius: 4, transition: 'width 0.6s' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: MUTED }}>
          <span>0x</span><span>30x</span><span>60x</span><span>90x</span><span>120x</span>
        </div>
      </Card>

      {/* PE bars */}
      <Card>
        <SectionLabel>Individual P/E Multiples</SectionLabel>
        {WATCHLIST.map((s) => (
          <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 13 }}>
            <span style={{ fontSize: 13, color: '#b0b0b0', width: 110, flexShrink: 0 }}>{s.name}</span>
            <div style={{ flex: 1, height: 6, background: '#1a1a1a', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${Math.min((s.pe / 120) * 100, 100)}%`, background: peColor(s.pe), borderRadius: 3 }} />
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', width: 38, textAlign: 'right' as const, color: peColor(s.pe) }}>{s.pe}x</span>
          </div>
        ))}
      </Card>

      {/* Macro */}
      <Card>
        <SectionLabel>Macro Indicators</SectionLabel>
        {MACRO.map((m, i) => {
          const scanned = m.scanKey ? analyses[m.scanKey] : undefined;
          const displayWarn = scanned ? scanned.triggered : (m.warn ?? false);
          const displayValue = scanned ? scanned.value : (m.value !== null ? `${m.value}${m.unit}` : '—');
          const warnColor = displayWarn ? RED : GREEN;
          const statusLabel = (!scanned && m.warn === null) ? '—' : displayWarn ? 'WATCH' : 'OK';
          return (
            <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0', borderBottom: i < MACRO.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{m.label}</div>
                <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{m.threshold !== null ? `${m.dir === 'above' ? '>' : '<'} ${m.threshold}${m.unit}` : 'via AI scan'}</div>
              </div>
              <div style={{ textAlign: 'right' as const }}>
                <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'monospace', color: warnColor }}>{displayValue}</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: warnColor, letterSpacing: '0.06em' }}>{statusLabel}</div>
              </div>
            </div>
          );
        })}
      </Card>

      {/* Buy conditions */}
      <Card>
        <SectionLabel>Buy Conditions — All 5 Required</SectionLabel>
        {BUY.map((b, i) => (
          <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < BUY.length - 1 ? `1px solid ${BORDER}` : 'none', fontSize: 14, color: b.met ? '#fff' : MUTED }}>
            <div style={{ width: 20, height: 20, borderRadius: 5, border: `1.5px solid ${b.met ? GREEN_DIM : MUTED}`, background: b.met ? GREEN_BG : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 11, color: GREEN }}>
              {b.met ? '✓' : ''}
            </div>
            {b.label}
          </div>
        ))}
        <div style={{ textAlign: 'center' as const, fontSize: 12, color: MUTED, marginTop: 14, padding: '10px 14px', background: '#1a1a1a', borderRadius: 8 }}>
          {metCount}/5 conditions met — hold current positions
        </div>
      </Card>
    </div>
  );

  // ── Root layout ────────────────────────────────────────────────
  return (
    <div style={{ background: '#1a1a1a', minHeight: '100vh', color: '#fff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', WebkitFontSmoothing: 'antialiased' }}>

      {/* Top bar */}
      <div style={{ borderBottom: `1px solid ${BORDER}`, padding: '0 32px', background: '#1e1e1e', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, position: 'sticky' as const, top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div>
            <div style={{ fontSize: 9, letterSpacing: '0.18em', textTransform: 'uppercase' as const, color: MUTED }}>Market Intelligence</div>
            <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.2px' }}>Simple Scope</div>
          </div>
          <div style={{ width: 1, height: 28, background: BORDER }} />
          {['triggers', 'dashboard'].map((s) => (
            <button key={s} onClick={() => setScreen(s)} style={{ padding: '6px 14px', background: screen === s ? SURFACE2 : 'transparent', border: `1px solid ${screen === s ? BORDER : 'transparent'}`, borderRadius: 7, color: screen === s ? '#fff' : MUTED, cursor: 'pointer', fontSize: 12, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'capitalize' as const, transition: 'all 0.2s' }}>
              {s === 'triggers' ? '🛡️ Triggers' : '📊 Dashboard'}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {lastScan && (
            <span style={{ fontSize: 11, color: MUTED }}>
              Updated {lastScan.toLocaleTimeString()}
              {scanCached && <span style={{ marginLeft: 6, fontSize: 10, color: AMBER, letterSpacing: '0.06em' }}>· cached</span>}
            </span>
          )}
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', padding: '5px 14px', borderRadius: 6, background: loading ? 'rgba(122,92,26,0.2)' : anyHit ? RED_BG : GREEN_BG, color: loading ? AMBER : anyHit ? RED : GREEN, border: `1px solid ${loading ? 'rgba(201,150,42,0.2)' : anyHit ? 'rgba(224,92,92,0.2)' : 'rgba(93,184,122,0.2)'}` }}>
            {loading ? 'SCANNING' : anyHit ? 'TRIGGERED' : 'ALL CLEAR'}
          </div>
        </div>
      </div>

      {/* Main content — desktop 2-col or single col */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 32px 60px' }}>
        {screen === 'triggers' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
            {/* Left — status + scan */}
            <div>
              {/* Status */}
              <Card style={{ border: `1px solid ${anyHit ? 'rgba(224,92,92,0.35)' : BORDER}`, background: anyHit ? 'rgba(122,31,31,0.08)' : SURFACE, marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase' as const, color: MUTED, marginBottom: 6 }}>Portfolio Status</div>
                    <div style={{ fontSize: 36, fontWeight: 800, color: loading ? AMBER : anyHit ? RED : GREEN, marginBottom: 6, letterSpacing: '-0.5px' }}>
                      {loading ? 'Scanning...' : anyHit ? 'Action Required' : 'No Alerts'}
                    </div>
                    <div style={{ fontSize: 12, color: MUTED }}>
                      {scanError ? (
                        <span style={{ color: RED }}>{scanError}</span>
                      ) : lastScan ? (
                        <span>
                          Last scanned: {lastScan.toLocaleTimeString()}
                          {scanCached && <span style={{ marginLeft: 6, fontSize: 11, color: AMBER }}>· cached result</span>}
                        </span>
                      ) : 'Click scan to check latest news'}
                    </div>
                  </div>
                  <div style={{ width: 64, height: 64, borderRadius: 16, background: anyHit ? RED_BG : GREEN_BG, border: `1px solid ${anyHit ? 'rgba(224,92,92,0.2)' : 'rgba(93,184,122,0.15)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0 }}>
                    {loading ? '🔍' : anyHit ? '⚠️' : '🛡️'}
                  </div>
                </div>
              </Card>

              <button onClick={runScan} disabled={loading} style={{ width: '100%', padding: 15, borderRadius: 10, border: 'none', background: loading ? '#7a5c1a' : GREEN_DIM, color: '#fff', fontSize: 15, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer', marginBottom: 20, transition: 'background 0.2s' }}>
                {loading ? '⟳  Scanning latest news...' : '⚡  Scan Latest News'}
              </button>

              {/* Email + auto scan */}
              <Card>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Email Alerts</div>
                <div style={{ fontSize: 12, color: MUTED, marginBottom: 14, lineHeight: 1.5 }}>Get notified the moment a sell trigger is detected.</div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 0 }}>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="your@email.com" style={{ flex: 1, background: '#1a1a1a', border: `1px solid ${BORDER}`, borderRadius: 8, padding: '11px 13px', color: '#fff', fontSize: 14, outline: 'none' }} />
                  <button onClick={() => setEmailSaved(true)} style={{ padding: '11px 16px', borderRadius: 8, border: `1px solid ${BORDER}`, background: emailSaved ? GREEN_BG : SURFACE2, color: emailSaved ? GREEN : '#b0b0b0', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' as const }}>
                    {emailSaved ? '✓ Saved' : 'Save'}
                  </button>
                </div>
              </Card>

              <Card>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 3 }}>Auto-scan every 3 hours</div>
                    <div style={{ fontSize: 12, color: MUTED }}>Page must remain open</div>
                  </div>
                  <div onClick={() => setAutoScan(!autoScan)} style={{ width: 48, height: 28, borderRadius: 14, background: autoScan ? GREEN_DIM : SURFACE2, border: `1px solid ${BORDER}`, cursor: 'pointer', position: 'relative' as const, transition: 'background 0.25s', flexShrink: 0 }}>
                    <div style={{ position: 'absolute' as const, top: 4, left: autoScan ? 24 : 4, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.25s', boxShadow: '0 1px 4px rgba(0,0,0,0.4)' }} />
                  </div>
                </div>
              </Card>
            </div>

            {/* Right — trigger cards */}
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase' as const, color: MUTED, marginBottom: 12 }}>Sell Triggers</div>
              {TRIGGERS.map((t) => {
                const hit = analyses[t.id]?.triggered;
                const open = openCards[t.id];
                const badgeStatus: 'clear' | 'hit' | 'scanning' = loading ? 'scanning' : hit ? 'hit' : 'clear';
                return (
                  <div key={t.id} style={{ background: hit ? 'rgba(122,31,31,0.1)' : SURFACE, border: `1px solid ${hit ? 'rgba(224,92,92,0.3)' : BORDER}`, borderRadius: 12, marginBottom: 10, overflow: 'hidden', transition: 'all 0.3s' }}>
                    <div onClick={() => toggleCard(t.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 20px', cursor: 'pointer', userSelect: 'none' as const }}>
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: hit ? RED_BG : SURFACE2, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                        {t.id === 'earnings' ? '📉' : t.id === 'fed' ? '🏦' : '📊'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 3 }}>{t.name}</div>
                        <div style={{ fontSize: 12, color: MUTED }}>{t.desc}</div>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column' as const, alignItems: 'flex-end', gap: 6 }}>
                        <Badge status={badgeStatus} />
                        <span style={{ fontSize: 10, color: MUTED, display: 'inline-block', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
                      </div>
                    </div>
                    {open && (
                      <div style={{ margin: '0 20px', padding: '13px 0 17px', borderTop: `1px solid ${BORDER}`, fontSize: 13, color: '#b0b0b0', lineHeight: 1.7 }}>
                        {analyses[t.id]?.summary || 'Run a scan to get the latest analysis.'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Dashboard — 2 col grid */
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
            {/* Left col */}
            <div>
              {/* Gauge */}
              <Card>
                <SectionLabel>Forward P/E — Median</SectionLabel>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 52, fontWeight: 800, color: peColor(median), lineHeight: 1, letterSpacing: '-1px' }}>{median}x</div>
                    <div style={{ fontSize: 12, color: MUTED, marginTop: 4 }}>Current sector median</div>
                  </div>
                  <div style={{ textAlign: 'right' as const }}>
                    <div style={{ fontSize: 11, color: MUTED, marginBottom: 3 }}>Sell consideration</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: RED }}>50 – 60x</div>
                  </div>
                </div>
                <div style={{ height: 8, background: '#1a1a1a', borderRadius: 4, position: 'relative' as const, marginBottom: 8, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute' as const, top: 0, left: '41.67%', width: '8.33%', height: '100%', background: 'rgba(192,57,43,0.2)', borderLeft: '1px solid rgba(192,57,43,0.4)' }} />
                  <div style={{ height: '100%', width: `${Math.min((median / 120) * 100, 100)}%`, background: peColor(median), borderRadius: 4 }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: MUTED }}>
                  <span>0x</span><span>30x</span><span>60x</span><span>90x</span><span>120x</span>
                </div>
              </Card>

              {/* Macro */}
              <Card>
                <SectionLabel>Macro Indicators</SectionLabel>
                {MACRO.map((m, i) => {
                  const scanned = m.scanKey ? analyses[m.scanKey] : undefined;
                  const displayWarn = scanned ? scanned.triggered : (m.warn ?? false);
                  const displayValue = scanned ? scanned.value : (m.value !== null ? `${m.value}${m.unit}` : '—');
                  const warnColor = displayWarn ? RED : GREEN;
                  const statusLabel = (!scanned && m.warn === null) ? '—' : displayWarn ? 'WATCH' : 'OK';
                  return (
                    <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0', borderBottom: i < MACRO.length - 1 ? `1px solid ${BORDER}` : 'none' }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500 }}>{m.label}</div>
                        <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{m.threshold !== null ? `${m.dir === 'above' ? '>' : '<'} ${m.threshold}${m.unit}` : 'via AI scan'}</div>
                      </div>
                      <div style={{ textAlign: 'right' as const }}>
                        <div style={{ fontSize: 22, fontWeight: 700, fontFamily: 'monospace', color: warnColor }}>{displayValue}</div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: warnColor, letterSpacing: '0.06em' }}>{statusLabel}</div>
                      </div>
                    </div>
                  );
                })}
              </Card>
            </div>

            {/* Right col */}
            <div>
              {/* PE bars */}
              <Card>
                <SectionLabel>Individual P/E Multiples</SectionLabel>
                {WATCHLIST.map((s) => (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                    <span style={{ fontSize: 13, color: '#b0b0b0', width: 110, flexShrink: 0 }}>{s.name}</span>
                    <div style={{ flex: 1, height: 6, background: '#1a1a1a', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.min((s.pe / 120) * 100, 100)}%`, background: peColor(s.pe), borderRadius: 3 }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', width: 38, textAlign: 'right' as const, color: peColor(s.pe) }}>{s.pe}x</span>
                  </div>
                ))}
              </Card>

              {/* Buy conditions */}
              <Card>
                <SectionLabel>Buy Conditions — All 5 Required</SectionLabel>
                {BUY.map((b, i) => {
                  const isMet = analyses[b.scanKey]?.met ?? b.met;
                  return (
                    <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i < BUY.length - 1 ? `1px solid ${BORDER}` : 'none', fontSize: 14, color: isMet ? '#fff' : MUTED }}>
                      <div style={{ width: 20, height: 20, borderRadius: 5, border: `1.5px solid ${isMet ? GREEN_DIM : MUTED}`, background: isMet ? GREEN_BG : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 11, color: GREEN }}>
                        {isMet ? '✓' : ''}
                      </div>
                      {b.label}
                    </div>
                  );
                })}
                <div style={{ textAlign: 'center' as const, fontSize: 12, color: MUTED, marginTop: 14, padding: '10px 14px', background: '#1a1a1a', borderRadius: 8 }}>
                  {metCount}/5 conditions met — hold current positions
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
