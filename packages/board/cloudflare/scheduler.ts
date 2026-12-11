import { deliverSchedulerAppend, deliverSchedulerClear, type SchedulerTask, type DrainableServer } from 'experimental-a2/server'

export function durableScheduler(storage: DurableObjectStorage) {
  const sql = storage.sql
  sql.exec('create table if not exists timer (id text primary key, due integer, task text)')
  let servers: readonly DrainableServer[] = []
  async function arm() {
    const next = sql.exec('select min(due) as due from timer').one().due
    if (typeof next === 'number') await storage.setAlarm(next)
  }
  return {
    async schedule(task: SchedulerTask) {
      const id = task.kind === 'drain' ? JSON.stringify([task.contract, task.sessionId, task.dueAt]) : task.id
      sql.exec('insert or ignore into timer values (?, ?, ?)', id, task.dueAt, JSON.stringify(task))
      await arm()
    },
    handler(...mounted: DrainableServer[]) {
      servers = mounted
      return async () => new Response(null, { status: 204 })
    },
    async alarm() {
      for (const row of sql.exec('select * from timer where due <= ? order by due limit 32', Date.now()).toArray()) {
        const task = JSON.parse(String(row.task)) as SchedulerTask
        const server = servers.find(s => s.contract.name === task.contract)
        if (!server) throw new Error('Unknown scheduled contract')
        if (task.kind === 'drain') await server.drain(task.sessionId)
        else if (task.kind === 'append') await deliverSchedulerAppend(server, task)
        else await deliverSchedulerClear(server, task)
        sql.exec('delete from timer where id = ?', row.id)
      }
      await arm()
    },
  }
}
