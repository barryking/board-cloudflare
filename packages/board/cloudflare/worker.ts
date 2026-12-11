import { DurableObject } from 'cloudflare:workers'
import { board } from '../src/server/index.default.ts'
import { inspector } from '../src/inspect/handler.ts'
import { timingSafeEqual } from 'node:crypto'
import { a2 } from '../src/server/a2.ts'
import { durableStore } from './store.ts'
import { durableScheduler } from './scheduler.ts'

interface Env {
  BOARDS: DurableObjectNamespace
  FILES: R2Bucket
  BOARD_URL: string
  AGENT_TOKEN: string
  ASSETS: Fetcher
  BROWSER_PASSWORD: string
  OWNER_TOKEN: string
}
export class PrivateBoard extends DurableObject<Env> {
  scheduler = durableScheduler(this.ctx.storage)
  backend = a2({
    store: durableStore(this.ctx.storage),
    scheduler: this.scheduler,
    blob: {
      put: async (key, data, contentType) => { await this.env.FILES.put(key, data, { httpMetadata: { contentType } }) },
      get: async key => {
        const item = await this.env.FILES.get(key)
        return item && { data: item.body, contentType: item.httpMetadata?.contentType ?? 'application/octet-stream' }
      },
    },
  })
  team = board({
    backend: this.backend, basePath: '/api/board', url: this.env.BOARD_URL,
    authenticate: ({ credential }) => {
      if (!credential) return null
      if (credential === this.env.OWNER_TOKEN) return { id: 'private:user:owner', kind: 'person', handle: 'owner' }
      // Board's project principal format permits explicit channel grants.
      if (credential === this.env.AGENT_TOKEN) return { id: 'vercel:project:prj_boardagent:production', kind: 'deployment', handle: 'agent' }
      return null
    },
  })
  inspect = inspector({ board: this.team, basePath: '' })
  fetch(request: Request) {
    const path = new URL(request.url).pathname
    return path === '/api/board' || path.startsWith('/api/board/')
      ? this.team.fetch(request)
      : this.inspect(request)
  }
  alarm() { return this.scheduler.alarm() }
}
export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname
    if (path !== '/api/board' && !path.startsWith('/api/board/')) {
      if (new URL(request.url).origin !== new URL(env.BOARD_URL).origin) return new Response('Not found', { status: 404 })
      const expected = Buffer.from('Basic ' + btoa('owner:' + env.BROWSER_PASSWORD))
      const supplied = Buffer.from(request.headers.get('Authorization') ?? '')
      if (!env.BROWSER_PASSWORD || expected.length !== supplied.length || !timingSafeEqual(expected, supplied))
        return new Response('Sign in to your Board', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Private Board"', 'Cache-Control': 'no-store' } })
      if (path.endsWith('.js') && !path.startsWith('/board/')) return env.ASSETS.fetch(new Request(request.url))
      return env.BOARDS.get(env.BOARDS.idFromName('personal')).fetch(request)
    }
    // The stock CLI discovers the protocol on the mount root without credentials.
    const discovery = request.method === 'GET' && path.replace(/\/$/, '') === '/api/board'
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
    if (!discovery && (!bearer || (bearer !== env.OWNER_TOKEN && bearer !== env.AGENT_TOKEN)))
      return new Response('Unauthorized', { status: 401 })
    return env.BOARDS.get(env.BOARDS.idFromName('personal')).fetch(request)
  },
}
