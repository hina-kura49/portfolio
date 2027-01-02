// Checks the pass Cloudflare Access puts on every request: signature, audience, issuer, time and person.
// Access already stops strangers; this is the second lock, in case a request ever arrives another way.
type Key = JsonWebKey & { kid: string }
export type Guard = { team: string; aud: string; owner: string }

const bytes = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const json = (text: string) => JSON.parse(new TextDecoder().decode(bytes(text)))

export const checkPass = async (pass: string | null, keys: Key[], guard: Guard, now = Date.now() / 1000): Promise<boolean> => {
  try {
    if (!guard.team || !guard.aud || !guard.owner) return false
    const parts = (pass ?? '').split('.')
    if (parts.length !== 3) return false
    const head = json(parts[0])
    const key = keys.find(k => k.kid === head.kid && k.kty === 'RSA')
    if (head.alg !== 'RS256' || !key) return false
    const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }
    const imported = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: key.n, e: key.e }, rsa, false, ['verify'])
    if (!(await crypto.subtle.verify(rsa.name, imported, bytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`)))) return false
    const body = json(parts[1])
    return [body.aud].flat().includes(guard.aud)
      && body.iss === `https://${guard.team}.cloudflareaccess.com`
      && typeof body.exp === 'number' && body.exp > now
      && !(typeof body.nbf === 'number' && body.nbf > now + 60)
      && typeof body.email === 'string' && body.email.toLowerCase() === guard.owner.toLowerCase()
  } catch { return false }
}

let cached: { at: number; keys: Key[] } | undefined
export const accessKeys = async (team: string): Promise<Key[]> => {
  if (cached && Date.now() - cached.at < 600_000) return cached.keys
  const res = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`)
  if (!res.ok) throw new Error(`access certs ${res.status}`)
  cached = { at: Date.now(), keys: ((await res.json()) as { keys: Key[] }).keys }
  return cached.keys
}
