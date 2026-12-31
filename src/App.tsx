import { useEffect, useMemo, useState } from 'react'
import { ArrowDownToLine, ArrowRight, BadgeCheck, Building2, Check, CheckCircle2, ChevronDown, CircleAlert, Clipboard, FileCheck2, FileSpreadsheet, HelpCircle, Landmark, ListChecks, LockKeyhole, RotateCcw, ShieldCheck, Sparkles, X, Zap } from 'lucide-react'
import { getBatchInputError, MAX_BATCH_CHARACTERS, processIdentifiers, SAMPLE_INPUT, type CheckResult } from './utils/decoder'
import { serializeCsv } from './utils/csv'

function downloadCSV(rows: CheckResult[]) {
  const headers = ['Input', 'Normalized', 'Entity type', 'Format status', 'Listing status', 'State', 'Incorporation year', 'Company type', 'Industry code', 'Registration number', 'Errors', 'Notes']
  const values = rows.map(r => [r.input, r.normalized, r.kind, r.status === 'valid' ? 'Valid format' : 'Invalid', r.listingStatus ?? 'Not encoded / unavailable', r.state ?? 'Not encoded / unavailable', r.year ?? 'Not encoded / unavailable', r.companyType ?? 'Not encoded / unavailable', r.industryCode ?? '', r.registrationNumber ?? '', r.errors.join('; '), [r.note, ...r.warnings].join(' ')])
  const csv = serializeCsv(headers, values)
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'filesure-cin-check-results.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function StatusPill({ valid }: { valid: boolean }) {
  return <span className={`status-pill ${valid ? 'is-valid' : 'is-invalid'}`}><span className="status-dot" />{valid ? 'Valid format' : 'Invalid'}</span>
}

function ResultCard({ item, index }: { item: CheckResult; index: number }) {
  const [expanded, setExpanded] = useState(index === 0)
  return <article className={`result-card ${item.status === 'invalid' ? 'result-error' : ''}`}>
    <button className="result-head" onClick={() => setExpanded(v => !v)} aria-expanded={expanded}>
      <div className="result-index">{String(index + 1).padStart(2, '0')}</div>
      <div className="result-main">
        <div className="result-id">{item.input}</div>
        <div className="result-sub"><span>{item.kind === 'Unknown' ? 'Unknown identifier' : item.kind}</span><span className="sub-separator">·</span><span>{item.status === 'valid' ? 'Structure recognised' : `${item.errors.length} issue${item.errors.length === 1 ? '' : 's'} found`}</span></div>
      </div>
      <StatusPill valid={item.status === 'valid'} />
      <ChevronDown className={`chevron ${expanded ? 'rotated' : ''}`} size={18} />
    </button>
    {expanded && <div className="result-content">
      {item.kind === 'Company' && <div className="detail-grid">
        <div className="detail-cell"><span>Listing status</span><strong>{item.listingStatus ?? '—'}</strong></div>
        <div className="detail-cell"><span>State / jurisdiction</span><strong>{item.state ?? '—'}</strong></div>
        <div className="detail-cell"><span>Incorporation year</span><strong>{item.year ?? '—'}</strong></div>
        <div className="detail-cell"><span>Company type</span><strong>{item.companyType ?? '—'}</strong></div>
        <div className="detail-cell"><span>Industry code</span><strong>{item.industryCode ?? '—'}</strong></div>
        <div className="detail-cell"><span>ROC registration no.</span><strong>{item.registrationNumber ?? '—'}</strong></div>
      </div>}
      {item.kind === 'LLP' && item.status === 'valid' && <div className="detail-grid">
        <div className="detail-cell"><span>Entity type</span><strong>Limited Liability Partnership</strong></div>
        <div className="detail-cell"><span>Listing status</span><strong>Not applicable / not encoded</strong></div>
        <div className="detail-cell"><span>State</span><strong>Not encoded in LLPIN</strong></div>
        <div className="detail-cell"><span>Incorporation year</span><strong>Not encoded in LLPIN</strong></div>
      </div>}
      {item.errors.length > 0 && <div className="message-box error-box"><div className="message-title"><CircleAlert size={16}/> What needs attention</div>{item.errors.map((error, i) => <div className="message-line" key={i}>{error}</div>)}</div>}
      {item.warnings.map((warning, i) => <div className="message-box warning-box" key={i}><div className="message-title"><HelpCircle size={16}/> Important note</div><div className="message-line">{warning}</div></div>)}
      <p className="result-note">{item.note}</p>
    </div>}
  </article>
}

export default function App() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<CheckResult[]>([])
  const [hasChecked, setHasChecked] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  // Bring the help panel into view after React renders it.
  useEffect(() => {
    if (showGuide) {
      document.getElementById('help-guide')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [showGuide])
  const count = useMemo(() => input.split(/\r?\n/).filter(line => line.trim()).length, [input])
  const inputTooLarge = input.length > MAX_BATCH_CHARACTERS
  const validCount = results.filter(r => r.status === 'valid').length
  const invalidCount = results.length - validCount

  function runCheck() {
    if (!input.trim()) { setError('Add at least one CIN or LLPIN to get started.'); setResults([]); setHasChecked(false); return }
    const lines = input.split(/\r?\n/).filter(line => line.trim())
    const batchError = getBatchInputError(input, lines.length)
    if (batchError) { setError(batchError); setResults([]); setHasChecked(false); return }
    setError('')
    setResults(processIdentifiers(input))
    setHasChecked(true)
  }
  function loadSample() { setInput(SAMPLE_INPUT); setResults([]); setHasChecked(false); setError('') }
  function clearAll() { setInput(''); setResults([]); setHasChecked(false); setError('') }
  async function copyResults() {
    const text = results.map(r => `${r.input}: ${r.status === 'valid' ? 'Valid format' : 'Invalid'}${r.errors.length ? ` — ${r.errors.join('; ')}` : ''}`).join('\n')
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { setError('Clipboard access is unavailable in this browser. You can export the CSV instead.') }
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="FileSure home"><span className="brand-mark"><ShieldCheck size={22}/></span><span>filesure<span className="brand-dot">.</span></span></a>
      <nav className="top-nav"><a href="#checker">CIN checker</a><a href="#how-it-works">How it works</a><button type="button" className="nav-help" aria-expanded={showGuide} aria-controls="help-guide" onClick={() => setShowGuide(v => !v)}><HelpCircle size={16}/>{showGuide ? 'Close help' : 'Help'}</button></nav>
      <div className="top-trust"><span className="live-dot"/> Free validation tool</div>
    </header>

    <main id="top">
      <section className="hero">
        <div className="hero-inner">
          <div className="eyebrow"><span className="eyebrow-icon"><Sparkles size={13}/></span> COMPANY & LLP IDENTIFIER TOOL</div>
          <h1>Know what’s behind<br/><em>every company number.</em></h1>
          <p className="hero-copy">Validate and decode Indian CINs and LLPINs in one place. Get clear results, field-by-field breakdowns and actionable error messages.</p>
          <div className="hero-points"><span><Check size={15}/> Batch checking</span><span><Check size={15}/> Instant format analysis</span><span><Check size={15}/> No sign-up required</span></div>
        </div>
        <div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/>
      </section>

      <section className="workspace" id="checker">
        <div className="section-heading"><div><div className="section-kicker">THE VALIDATOR</div><h2>Check your identifiers</h2><p>Paste one or more numbers below, with each identifier on a new line.</p></div><div className="privacy-note"><LockKeyhole size={15}/> Processed in your browser</div></div>
        <div className="checker-panel">
          <div className="panel-top"><div className="input-label"><span className="label-icon"><ListChecks size={17}/></span><div><strong>Enter CINs or LLPINs</strong><small>Up to 500 identifiers per batch</small></div></div><div className="input-actions"><button className="text-action" onClick={loadSample}><Sparkles size={14}/> Try sample</button><button className="text-action muted-action" onClick={clearAll}><RotateCcw size={14}/> Clear</button></div></div>
          <label className="sr-only" htmlFor="identifier-input">Enter CINs or LLPINs, one per line</label>
          <textarea id="identifier-input" value={input} onChange={e => { setInput(e.target.value); setError(e.target.value.length > MAX_BATCH_CHARACTERS ? `Your input is over ${MAX_BATCH_CHARACTERS.toLocaleString()} characters. Please split it into smaller batches.` : '') }} placeholder={'Paste identifiers here…\n\nExample:\nL17110MH1973PLC019786\nAAA-1234'} spellCheck={false}/>
          <div className="input-footer"><span>{count} {count === 1 ? 'identifier' : 'identifiers'} detected · {input.length.toLocaleString()} / {MAX_BATCH_CHARACTERS.toLocaleString()} characters</span><span>Separate each number with a new line</span></div>
          {error && <div className="inline-error"><CircleAlert size={16}/>{error}</div>}
          <div className="panel-bottom"><div className="format-hint"><span className="hint-dot"/> CIN: 21 characters <span className="hint-divider">·</span> LLPIN: 3 letters + 4 digits <span className="hint-divider">·</span> 100 characters per line</div><button className="primary-button" onClick={runCheck} disabled={inputTooLarge}>Check numbers <ArrowRight size={17}/></button></div>
        </div>

        {hasChecked && <section className="results-section" aria-live="polite">
          <div className="results-heading"><div><div className="section-kicker">YOUR REPORT</div><h2>Validation results</h2><p>Review each identifier and expand a row for its full breakdown.</p></div><div className="result-tools"><button className="secondary-button" onClick={copyResults}><Clipboard size={15}/>{copied ? 'Copied' : 'Copy summary'}</button><button className="secondary-button export-button" onClick={() => downloadCSV(results)}><ArrowDownToLine size={15}/> Export CSV</button></div></div>
          <div className="summary-grid"><div className="summary-card"><span className="summary-icon"><FileSpreadsheet size={18}/></span><div><strong>{results.length}</strong><span>Total checked</span></div></div><div className="summary-card"><span className="summary-icon green-icon"><CheckCircle2 size={18}/></span><div><strong>{validCount}</strong><span>Valid format</span></div></div><div className="summary-card"><span className="summary-icon red-icon"><CircleAlert size={18}/></span><div><strong>{invalidCount}</strong><span>Needs attention</span></div></div></div>
          <div className="result-list">{results.map((item, index) => <ResultCard key={`${item.input}-${index}`} item={item} index={index}/>)}</div>
          <div className="disclaimer"><ShieldCheck size={17}/><p><strong>Verification note:</strong> “Valid format” means the identifier follows the checks implemented here. It does not confirm that the entity exists, is active, or that its current master-data details match. Confirm records through the Ministry of Corporate Affairs (MCA).</p></div>
        </section>}

        {showGuide && <section className="guide-panel" id="help-guide" aria-label="CIN and LLPIN help"><div className="guide-title"><div><div className="section-kicker">QUICK REFERENCE</div><h3>What can we decode?</h3></div><button type="button" className="icon-button" onClick={() => setShowGuide(false)} aria-label="Close help"><X size={18}/></button></div><div className="guide-columns"><div><h4><Building2 size={16}/> CIN — 21 characters</h4><p><b>1</b> Listing indicator · <b>2–6</b> Industry code · <b>7–8</b> State code · <b>9–12</b> Year · <b>13–15</b> Company type · <b>16–21</b> ROC number.</p></div><div><h4><Landmark size={16}/> LLPIN</h4><p>LLPIN uses a different identifier structure. State, listing status and incorporation year are not encoded in the LLPIN itself.</p></div></div></section>}
      </section>

      <section className="how-section" id="how-it-works"><div className="how-inner"><div className="section-kicker">SIMPLE BY DESIGN</div><h2>Clarity in three steps.</h2><p className="how-intro">A quick way to understand the structure of a company or LLP identifier.</p><div className="steps-grid"><div className="step-card"><span className="step-number">01</span><span className="step-icon"><FileCheck2 size={21}/></span><h3>Paste your list</h3><p>Add one or hundreds of CINs and LLPINs. Each line is checked independently.</p></div><div className="step-card"><span className="step-number">02</span><span className="step-icon"><Zap size={21}/></span><h3>Run the checks</h3><p>We inspect the identifier structure and decode the fields available in a CIN.</p></div><div className="step-card"><span className="step-number">03</span><span className="step-icon"><BadgeCheck size={21}/></span><h3>Review & export</h3><p>See valid formats, specific errors and export your results as a CSV file.</p></div></div></div></section>
    </main>

    <footer className="footer"><div className="footer-main"><a className="brand footer-brand" href="#top"><span className="brand-mark"><ShieldCheck size={20}/></span><span>filesure<span className="brand-dot">.</span></span></a><span>Tools that make business information clearer.</span></div><div className="footer-bottom"><span>© {new Date().getFullYear()} FileSure · CIN & LLPIN Checker</span><span><a href="https://www.mca.gov.in/" target="_blank" rel="noreferrer">Ministry of Corporate Affairs <ArrowDownToLine size={12}/></a><span className="footer-sep">·</span><a href="https://www.mcacdm.nic.in/company-master-details.php" target="_blank" rel="noreferrer">MCA Master Data <ArrowDownToLine size={12}/></a></span></div></footer>
  </div>
}
