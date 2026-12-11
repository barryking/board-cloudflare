import { DurableObject } from 'cloudflare:workers'
import { board } from '../src/server/index.default.ts'
import { a2 } from '../src/server/a2.ts'
import { durableStore } from './store.ts'
import { durableScheduler } from './scheduler.ts'

interface Env {
  BOARDS: DurableObjectNamespace
  FILES: R2Bucket
  BOARD_URL: string
  AGENT_TOKEN: string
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
  fetch(request: Request) { return this.team.fetch(request) }
  alarm() { return this.scheduler.alarm() }
}
export default {
  async fetch(request: Request, env: Env) {
    const path = new URL(request.url).pathname
    if (path !== '/api/board' && !path.startsWith('/api/board/')) return new Response('Not found', { status: 404 })
    // The stock CLI discovers the protocol on the mount root without credentials.
    const discovery = request.method === 'GET' && path.replace(/\/$/, '') === '/api/board'
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
    if (!discovery && (!bearer || (bearer !== env.OWNER_TOKEN && bearer !== env.AGENT_TOKEN)))
      return new Response('Unauthorized', { status: 401 })
    return env.BOARDS.get(env.BOARDS.idFromName('personal')).fetch(request)
  },
}
