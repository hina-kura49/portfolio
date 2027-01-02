// Signing in to the admin screen with GitHub.
// The token is the editor's (Sveltia CMS): both keep it in localStorage under `sveltia-cms.user`,
// so signing in on either side signs in the other. Only the accounts in `owners` get in.
// The pages themselves are static files, so the gate hides the screen; what must stay secret
// (the vulnerability reports) is never in these files and is read from a private repository after sign-in.

//
// On admin.hkurashina.dev the sign-in is Cloudflare Access (Google), and the worker in workers/admin keeps the
// permissions for GitHub and Google. This screen only asks it for short-lived tokens.

export const broker = globalThis.location?.hostname === 'admin.hkurashina.dev'
// null: not connected yet. Throws when the Access sign-in has run out (reloading the page signs in again).
export const session = async (kind: 'github' | 'google'): Promise<string | null> => {
  const res = await fetch(`/session/${kind}`, { cache: 'no-store', redirect: 'error' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`session ${res.status}`)
  return ((await res.json()) as { token: string }).token
}
const connect = async (signed: Signed) => {
  const res = await fetch('/session/github', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(signed) })
  if (!res.ok) throw new Error(res.status === 403 ? 'このアカウントでは入れません' : 'GitHub とつなげませんでした。もう一度試してください')
}

export const owners = ['hina-kura49']
const relay = 'https://sveltia-cms-auth.h-kurashina49.workers.dev'
const key = 'sveltia-cms.user'

export type User = { login: string; id: number; name: string | null; email: string | null; avatar_url: string; html_url: string }

export const savedToken = (): string => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null')?.token ?? '' } catch { return '' }
}

// null: no token or it no longer works. false: a working token for someone else.
export const verify = async (token = savedToken()): Promise<User | null | false> => {
  if (!token) return null
  const res = await fetch('https://api.github.com/user', { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' } })
  if (!res.ok) return null
  const user = (await res.json()) as User
  return owners.includes(user.login) ? user : false
}

export const remember = (token: string, user: User) => {
  // The same shape the editor keeps, so it opens signed in.
  localStorage.setItem(key, JSON.stringify({
    backendName: 'github', token, id: user.id, name: user.name ?? user.login, login: user.login,
    email: user.email ?? undefined, avatarURL: user.avatar_url, profileURL: user.html_url,
  }))
}

export const forget = () => {
  localStorage.removeItem(key)
  sessionStorage.removeItem('gate-ok')
  sessionStorage.removeItem('ga-token')
}

// "Sign in with GitHub" through the same relay the editor uses (the Netlify/Decap popup handshake):
// the popup says `authorizing:github`, we answer with the same words, then it sends the token.
type Signed = { token: string; refresh?: string }
const popupSignIn = () => new Promise<Signed>((resolve, reject) => {
  const origin = new URL(relay).origin
  const query = new URLSearchParams({ provider: 'github', site_id: location.hostname, scope: 'repo' })
  const popup = window.open(`${relay}/auth?${query}`, 'github-sign-in', 'width=600,height=720')
  if (!popup) { reject(new Error('ログインの窓を開けませんでした。このサイトのポップアップを許可してください')); return }
  const done = () => { removeEventListener('message', onMessage); clearInterval(timer) }
  const onMessage = (event: MessageEvent) => {
    if (event.origin !== origin || typeof event.data !== 'string') return
    if (event.data === 'authorizing:github') { popup.postMessage(event.data, origin); return }
    const match = event.data.match(/^authorization:github:(success|error):([\s\S]+)$/)
    if (!match) return
    done()
    let body: { token?: string; refreshToken?: string; error?: string } = {}
    try { body = JSON.parse(match[2]) } catch { /* handled below */ }
    if (match[1] === 'success' && body.token) resolve({ token: body.token, refresh: body.refreshToken })
    else reject(new Error(`ログインできませんでした（${body.error ?? '不明'}）`))
  }
  const timer = setInterval(() => { if (popup.closed) { done(); reject(new Error('ログインの窓が閉じられました')) } }, 600)
  addEventListener('message', onMessage)
})

export const signIn = async (): Promise<string> => {
  const signed = await popupSignIn()
  if (broker) await connect(signed)
  return signed.token
}
