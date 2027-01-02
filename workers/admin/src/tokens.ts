// Keeps the long-lived permissions for GitHub and Google, and hands out short-lived ones.
// The long-lived half never leaves this file's caller (a Durable Object, so two requests never renew at once:
// GitHub's renewal token works only one time).
export type Kind = 'github' | 'google'
export type Saved = { token: string; until: number | null; refresh: string | null }
export type Store = { get: (kind: Kind) => Promise<Saved | undefined>; put: (kind: Kind, value: Saved) => Promise<void>; drop: (kind: Kind) => Promise<void> }
// A renewal: a new set, or 'revoked' when the permission is gone for good. It throws on a passing trouble.
export type Renew = (refresh: string) => Promise<{ token: string; seconds?: number; refresh?: string } | 'revoked'>

export const saved = (value: { token: string; seconds?: number; refresh?: string | null }, now: number): Saved =>
  ({ token: value.token, until: value.seconds ? now + value.seconds * 1000 : null, refresh: value.refresh ?? null })

export const current = async (kind: Kind, store: Store, renew: Renew, now = Date.now(), spare = 20 * 60_000): Promise<{ token: string; until: number | null } | null> => {
  const old = await store.get(kind)
  if (!old) return null
  if (old.until === null || old.until - now > spare) return { token: old.token, until: old.until }
  if (!old.refresh) { await store.drop(kind); return null }
  const fresh = await renew(old.refresh)
  if (fresh === 'revoked') { await store.drop(kind); return null }
  const next = saved({ ...fresh, refresh: fresh.refresh ?? old.refresh }, now)
  await store.put(kind, next)
  return { token: next.token, until: next.until }
}
