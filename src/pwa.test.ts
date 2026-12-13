import { describe, expect, it } from 'vitest'
import swSource from '../public/sw.js?raw'
import { installStateOf, installText } from './pwa'
import { POWER_KEY, readPower, writePower } from './ui/settings-power'

describe('estado de instalación', () => {
  const env = { standalone: false, hasPrompt: false, userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130', touchPoints: 5 }
  it('instalada si ya corre como aplicación', () => expect(installStateOf({ ...env, standalone: true, hasPrompt: true })).toBe('installed'))
  it('disponible si el navegador ofrece instalar', () => expect(installStateOf({ ...env, hasPrompt: true })).toBe('available'))
  it('iPhone y iPad (incluido iPadOS con aspecto de Mac) usan Compartir', () => {
    expect(installStateOf({ ...env, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari' })).toBe('ios')
    expect(installStateOf({ ...env, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', touchPoints: 5 })).toBe('ios')
  })
  it('en un Mac sin pantalla táctil o en otro navegador se explica el menú', () => {
    expect(installStateOf({ ...env, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', touchPoints: 0 })).toBe('manual')
    expect(installStateOf(env)).toBe('manual')
  })
  it('todos los estados tienen texto en castellano', () => {
    for (const text of Object.values(installText)) expect(text.length).toBeGreaterThan(20)
  })
})

describe('modo ahorro de batería: preferencia', () => {
  const memory = () => { const data = new Map<string, string>(); return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v) } } }
  it('sin dato guardado sigue la preferencia del sistema de menos movimiento', () => {
    expect(readPower(memory(), false)).toBe(false)
    expect(readPower(memory(), true)).toBe(true)
  })
  it('se guarda y se lee; lo guardado manda sobre el sistema', () => {
    const store = memory()
    writePower(true, store)
    expect(store.getItem(POWER_KEY)).toBe('on')
    expect(readPower(store, false)).toBe(true)
    writePower(false, store)
    expect(readPower(store, true)).toBe(false)
  })
  it('un valor corrupto o un almacenamiento roto no bloquea nada', () => {
    expect(readPower({ getItem: () => 'basura', setItem: () => {} }, false)).toBe(false)
    expect(readPower({ getItem: () => { throw new Error('bloqueado') }, setItem: () => {} }, true)).toBe(true)
    expect(() => writePower(true, { getItem: () => null, setItem: () => { throw new Error('lleno') } })).not.toThrow()
  })
})

/* Service worker: se ejecuta en un «self» simulado (sin navegador) para comprobar su política de caché. */
describe('service worker (public/sw.js)', () => {
  type Handler = (event: Record<string, unknown>) => void
  function boot(precache: string[], network: (url: string) => Response | Promise<Response>) {
    const handlers: Record<string, Handler> = {}
    const stores = new Map<string, Map<string, Response>>()
    const keyOf = (request: Request | string) => typeof request === 'string' ? request : request.url
    const open = (name: string) => { if (!stores.has(name)) stores.set(name, new Map()); return stores.get(name)! }
    const caches = {
      open: async (name: string) => { const store = open(name); return { add: async (url: string) => { store.set(url, await network(url)) }, put: async (request: Request | string, response: Response) => { store.set(keyOf(request), response) } } },
      match: async (request: Request | string) => { for (const store of stores.values()) { const hit = store.get(keyOf(request)); if (hit) return hit } return undefined },
      keys: async () => [...stores.keys()],
      delete: async (name: string) => stores.delete(name),
    }
    const self = {
      registration: { scope: 'https://juego.test/roma-aeterna/' }, location: { origin: 'https://juego.test' },
      addEventListener: (type: string, handler: Handler) => { handlers[type] = handler },
      clients: { claim: async () => {} }, skipWaiting: () => {},
    }
    const source = swSource.replace('/*__PRECACHE__*/[]', JSON.stringify(precache)).replace("'__VERSION__'", "'test'")
    new Function('self', 'caches', 'fetch', 'Response', source)(self, caches, (request: Request | string) => Promise.resolve(network(keyOf(request))), class {
      ok: boolean; type = 'basic'; constructor(public body: string, init: { status?: number } = {}) { this.ok = (init.status ?? 200) < 400 }
      clone() { return this }
      static error() { return { ok: false, type: 'error' } }
    })
    const updates: Promise<unknown>[] = []
    const respond = async (request: Record<string, unknown>) => {
      let answer: Promise<Response> | undefined
      handlers.fetch({ request, waitUntil: (p: Promise<unknown>) => updates.push(p), respondWith: (p: Promise<Response>) => { answer = p } })
      return answer
    }
    return { handlers, stores, respond, updates }
  }
  const page = (body: string) => ({ ok: true, type: 'basic', clone() { return this }, body }) as unknown as Response
  const get = (url: string, mode = 'cors') => ({ method: 'GET', url, mode })

  it('la instalación precarga lo listado y el activado borra versiones antiguas', async () => {
    const worker = boot(['', 'assets/a.js'], url => page(url))
    const waits: Promise<unknown>[] = []
    worker.handlers.install({ waitUntil: (p: Promise<unknown>) => waits.push(p) })
    await Promise.all(waits)
    expect([...worker.stores.get('roma-aeterna-app-test')!.keys()]).toEqual(['https://juego.test/roma-aeterna/', 'https://juego.test/roma-aeterna/assets/a.js'])
    worker.stores.set('roma-aeterna-app-viejo', new Map())
    const done: Promise<unknown>[] = []
    worker.handlers.activate({ waitUntil: (p: Promise<unknown>) => done.push(p) })
    await Promise.all(done)
    expect([...worker.stores.keys()]).toEqual(['roma-aeterna-app-test'])
  })

  it('sin conexión, la navegación sirve el index guardado', async () => {
    let online = true
    const worker = boot([''], url => { if (!online) throw new Error('sin red'); return page(url) })
    const waits: Promise<unknown>[] = []
    worker.handlers.install({ waitUntil: (p: Promise<unknown>) => waits.push(p) })
    await Promise.all(waits)
    online = false
    const answer = await (await worker.respond(get('https://juego.test/roma-aeterna/?x=1', 'navigate')))
    expect((answer as unknown as { body: string }).body).toBe('https://juego.test/roma-aeterna/')
  })

  it('los trozos con hash salen de la caché sin tocar la red', async () => {
    let hits = 0
    const worker = boot([], url => { hits++; return page(url) })
    const url = 'https://juego.test/roma-aeterna/assets/index-abc.js'
    await worker.respond(get(url))
    await worker.respond(get(url))
    expect(hits).toBe(1)
  })

  it('ignora lo que no es GET y las peticiones a otros orígenes', async () => {
    const worker = boot([], url => page(url))
    expect(await worker.respond({ method: 'POST', url: 'https://juego.test/roma-aeterna/x', mode: 'cors' })).toBeUndefined()
    expect(await worker.respond(get('https://otro.test/lib.js'))).toBeUndefined()
  })

  it('guarda el relieve antes de que el cliente consuma la respuesta y lo recupera sin red', async () => {
    let online = true
    const worker = boot([], async () => {
      if (!online) throw new Error('sin red')
      return new Response('relieve')
    })
    const url = 'https://juego.test/roma-aeterna/art/map/campaign/relief.webp'
    const first = await worker.respond(get(url))
    expect(await first!.text()).toBe('relieve')
    expect(worker.updates).toHaveLength(1)
    await Promise.all(worker.updates)
    online = false
    const cached = await worker.respond(get(url))
    expect(await cached!.text()).toBe('relieve')
  })

  it('las ilustraciones se sirven de la caché y se refrescan en segundo plano', async () => {
    let version = 1
    const worker = boot([], () => page(`v${version}`))
    const url = 'https://juego.test/roma-aeterna/art/heroes/romulo.webp'
    expect(((await worker.respond(get(url))) as unknown as { body: string }).body).toBe('v1')
    version = 2
    expect(((await worker.respond(get(url))) as unknown as { body: string }).body).toBe('v1')
  })
})
