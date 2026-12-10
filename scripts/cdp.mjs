// Cliente mínimo del protocolo DevTools de Chrome (sin dependencias): lanza Chrome sin ventana y habla por WebSocket.
// Lo usan visual-check.mjs y perf-check.mjs. Requiere Node ≥ 22 (WebSocket global) y Google Chrome instalado.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const candidates = [
  process.env.CHROME,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].filter(Boolean)

export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

export async function launchChrome({ port = 9333 + Math.floor(Math.random() * 500) } = {}) {
  const path = candidates.find(existsSync)
  if (!path) throw new Error('No encuentro Chrome. Indica la ruta con CHROME=/ruta/a/chrome')
  const profile = mkdtempSync(join(tmpdir(), 'roma-chrome-'))
  const child = spawn(path, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    'about:blank',
  ], { stdio: 'ignore' })
  let version
  for (let i = 0; i < 60 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json() } catch { await sleep(250) }
  }
  if (!version) { child.kill(); throw new Error('Chrome no ha arrancado') }
  const close = () => { child.kill(); try { rmSync(profile, { recursive: true, force: true }) } catch { /* nada */ } }
  return { port, close, version }
}

/** Abre una pestaña nueva y devuelve un cliente CDP con `send`, `on` y `evaluate`. */
export async function openPage(port) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  let next = 0
  const pending = new Map()
  const handlers = new Map()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id)
      pending.delete(message.id)
      if (message.error) reject(new Error(`${message.error.message}`)); else resolve(message.result)
    } else if (message.method) for (const handler of handlers.get(message.method) ?? []) handler(message.params)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++next
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
  const on = (method, handler) => { handlers.set(method, [...(handlers.get(method) ?? []), handler]) }
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
  return { send, on, evaluate, close: async () => { socket.close(); await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {}) } }
}

export async function emulate(page, { width, height, dpr = 1, mobile = true }) {
  await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile })
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: mobile })
}

export async function waitFor(page, expression, timeout = 8000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    try { if (await page.evaluate(expression)) return true } catch { /* la página aún navega */ }
    await sleep(120)
  }
  return false
}
