import { DurableObject } from 'cloudflare:workers'
import { accessKeys, checkPass } from './access'
import { current, saved, type Kind, type Renew, type Saved, type Store } from './tokens'

type Env = {
  SITE: string; ACCESS_TEAM: string; ACCESS_AUD: string; OWNER_EMAIL: string; GITHUB_OWNER: string
  GOOGLE_CLIENT_ID: string; GOOGLE_CLIENT_SECRET?: string
  RELAY: Fetcher; VAULT: DurableObjectNamespace<Vault>
}
const scopes = 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly'
const reply = (body: object, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const back = (origin: string) => `${origin}/connect/google/callback`

export class Vault extends DurableObject<Env> {
  private line: Promise<unknown> = Promise.resolve()
  private store: Store = {
    get: kind => this.ctx.storage.get<Saved>(kind),
    put: (kind, value) => this.ctx.storage.put(kind, value),
    drop: async kind => { await this.ctx.storage.delete(kind) },
  }
  private renew: Record<Kind, Renew> = {
    github: async refresh => {
      const res = await this.env.RELAY.fetch('https://relay/auth', {
        method: 'POST', headers: { origin: this.env.SITE, 'content-type': 'application/json' },
        body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: refresh }),
      })
      const body = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string }
      if (body.access_token) return { token: body.access_token, refresh: body.refresh_token, seconds: body.expires_in ?? 8 * 3600 }
      if (body.error === 'bad_refresh_token') return 'revoked'
      throw new Error(`github ${res.status} ${body.error ?? ''}`)
    },
    google: refresh => this.google({ grant_type: 'refresh_token', refresh_token: refresh }),
  }
  private async google(params: Record<string, string>) {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({ ...params, client_id: this.env.GOOGLE_CLIENT_ID, client_secret: this.env.GOOGLE_CLIENT_SECRET ?? '' }),
    })
    const body = (await res.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string }
    if (body.access_token) return { token: body.access_token, refresh: body.refresh_token, seconds: body.expires_in ?? 3600 }
    if (body.error === 'invalid_grant') return 'revoked' as const
    throw new Error(`google ${res.status} ${body.error ?? ''}`)
  }
  // One at a time: a renewal waits for the one before it and then sees its result.
  async token(kind: Kind) {
    const next = this.line.then(() => current(kind, this.store, this.renew[kind]))
    this.line = next.catch(() => undefined)
    return next
  }
  async keep(kind: Kind, value: { token: string; seconds?: number; refresh?: string | null }) { await this.store.put(kind, saved(value, Date.now())) }
  async begin() { const state = crypto.randomUUID(); await this.ctx.storage.put('state', { state, at: Date.now() }); return state }
  async finish(state: string, code: string, origin: string) {
    const want = await this.ctx.storage.get<{ state: string; at: number }>('state')
    await this.ctx.storage.delete('state')
    if (!want || want.state !== state || Date.now() - want.at > 600_000) return false
    const got = await this.google({ grant_type: 'authorization_code', code, redirect_uri: back(origin) })
    if (got === 'revoked' || !got.refresh) return false
    await this.keep('google', got)
    return true
  }
}

const isOwner = async (token: string, owner: string) => {
  const res = await fetch('https://api.github.com/user', { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'hkurashina-admin' } })
  return res.ok && ((await res.json()) as { login: string }).login === owner
}

const handle = async (request: Request, env: Env): Promise<Response> => {
  const url = new URL(request.url)
  const pass = request.headers.get('cf-access-jwt-assertion')
  if (!(await checkPass(pass, await accessKeys(env.ACCESS_TEAM), { team: env.ACCESS_TEAM, aud: env.ACCESS_AUD, owner: env.OWNER_EMAIL }))) return new Response('Forbidden', { status: 403 })
  const vault = env.VAULT.get(env.VAULT.idFromName('owner'))
  const session = url.pathname.match(/^\/session\/(github|google)$/)
  if (session) {
    const kind = session[1] as Kind
    if (request.method === 'GET') { const got = await vault.token(kind); return got ? reply(got) : reply({ error: 'not_connected' }, 404) }
    // The first time only: the screen passes on what the GitHub sign-in gave it. Other sites cannot do this.
    if (request.method === 'POST' && kind === 'github') {
      if (request.headers.get('origin') !== url.origin) return reply({ error: 'origin' }, 403)
      const body = (await request.json().catch(() => null)) as { token?: unknown; refresh?: unknown } | null
      if (typeof body?.token !== 'string' || !(await isOwner(body.token, env.GITHUB_OWNER))) return reply({ error: 'not_owner' }, 403)
      const refresh = typeof body.refresh === 'string' && body.refresh ? body.refresh : null
      await vault.keep('github', { token: body.token, refresh, seconds: refresh ? 8 * 3600 : undefined })
      return reply({ ok: true, renews: !!refresh })
    }
    return reply({ error: 'method' }, 405)
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return reply({ error: 'method' }, 405)
  if (url.pathname === '/connect/google') {
    if (!env.GOOGLE_CLIENT_SECRET) return new Response('GOOGLE_CLIENT_SECRET がまだ入っていません', { status: 503 })
    const query = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: back(url.origin), response_type: 'code', scope: scopes, access_type: 'offline', prompt: 'consent', login_hint: env.OWNER_EMAIL, state: await vault.begin() })
    return Response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`, 302)
  }
  if (url.pathname === '/connect/google/callback') {
    const ok = await vault.finish(url.searchParams.get('state') ?? '', url.searchParams.get('code') ?? '', url.origin)
    return Response.redirect(`${url.origin}/admin/dashboard/${ok ? '' : '?google=failed'}`, 302)
  }
  if (url.pathname === '/') return Response.redirect(`${url.origin}/admin/dashboard/`, 302)
  // The screen itself is built with the site every day, so it is read from there. Everything else belongs to the site.
  if (!/^\/(admin|_astro|images|fonts)\//.test(url.pathname)) return Response.redirect(env.SITE + url.pathname + url.search, 302)
  const from = await fetch(env.SITE + url.pathname + url.search, { method: request.method, redirect: 'manual' })
  const moved = from.headers.get('location')
  if (moved) return Response.redirect(new URL(moved, env.SITE).href.replace(env.SITE, url.origin), 302)
  const res = new Response(from.body, from)
  res.headers.set('x-frame-options', 'SAMEORIGIN')
  res.headers.set('x-content-type-options', 'nosniff')
  res.headers.set('referrer-policy', 'same-origin')
  if (!url.pathname.startsWith('/_astro/')) res.headers.set('cache-control', 'private, no-cache')
  return res
}

export default {
  async fetch(request, env) {
    try { return await handle(request, env) } catch (error) { console.error((error as Error).message); return reply({ error: 'trouble' }, 502) }
  },
  // Once a week, renew both permissions. Left unused for about half a year they would lapse and need connecting again.
  async scheduled(_event, env) {
    const vault = env.VAULT.get(env.VAULT.idFromName('owner'))
    for (const kind of ['github', 'google'] as const) {
      try { console.log(kind, (await vault.token(kind)) ? 'ok' : 'not connected') } catch (error) { console.error(kind, (error as Error).message) }
    }
  },
} satisfies ExportedHandler<Env>
