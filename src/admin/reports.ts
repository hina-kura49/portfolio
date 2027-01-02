// The "脆弱性の報告" screen: vulnerability reports and bug bounties, kept in a private repository
// (hina-kura49/vuln-tracker, reports.json) and read and written through the GitHub API with the
// signed-in token. Nothing of it is in the site's files or in the public repository.

import { savedToken } from './github'

const repo = 'hina-kura49/vuln-tracker'
const file = 'reports.json'
const api = `https://api.github.com/repos/${repo}/contents/${file}`

type Stage = 'idea' | 'submitted' | 'accepted' | 'published' | 'closed' | 'dropped'
type Program = 'oss' | 'bounty' | 'vendor'
export type Report = {
  id: string; title: string; product: string; program: Program; channel: string
  status: string; stage: Stage; severity: string; ghsa: string[]; cve: string[]
  reported: string; updated: string; created: string
  bounty: { amount: number; currency: string } | null
  linear: string; url: string; summary: string; notes: string; repo?: string
}
type Data = { version: number; updated: string; reports: Report[] }

export const stages: [Stage, string][] = [
  ['idea', '候補'], ['submitted', '返事待ち'], ['accepted', '受理'],
  ['published', '公開'], ['closed', '相手が閉じた'], ['dropped', '見送り・重複'],
]
const stageLabel = Object.fromEntries(stages) as Record<Stage, string>
const programs: [Program, string][] = [['oss', 'OSS'], ['bounty', 'バグバウンティ'], ['vendor', '企業']]
const programLabel = Object.fromEntries(programs) as Record<Program, string>
const severities: [string, string][] = [['critical', 'Critical'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low'], ['none', 'なし'], ['', '—']]
const filters: { id: string; label: string; test: (r: Report) => boolean }[] = [
  { id: 'active', label: '進行中', test: r => ['submitted', 'accepted'].includes(r.stage) },
  { id: 'published', label: '公開', test: r => r.stage === 'published' },
  { id: 'idea', label: '候補', test: r => r.stage === 'idea' },
  { id: 'ended', label: '終わった', test: r => r.stage === 'closed' || r.stage === 'dropped' },
  { id: 'all', label: 'すべて', test: () => true },
]

const escape = (text: string) => String(text ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const short = (day: string) => day ? day.slice(2).replaceAll('-', '/') : '—'
const fromBase64 = (text: string) => new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\n/g, '')), c => c.charCodeAt(0)))
const toBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text)
  let out = ''
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(out)
}
const list = (text: string) => text.split(/[\s,、]+/).map(s => s.trim()).filter(Boolean)

const headers = () => ({ authorization: `Bearer ${savedToken()}`, accept: 'application/vnd.github+json' })
const fetchData = async (): Promise<{ data: Data; sha: string }> => {
  const res = await fetch(`${api}?ref=main`, { headers: headers(), cache: 'no-store' })
  if (res.status === 404) throw new Error(`${repo} を読めません。GitHub の設定（Settings → Applications → Installed GitHub Apps → hkurashina-dev-admin → Configure）で、このリポジトリを対象に足してください`)
  if (res.status === 401) throw new Error('GitHub のログインの期限が切れました。左下の「ログアウト」から入り直してください')
  if (!res.ok) throw new Error(`GitHub が ${res.status} を返しました`)
  const body = await res.json() as { content: string; sha: string }
  const data = JSON.parse(fromBase64(body.content)) as Data
  // 'triage' is GitHub's word for "sent, not accepted yet": the same thing as 'submitted'. Older entries still have it.
  for (const r of data.reports) if ((r.stage as string) === 'triage') r.stage = 'submitted'
  return { data, sha: body.sha }
}
const putData = async (data: Data, sha: string, message: string) => {
  const res = await fetch(api, {
    method: 'PUT', headers: { ...headers(), 'content-type': 'application/json' },
    body: JSON.stringify({ message, content: toBase64(`${JSON.stringify(data, null, 1)}\n`), sha, branch: 'main' }),
  })
  if (res.status === 409 || res.status === 422) return null // someone (another tab) saved first
  if (!res.ok) throw new Error(`保存できませんでした（GitHub が ${res.status} を返しました）`)
  return ((await res.json()) as { content: { sha: string } }).content.sha
}

// What became public since last time: a published advisory moves a report to 公開, and a CVE id on the
// advisory (or an alias in OSV) is written down. Only public information is read.
const advisory = async (repo: string, ghsa: string) => {
  for (const auth of [true, false]) {
    const res = await fetch(`https://api.github.com/repos/${repo}/security-advisories/${ghsa}`, { headers: auth ? headers() : { accept: 'application/vnd.github+json' } }).catch(() => null)
    if (res?.ok) return (await res.json()) as { state?: string; cve_id?: string | null; severity?: string | null }
    if (res?.status === 404) return null
  }
  return null
}
const osvCves = async (ghsa: string) => {
  const res = await fetch(`https://api.osv.dev/v1/vulns/${ghsa}`).catch(() => null)
  if (!res?.ok) return []
  return (((await res.json()) as { aliases?: string[] }).aliases ?? []).filter(id => id.startsWith('CVE-'))
}
const findNews = async (reports: Report[]) => {
  const news: { id: string; cve: string[]; publish: boolean; severity?: string; text: string[] }[] = []
  const rank = (s?: string | null) => ['low', 'medium', 'high', 'critical'].indexOf(s ?? '')
  await Promise.all(reports.filter(r => r.ghsa.length && r.repo && !['dropped', 'closed'].includes(r.stage)).map(async r => {
    const item: (typeof news)[number] = { id: r.id, cve: [], publish: false, text: [] }
    let published = ''
    for (const ghsa of r.ghsa) {
      const [found, aliases] = await Promise.all([advisory(r.repo!, ghsa), osvCves(ghsa)])
      for (const cve of new Set([...(found?.cve_id ? [found.cve_id] : []), ...aliases])) {
        if (!r.cve.includes(cve) && !item.cve.includes(cve)) { item.cve.push(cve); item.text.push(`${r.product} に ${cve} が付きました`) }
      }
      if (found?.state === 'published' && !['published', 'closed'].includes(r.stage) && !item.publish) { item.publish = true; item.text.push(`${r.product} の ${ghsa} が公開されました`) }
      // The published advisory's severity is the official one; with several advisories, keep the highest.
      if (found?.state === 'published' && rank(found.severity) > rank(published)) published = found.severity!
    }
    if (published && published !== r.severity) { item.severity = published; item.text.push(`${r.product} の深刻度を公開の値（${published}）にしました`) }
    if (item.text.length) news.push(item)
  }))
  return news
}

export const mountReports = (root: HTMLElement) => {
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  let data: Data | undefined
  let sha = ''
  let filter = 'active'
  let program = ''
  let query = ''
  let loading: Promise<void> | undefined

  const tiles = () => {
    const rs = data!.reports
    const count = (stage: Stage) => rs.filter(r => r.stage === stage).length
    const cves = rs.reduce((n, r) => n + r.cve.length, 0)
    const bounty = new Map<string, number>()
    for (const r of rs) if (r.bounty?.amount) bounty.set(r.bounty.currency, (bounty.get(r.bounty.currency) ?? 0) + r.bounty.amount)
    const money = [...bounty].map(([currency, amount]) => `${amount.toLocaleString('ja-JP')} ${escape(currency)}`).join(' + ') || '0'
    const tile = (label: string, value: string | number, note = '', strong = false) =>
      `<div class="rp-tile${strong ? ' strong' : ''}"><span class="small muted">${label}</span><b>${value}</b><span class="small muted">${note}</span></div>`
    $('#rp-tiles').innerHTML = [
      tile('CVE', cves, cves ? '番号が付いた数' : 'まだ 0。公開済みの告知に付けてもらう', true),
      tile('公開', count('published'), 'GHSA などで公開済み'),
      tile('受理', count('accepted'), '相手が認めた。公開はこれから'),
      tile('返事待ち', count('submitted'), '報告したが、まだ認められていない'),
      tile('報奨金', money, 'これまでの合計'),
    ].join('')
  }

  const render = () => {
    if (!data) return
    tiles()
    const test = filters.find(f => f.id === filter)!.test
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    const rows = data.reports
      .filter(r => test(r) && (!program || r.program === program))
      .filter(r => words.every(w => `${r.title} ${r.product} ${r.ghsa.join(' ')} ${r.cve.join(' ')} ${r.notes} ${r.channel}`.toLowerCase().includes(w)))
      .sort((a, b) => (b.updated || '').localeCompare(a.updated || '') || a.id.localeCompare(b.id))
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-filter]')) {
      const f = filters.find(f => f.id === button.dataset.filter)!
      button.setAttribute('aria-pressed', String(f.id === filter))
      button.querySelector('.badge')!.textContent = String(data.reports.filter(r => f.test(r) && (!program || r.program === program)).length)
    }
    $('#rp-n').textContent = `${rows.length} 件`
    $('#rp-rows').innerHTML = rows.map(r => {
      const ids = [...r.cve.map(id => `<span class="chip up">${escape(id)}</span>`), ...r.ghsa.map(id => `<span class="chip chip-outline">${escape(id)}</span>`)].join(' ')
      return `<tr data-id="${escape(r.id)}" tabindex="0">`
        + `<td class="page"><span class="rp-title">${escape(r.title)}</span><span class="sub">${programLabel[r.program] ?? ''} · ${escape(r.product)}${r.channel ? ` · ${escape(r.channel)}` : ''}</span></td>`
        + `<td><span class="chip rp-stage ${r.stage}">${stageLabel[r.stage] ?? escape(r.stage)}</span></td>`
        + `<td class="hide-sm"><span class="rp-sev ${escape(r.severity)}">${severities.find(s => s[0] === r.severity)?.[1] ?? escape(r.severity)}</span></td>`
        + `<td class="hide-sm rp-ids">${ids || '<span class="muted">—</span>'}</td>`
        + `<td class="num muted hide-sm">${short(r.reported)}</td>`
        + `<td class="num muted">${short(r.updated)}</td></tr>`
    }).join('') || '<tr><td colspan="6" class="empty">ありません</td></tr>'
  }

  // The form, in a dialog: a click on a row opens it, and so does "報告を足す".
  const dialog = $<HTMLDialogElement>('#rp-dialog')
  const form = $<HTMLFormElement>('#rp-form')
  const field = <T extends HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(name: string) => form.elements.namedItem(name) as T
  let editing: Report | undefined
  const open = (report?: Report) => {
    editing = report
    const r: Partial<Report> = report ?? { program: 'bounty', stage: 'submitted', reported: today(), ghsa: [], cve: [] }
    $('#rp-dialog-title').textContent = report ? '報告を直す' : '報告を足す'
    for (const name of ['title', 'product', 'channel', 'status', 'url', 'reported', 'notes'] as const) field(name).value = String(r[name] ?? '')
    field('program').value = r.program ?? 'oss'
    field('stage').value = r.stage ?? 'submitted'
    field('severity').value = r.severity ?? ''
    field('ghsa').value = (r.ghsa ?? []).join(', ')
    field('cve').value = (r.cve ?? []).join(', ')
    field('amount').value = r.bounty?.amount ? String(r.bounty.amount) : ''
    field('currency').value = r.bounty?.currency ?? 'USD'
    const summary = $('#rp-summary')
    summary.hidden = !r.summary && !r.linear
    summary.innerHTML = `${r.linear ? `<a class="link-arrow small" href="${escape(r.linear)}" target="_blank" rel="noopener">Linear で開く</a>` : ''}${r.summary ? `<pre>${escape(r.summary)}</pre>` : ''}`
    $('#rp-err').hidden = true
    dialog.showModal()
  }
  const read = (base: Report | undefined): Report => {
    const amount = Number(field('amount').value)
    return {
      ...(base ?? { id: `r-${today().replaceAll('-', '')}-${Math.random().toString(36).slice(2, 6)}`, created: today(), linear: '', summary: '' } as Report),
      title: field('title').value.trim(), product: field('product').value.trim(), channel: field('channel').value.trim(),
      program: field('program').value as Program, stage: field('stage').value as Stage, status: field('status').value.trim() || stageLabel[field('stage').value as Stage],
      severity: field('severity').value, ghsa: list(field('ghsa').value), cve: list(field('cve').value).map(s => s.toUpperCase()),
      url: field('url').value.trim(), reported: field('reported').value, notes: field('notes').value,
      bounty: amount > 0 ? { amount, currency: field('currency').value.trim() || 'USD' } : null,
      updated: today(),
    }
  }
  const save = async () => {
    const next = read(editing)
    if (!next.title) throw new Error('題を書いてください')
    const apply = (d: Data) => {
      const reports = d.reports.filter(r => r.id !== next.id)
      const at = d.reports.findIndex(r => r.id === next.id)
      reports.splice(at < 0 ? 0 : at, 0, next)
      return { ...d, updated: today(), reports }
    }
    const message = `${editing ? '報告を直す' : '報告を足す'}: ${next.product || next.title}`
    let newSha = await putData(apply(data!), sha, message)
    if (newSha === null) {
      // Saved elsewhere in the meantime: take theirs and put this one report on top.
      const fresh = await fetchData()
      data = fresh.data
      newSha = await putData(apply(data), fresh.sha, message)
      if (newSha === null) throw new Error('ほかで同時に直されたため保存できませんでした。開き直してください')
    }
    data = apply(data!)
    sha = newSha
  }
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if ((event as SubmitEvent).submitter?.getAttribute('value') === 'cancel') { dialog.close(); return }
    const button = $<HTMLButtonElement>('#rp-save')
    button.disabled = true
    button.textContent = '保存中…'
    try {
      await save()
      dialog.close()
      render()
    } catch (error) {
      $('#rp-err').hidden = false
      $('#rp-err').textContent = (error as Error).message
    } finally {
      button.disabled = false
      button.textContent = '保存'
    }
  })

  $('#rp-rows').addEventListener('click', event => {
    if ((event.target as Element).closest('a')) return
    const id = (event.target as Element).closest<HTMLElement>('tr[data-id]')?.dataset.id
    const report = data?.reports.find(r => r.id === id)
    if (report) open(report)
  })
  $('#rp-rows').addEventListener('keydown', event => {
    if (event.key !== 'Enter') return
    const id = (event.target as HTMLElement).dataset.id
    const report = data?.reports.find(r => r.id === id)
    if (report) open(report)
  })
  $('#rp-add').addEventListener('click', () => open())
  for (const button of root.querySelectorAll<HTMLButtonElement>('[data-filter]')) {
    button.addEventListener('click', () => { filter = button.dataset.filter!; render() })
  }
  $<HTMLSelectElement>('#rp-program').addEventListener('change', event => { program = (event.target as HTMLSelectElement).value; render() })
  $<HTMLInputElement>('#rp-q').addEventListener('input', event => { query = (event.target as HTMLInputElement).value; render() })
  $('#rp-reload').addEventListener('click', () => { loading = undefined; load() })

  // After reading, look for what became public and write it down (one commit for all of it).
  const checkNews = async () => {
    const news = await findNews(data!.reports).catch(() => [])
    if (!news.length) return
    const apply = (d: Data): Data => ({
      ...d, updated: today(),
      reports: d.reports.map(r => {
        const n = news.find(n => n.id === r.id)
        if (!n) return r
        return { ...r, cve: [...r.cve, ...n.cve.filter(c => !r.cve.includes(c))], ...(n.publish ? { stage: 'published' as Stage, status: '公開/採番' } : {}), ...(n.severity ? { severity: n.severity } : {}), updated: today() }
      }),
    })
    const lines = news.flatMap(n => n.text)
    const message = `自動の更新: ${lines.join(' / ')}`
    try {
      let next = await putData(apply(data!), sha, message)
      if (next === null) { const fresh = await fetchData(); data = fresh.data; next = await putData(apply(data), fresh.sha, message) }
      if (next === null) return
      data = apply(data!)
      sha = next
      render()
      $('#rp-news').hidden = false
      $('#rp-news').innerHTML = `<b>新しい動き</b>${lines.map(line => `<span>${escape(line)}</span>`).join('')}`
    } catch { /* shown again next time */ }
  }

  // Read once, when the screen is first shown (and again on "読み直す").
  const load = () => loading ??= (async () => {
    $('#rp-state').hidden = false
    $('#rp-state').innerHTML = '<p class="muted">読み込み中…</p>'
    try {
      ;({ data, sha } = await fetchData())
      $('#rp-state').hidden = true
      $('#rp-body').hidden = false
      render()
      checkNews()
    } catch (error) {
      loading = undefined
      $('#rp-state').innerHTML = `<p class="err small">${escape((error as Error).message)}</p>`
    }
  })()
  return { load }
}

// The choices in the form, for the page to draw.
export const choices = { stages, programs, severities, filters: filters.map(({ id, label }) => ({ id, label })) }
