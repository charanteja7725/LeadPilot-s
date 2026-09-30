import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { z } from 'zod';
import { ArrowUpRight, Check, CircleHelp, Copy, Download, FileText, History, Layers3, LoaderCircle, Plus, Radio, Sparkles, Target, Trash2, X } from 'lucide-react';
import { leadSchema, resultSchema } from '../shared/schema.js';
import { examples } from '../shared/examples.js';

type Lead = z.infer<typeof leadSchema>;
type Result = z.infer<typeof resultSchema>;
const recordSchema = z.object({ id: z.string(), createdAt: z.string().datetime(), source: z.enum(['ai', 'example']), input: leadSchema, result: resultSchema, model: z.string().optional(), durationMs: z.number().optional() });
type Saved = z.infer<typeof recordSchema>;
const STORAGE = 'leadpilot.history.v1';
const empty: Lead = { businessName: '', offering: '', company: '', contactName: '', role: '', industry: '', context: '', tone: 'Professional', goal: 'Book a discovery call' };

function loadHistory(): Saved[] {
  try { return z.array(recordSchema).max(30).parse(JSON.parse(localStorage.getItem(STORAGE) || '[]')); } catch { return []; }
}

function asText(item: Saved) {
  return `LeadPilot — ${item.input.company}\n${item.source === 'ai' ? 'AI-generated draft — review before use' : 'ILLUSTRATIVE EXAMPLE — no AI call made'}\n${new Date(item.createdAt).toLocaleString()}\n\nFit estimate: ${item.result.score}/100 (not a conversion prediction)\n${item.result.summary}\n\nWhy it may fit\n${item.result.reasons.map(s => '- ' + s).join('\n')}\n\nMissing information\n${item.result.missingInformation.map(s => '- ' + s).join('\n')}\n\n${[item.result.email, ...item.result.followUps].map((draft, i) => `${i === 0 ? 'Initial email' : 'Follow-up ' + i}\nSubject: ${draft.subject}\n\n${draft.body}`).join('\n\n---\n\n')}`;
}

export default function App() {
  const [page, setPage] = useState<'studio' | 'history' | 'help'>('studio');
  const [input, setInput] = useState<Lead>(empty);
  const [record, setRecord] = useState<Saved | null>(null);
  const [history, setHistory] = useState<Saved[]>(loadHistory);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<'checking' | 'ready' | 'unconfigured' | 'offline'>('checking');
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState(0);
  const [remember, setRemember] = useState(false);
  const request = useRef<AbortController | null>(null);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    fetch('/api/health', { signal: controller.signal }).then(async r => {
      const value = await r.json();
      setStatus(r.ok ? (value.aiConfigured ? 'ready' : 'unconfigured') : 'offline');
    }).catch(() => { if (!controller.signal.aborted) setStatus('offline'); else setStatus('offline'); }).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, []);
  useEffect(() => { if (toast) { const id = setTimeout(() => setToast(''), 3500); return () => clearTimeout(id); } }, [toast]);
  useEffect(() => () => { request.current?.abort(); }, []);

  function persist(next: Saved[]) {
    try { localStorage.setItem(STORAGE, JSON.stringify(next)); setHistory(next); return true; }
    catch { setToast('Browser storage is unavailable. Download your result to keep a copy.'); return false; }
  }
  function save(item: Saved) { return persist([item, ...history.filter(x => x.id !== item.id)].slice(0, 30)); }
  function change<K extends keyof Lead>(key: K, value: Lead[K]) { setInput(prev => ({ ...prev, [key]: value })); setFields(prev => ({ ...prev, [key]: undefined })); }
  function newDraft() { request.current?.abort(); setBusy(false); setInput(empty); setRecord(null); setError(''); setFields({}); setPage('studio'); setTab(0); }
  function loadSample(index: number) { setInput(examples[index].input as Lead); setRecord(null); setError(''); setFields({}); }
  function showExample() {
    loadSample(0);
    setRecord({ id: crypto.randomUUID(), createdAt: new Date().toISOString(), source: 'example', input: examples[0].input as Lead, result: examples[0].result! });
    setTab(0);
  }
  async function generate(event: FormEvent) {
    event.preventDefault(); setError(''); setFields({});
    const checked = leadSchema.safeParse(input);
    if (!checked.success) { setFields(checked.error.flatten().fieldErrors); setError('Please check the highlighted fields.'); return; }
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    const timer = setTimeout(() => controller.abort('timeout'), 65000);
    setBusy(true);
    try {
      const response = await fetch('/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(checked.data), signal: controller.signal });
      const data = await response.json();
      if (!response.ok) { if (data.fields) setFields(data.fields); throw new Error(data.message || 'Generation failed. Please try again.'); }
      const generated = recordSchema.parse({ ...data, input: checked.data });
      if (generated.source !== 'ai') throw new Error('The server did not return a verified AI response.');
      if (request.current !== controller) return;
      setRecord(generated); setTab(0); setStatus('ready');
      if (remember) save(generated);
      setToast('Your outreach is ready to review.');
      requestAnimationFrame(() => resultsRef.current?.focus());
    } catch (err) {
      if (request.current !== controller) return;
      if (controller.signal.aborted) setError(controller.signal.reason === 'timeout' ? 'The request timed out. The backend may be waking up; try again in a minute.' : 'Generation cancelled.');
      else setError(err instanceof z.ZodError ? 'The server returned an invalid response. Please try again.' : err instanceof Error ? err.message : 'Generation failed.');
    } finally { clearTimeout(timer); if (request.current === controller) { setBusy(false); request.current = null; } }
  }
  function editDraft(key: 'subject' | 'body', value: string) {
    if (!record) return;
    const result = structuredClone(record.result);
    const draft = tab === 0 ? result.email : result.followUps[tab - 1]; draft[key] = value;
    setRecord({ ...record, result });
  }
  async function copyDraft() {
    if (!record) return;
    const draft = tab === 0 ? record.result.email : record.result.followUps[tab - 1];
    try { await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`); setToast('Draft copied.'); }
    catch { setToast('Clipboard access was blocked. Select the draft text to copy it.'); }
  }
  function download(format: 'txt' | 'json') {
    if (!record) return;
    const blob = new Blob([format === 'txt' ? asText(record) : JSON.stringify(record, null, 2)], { type: format === 'txt' ? 'text/plain;charset=utf-8' : 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url;
    anchor.download = `leadpilot-${record.input.company.replace(/[^a-z0-9]/gi, '-').slice(0, 60)}.${format}`;
    anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const draft = record ? (tab === 0 ? record.result.email : record.result.followUps[tab - 1]) : null;
  const editedInput = record && JSON.stringify(input) !== JSON.stringify(record.input);
  const isSaved = record && history.some(r => r.id === record.id);
  const currentSaved = record && history.find(r => r.id === record.id);
  const unsavedEdits = currentSaved && JSON.stringify(currentSaved.result) !== JSON.stringify(record?.result);

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="LeadPilot home"><span className="brand-mark"><Layers3 size={23}/></span>LeadPilot<span className="brand-period">.</span></a>
      <p className="workspace-label">YOUR WORKSPACE</p>
      <nav aria-label="Main navigation">
        <button className={page === 'studio' ? 'nav active' : 'nav'} onClick={() => setPage('studio')}><Sparkles size={19}/>Outreach studio</button>
        <button className={page === 'history' ? 'nav active' : 'nav'} onClick={() => setPage('history')}><History size={19}/>Saved drafts <span className="count">{history.length}</span></button>
        <button className={page === 'help' ? 'nav active' : 'nav'} onClick={() => setPage('help')}><CircleHelp size={19}/>How it works</button>
      </nav>
      <div className="sidebar-note"><div className="small-orbit"><Target size={22}/></div><h3>Better context.<br/>Better conversations.</h3><p>Start with what you know. Let AI help with the first draft.</p></div>
      <div className="sidebar-bottom"><span className="avatar">LP</span><div><strong>Personal workspace</strong><span>Draft. Review. Connect.</span></div></div>
    </aside>
    <main>
      <header className="topbar"><div>Workspace <span>/</span> <strong>{page === 'studio' ? 'Outreach studio' : page === 'history' ? 'Saved drafts' : 'How it works'}</strong></div><span className={`connection ${status}`}><Radio size={15}/>{status === 'ready' ? 'AI configured' : status === 'checking' ? 'Checking connection' : status === 'unconfigured' ? 'AI setup needed' : 'Backend unavailable'}</span></header>
      <div className="content">
        {page === 'studio' && <>
          <div className="page-heading"><div><div className="eyebrow">FROM FIRST IMPRESSION TO FIRST CONVERSATION</div><h1>Make your outreach count.</h1><p>Turn lead context into a thoughtful, personalised email sequence.</p></div><button className="button secondary" onClick={newDraft} disabled={busy}><Plus size={17}/>New outreach</button></div>
          <div className="workflow"><span className="current"><b>1</b>Add your context</span><i/><span className={record ? 'current' : ''}><b>2</b>Review the fit</span><i/><span className={record ? 'current' : ''}><b>3</b>Make it yours</span></div>
          <div className="studio-grid">
            <section className="card input-card" aria-labelledby="context-heading">
              <div className="card-heading"><div><h2 id="context-heading">Build your brief</h2><p>A few good details go a long way.</p></div><span className="step-label">01</span></div>
              <div className="examples"><span>Try a fictional lead</span><div>{examples.map((example, i) => <button key={example.label} disabled={busy} onClick={() => loadSample(i)}>{example.label}</button>)}</div></div>
              <form onSubmit={generate} noValidate>
                <fieldset disabled={busy}><legend><span className="section-dot">A</span>Your business</legend>
                  <Field label="Business name" field="businessName" value={input.businessName} onChange={v => change('businessName', v)} placeholder="e.g. Relay AI" max={100} error={fields.businessName} required/>
                  <Field label="What do you offer?" field="offering" value={input.offering} onChange={v => change('offering', v)} placeholder="Who do you help, what do you offer, and how does it work?" max={2000} error={fields.offering} required multiline/>
                </fieldset>
                <fieldset disabled={busy}><legend><span className="section-dot">B</span>Your prospect</legend>
                  <Field label="Company name" field="company" value={input.company} onChange={v => change('company', v)} placeholder="e.g. Northstar Goods" max={100} error={fields.company} required/>
                  <div className="form-row"><Field label="Contact name" field="contactName" value={input.contactName} onChange={v => change('contactName', v)} placeholder="Optional" max={100} error={fields.contactName}/><Field label="Role" field="role" value={input.role} onChange={v => change('role', v)} placeholder="e.g. Head of CX" max={100} error={fields.role}/></div>
                  <Field label="Industry" field="industry" value={input.industry} onChange={v => change('industry', v)} placeholder="e.g. E-commerce" max={100} error={fields.industry}/>
                  <Field label="What do you know about this lead?" field="context" value={input.context} onChange={v => change('context', v)} placeholder="Known needs, team size, current process, or problems. Include only facts you have." max={3000} error={fields.context} required multiline/>
                </fieldset>
                <fieldset disabled={busy}><legend><span className="section-dot">C</span>Your approach</legend>
                  <div className="form-row"><label className="field">Tone<select value={input.tone} onChange={e => change('tone', e.target.value as Lead['tone'])}><option>Professional</option><option>Friendly</option><option>Direct</option></select></label><label className="field">Goal<select value={input.goal} onChange={e => change('goal', e.target.value as Lead['goal'])}><option>Book a discovery call</option><option>Offer a product demo</option><option>Start a conversation</option></select></label></div>
                </fieldset>
                <label className="remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/>Save generated results in this browser</label>
                <p className="privacy">Your brief is sent to Google Gemini when you generate. Avoid confidential or sensitive information.</p>
                {error && <div className="error" role="alert">{error}</div>}
                <button type="submit" className="button primary generate" disabled={busy}>{busy ? <LoaderCircle className="spin" size={19}/> : <Sparkles size={19}/>} {busy ? 'Writing your outreach…' : 'Generate outreach'}</button>
                {busy && <button type="button" className="text-button cancel" onClick={() => request.current?.abort()}>Cancel request</button>}
                <p className="form-footnote">One assessment · One email · Two follow-ups</p>
              </form>
            </section>
            <section className="results" ref={resultsRef} tabIndex={-1} aria-label="Outreach results" aria-busy={busy}>
              {!record ? <div className="card empty-state"><span className="empty-icon"><FileText size={37}/></span><span className="eyebrow">YOUR NEXT CONVERSATION STARTS HERE</span><h2>Good outreach starts<br/>with a little context.</h2><p>Add your offering and a few facts about your lead. Your fit assessment and editable drafts will appear here.</p><div className="output-list"><span><Check size={17}/>A clear lead-fit assessment</span><span><Check size={17}/>Personalised email + two follow-ups</span><span><Check size={17}/>Questions to fill in the gaps</span></div><button className="button secondary" onClick={showExample} disabled={busy}>View a saved example <ArrowUpRight size={16}/></button><small>Illustrative example. No AI request or API key needed.</small></div> : <>
                <div className={`result-source ${record.source}`}><span>{record.source === 'example' ? 'ILLUSTRATIVE EXAMPLE · NOT AI-GENERATED' : 'AI-GENERATED · REVIEW BEFORE USE'}</span>{record.source === 'ai' && record.durationMs !== undefined && <span>{(record.durationMs / 1000).toFixed(1)}s</span>}</div>
                {editedInput && <div className="notice">The brief has changed. These results are for the previous brief; generate again to update them.</div>}
                <div className="card fit-card"><div className="fit-top"><div><div className="eyebrow">LEAD FIT</div><h2>{record.input.company}</h2><span className="muted">{record.input.industry || 'Industry not provided'}</span></div><div className="score"><strong>{record.result.score}</strong><span>/100</span></div></div><p className="score-note">{record.source === 'example' ? 'Illustrative score' : 'AI estimate'} · Not a conversion prediction</p><p className="fit-summary">{record.result.summary}</p><h3>Why it may fit</h3><ul className="reason-list">{record.result.reasons.map((reason, i) => <li key={i}><Check size={16}/><span>{reason}</span></li>)}</ul><details className="missing" open><summary>Fill in the gaps <span>{record.result.missingInformation.length}</span></summary><ul>{record.result.missingInformation.map((item, i) => <li key={i}>{item}</li>)}</ul></details></div>
                <div className="card draft-card"><div className="card-heading"><div><h2>Your outreach sequence</h2><p>Edit the words until they sound like you.</p></div><FileText size={20}/></div><div className="draft-tabs" role="tablist" aria-label="Email sequence">{['Initial email', 'Follow-up 1', 'Follow-up 2'].map((label, i) => <button role="tab" aria-selected={tab === i} aria-controls="draft-panel" id={`draft-tab-${i}`} key={label} className={tab === i ? 'selected' : ''} onClick={() => setTab(i)}>{label}</button>)}</div><div id="draft-panel" role="tabpanel" aria-labelledby={`draft-tab-${tab}`}><label className="field subject">Subject<input value={draft!.subject} maxLength={200} onChange={e => editDraft('subject', e.target.value)}/></label><label className="field body-label">Email body<textarea className="email-body" value={draft!.body} maxLength={4000} onChange={e => editDraft('body', e.target.value)}/></label></div><div className="draft-footer"><span>{draft!.body.trim().split(/\s+/).filter(Boolean).length} words</span><button className="button secondary compact" onClick={copyDraft}><Copy size={15}/>Copy draft</button></div></div>
                <div className="result-actions"><button className="button secondary" onClick={() => { if (!resultSchema.safeParse(record.result).success) { setToast('Add a subject and body to every email before saving.'); return; } if (save(record)) setToast('Draft saved in this browser.'); }}><History size={16}/>{unsavedEdits ? 'Save changes' : isSaved ? 'Save draft again' : 'Save draft'}</button><button className="button secondary" onClick={() => download('txt')}><Download size={16}/>Text</button><button className="button secondary" onClick={() => download('json')}><Download size={16}/>JSON</button></div><p className="review-note">Review every factual claim before sending. LeadPilot creates drafts; it does not send email.</p>
              </>}
              {busy && <div className="working-note" role="status"><LoaderCircle size={17} className="spin"/>Assessing fit and drafting your sequence. This may take up to a minute.</div>}
            </section>
          </div>
        </>}
        {page === 'history' && <><div className="page-heading"><div><div className="eyebrow">YOUR PREVIOUS CONVERSATIONS, READY TO CONTINUE</div><h1>Saved drafts</h1><p>Stored only in this browser. Your latest 30 saved results are kept.</p></div><button className="button secondary" onClick={newDraft}><Plus size={17}/>New outreach</button></div>{history.length === 0 ? <div className="card history-empty"><History size={35}/><h2>A clean slate.</h2><p>Generate an outreach sequence, then save it here for later.</p><button className="button primary" onClick={() => setPage('studio')}>Open outreach studio</button></div> : <div className="history-grid">{history.map(item => <article className="card history-item" key={item.id}><span className={`badge ${item.source}`}>{item.source === 'example' ? 'Illustrative example' : 'AI draft'}</span><h2>{item.input.company}</h2><p>{item.result.email.subject}</p><span className="muted">{new Date(item.createdAt).toLocaleString()}</span><div><button className="button secondary" onClick={() => { setInput(item.input); setRecord(structuredClone(item)); setPage('studio'); setTab(0); setError(''); setFields({}); }}>Open draft</button><button aria-label={`Delete ${item.input.company} draft`} className="icon-button" onClick={() => { if (persist(history.filter(x => x.id !== item.id))) setToast('Draft deleted.'); }}><Trash2 size={18}/></button></div></article>)}</div>}</>}
        {page === 'help' && <><div className="page-heading"><div className="heading-copy"><div className="eyebrow">A THOUGHTFUL FIRST DRAFT, WITH YOU IN CONTROL</div><h1>From brief to conversation.</h1><p>LeadPilot uses your supplied facts to draft an outreach sequence.</p></div></div><div className="card help-card"><h2>Three steps to your next draft</h2><ol><li><strong>Give it real context.</strong> Describe your offering, the company and what you know about its needs. Unknown details should stay unknown.</li><li><strong>Generate and inspect.</strong> The backend calls Gemini and validates the result. Check the reasons and missing information; the fit score is an AI estimate.</li><li><strong>Edit and export.</strong> Personalise the subject and body, copy a draft, or download the sequence. Save it in this browser if you want to return to it.</li></ol><h2>What happens to your data?</h2><p>Generation sends your brief to our backend and Google Gemini. We do not write your lead details to a server database. If you choose Save draft or enable browser history, the brief and results are kept in this browser’s local storage. Anyone using this browser profile can access them. Delete saved drafts individually or clear this site’s browser data to remove them.</p><h2>What to check before sending</h2><p>AI can make mistakes even with detailed instructions. Verify factual claims, confirm that the recipient is relevant, and adapt the message to your relationship. Nothing is sent automatically.</p><h2>Example versus live AI</h2><p>The saved example is fictional and handwritten. It is labelled as an example everywhere. The Generate outreach button always makes a backend request and reports an error if real AI is unavailable.</p><a href="https://github.com/charanteja7725/LeadPilot-s" target="_blank" rel="noreferrer">View the code and setup guide <ArrowUpRight size={16}/></a></div></>}
        <footer className="page-footer"><span>LeadPilot</span><span>Human judgement. AI assistance.</span></footer>
      </div>
    </main>
    {toast && <div className="toast" role="status"><Check size={18}/>{toast}<button className="icon-button" onClick={() => setToast('')} aria-label="Dismiss notification"><X size={16}/></button></div>}
  </div>;
}

function Field({ label, field, value, onChange, placeholder, max, error, required, multiline }: { label: string; field: string; value: string; onChange: (value: string) => void; placeholder: string; max: number; error?: string[]; required?: boolean; multiline?: boolean }) {
  const props = { id: field, name: field, value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value), placeholder, maxLength: max, required, 'aria-invalid': Boolean(error), 'aria-describedby': error ? field + '-error' : undefined };
  return <label className="field" htmlFor={field}><span>{label}{required && <span className="required"> *</span>}</span>{multiline ? <textarea {...props} rows={4}/> : <input {...props}/>}{error && <span className="field-error" id={field + '-error'}>{error[0]}</span>}</label>;
}
