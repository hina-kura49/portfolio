// node --test workers/admin/test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkPass } from './src/access.ts'
import { current } from './src/tokens.ts'

const b64 = data => Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)).toString('base64url')
const rsa = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }
test('only a real pass for the owner gets in', async () => {
  const mine = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']), other = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify'])
  const keys = [{ ...(await crypto.subtle.exportKey('jwk', mine.publicKey)), kid: 'k' }]
  const guard = { team: 't', aud: 'app', owner: 'me@x.example' }
  const good = { aud: ['app'], iss: 'https://t.cloudflareaccess.com', exp: 2000, nbf: 900, email: 'Me@x.example' }
  const make = async (body = {}, head = {}, key = mine) => { const t = `${b64({ alg: 'RS256', kid: 'k', ...head })}.${b64({ ...good, ...body })}`; return `${t}.${Buffer.from(await crypto.subtle.sign(rsa.name, key.privateKey, Buffer.from(t))).toString('base64url')}` }
  assert.equal(await checkPass(await make(), keys, guard, 1000), true)
  for (const [body, head, key] of [[{ aud: ['x'] }], [{ iss: 'https://evil.cloudflareaccess.com' }], [{ exp: 1000 }], [{ exp: undefined }], [{ nbf: 5000 }], [{ email: 'you@x.example' }], [{ email: undefined }], [{}, { alg: 'none' }], [{}, { alg: 'HS256' }], [{}, { kid: 'z' }], [{}, {}, other]]) assert.equal(await checkPass(await make(body, head, key), keys, guard, 1000), false, JSON.stringify([body, head]))
  const [h, , s] = (await make()).split('.')
  assert.equal(await checkPass(`${h}.${b64({ ...good, exp: 9999 })}.${s}`, keys, guard, 1000), false)
  for (const bad of [null, '', 'a.b', 'a.b.c']) assert.equal(await checkPass(bad, keys, guard, 1000), false)
  assert.equal(await checkPass(await make(), keys, { ...guard, aud: '' }, 1000), false)
})
test('renews only when needed, keeps the new renewal token, and forgets a revoked one', async () => {
  const box = new Map(), store = { get: async k => box.get(k), put: async (k, v) => void box.set(k, v), drop: async k => void box.delete(k) }
  let calls = 0
  const renew = async r => { calls++; return { token: 'new', refresh: `${r}+`, seconds: 3600 } }
  assert.equal(await current('github', store, renew, 0), null)
  box.set('github', { token: 'old', until: 9e9, refresh: 'r' }); assert.equal((await current('github', store, renew, 0)).token, 'old'); assert.equal(calls, 0)
  box.set('github', { token: 'old', until: 60_000, refresh: 'r' }); assert.equal((await current('github', store, renew, 0)).token, 'new'); assert.equal(box.get('github').refresh, 'r+')
  // Google sends no new renewal token: the old one stays
  box.set('google', { token: 'old', until: 1, refresh: 'keep' }); await current('google', store, async () => ({ token: 'n', refresh: undefined, seconds: 9 }), 0); assert.equal(box.get('google').refresh, 'keep')
  box.set('github', { token: 'old', until: 1, refresh: 'r' }); await assert.rejects(current('github', store, async () => { throw new Error('down') }, 0)); assert.ok(box.has('github'))
  assert.equal(await current('github', store, async () => 'revoked', 0), null); assert.ok(!box.has('github'))
})
