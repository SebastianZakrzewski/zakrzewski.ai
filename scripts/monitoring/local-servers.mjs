import http from 'node:http'

/** @typedef {import('./config.mjs').MonitoringConfig} MonitoringConfig */

/**
 * @param {MonitoringConfig} config
 * @param {{ mode: 'healthy' | 'degraded' }} state
 */
export function createProbeSiteServer(config, state) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const path = (req.url ?? '/').split('?')[0] || '/'
      const target = config.targets.find((t) => t.path === path)
      if (!target) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
        res.end('nie znaleziono')
        return
      }
      if (state.mode === 'degraded' && path === '/') {
        res.writeHead(503, { 'content-type': 'text/plain; charset=utf-8' })
        res.end('awaria syntetyczna')
        return
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(`<!doctype html><html><body>${target.canaryFragment}</body></html>`)
    })
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Nie udało się uruchomić serwera prób'))
        return
      }
      resolve({
        url: `http://127.0.0.1:${address.port}`,
        setMode(mode) {
          state.mode = mode
        },
        async close() {
          await new Promise((r, j) => server.close((err) => (err ? j(err) : r(undefined))))
        },
      })
    })
  })
}

export function createWebhookReceiverServer() {
  /** @type {Array<{ at: string, body: unknown, httpStatus: number }>} */
  const deliveries = []

  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (req.method !== 'POST') {
        res.writeHead(405)
        res.end()
        return
      }
      const chunks = []
      req.on('data', (chunk) => chunks.push(chunk))
      req.on('end', () => {
        let body = null
        try {
          body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        } catch {
          body = { raw: Buffer.concat(chunks).toString('utf8') }
        }
        const at = new Date().toISOString()
        const httpStatus = 204
        deliveries.push({ at, body, httpStatus })
        res.writeHead(httpStatus)
        res.end()
      })
    })
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        reject(new Error('Nie udało się uruchomić odbiornika webhook'))
        return
      }
      resolve({
        url: `http://127.0.0.1:${address.port}/webhook`,
        get deliveries() {
          return [...deliveries]
        },
        async close() {
          await new Promise((r, j) => server.close((err) => (err ? j(err) : r(undefined))))
        },
      })
    })
  })
}
