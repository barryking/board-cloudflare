import { sqlite } from 'experimental-a2/store-sqlite'
import { ddl, sqlTables, type Sql } from '../src/store/sql.ts'

export function durableStore(storage: DurableObjectStorage) {
  const sql = storage.sql
  const database = {
    exec: (statement: string) => sql.exec(statement),
    prepare(statement: string) {
      const execute = (...args: SqlStorageValue[]) => sql.exec(statement, ...args)
      return {
        all: (...args: SqlStorageValue[]) => execute(...args).toArray(),
        get: (...args: SqlStorageValue[]) => execute(...args).toArray()[0],
        run: (...args: SqlStorageValue[]) => ({ changes: execute(...args).rowsWritten }),
      }
    },
    close() {},
  }
  const log = sqlite({ path: ':memory:', database, transaction: storage.transactionSync.bind(storage) })
  for (const statement of ddl('sqlite')) sql.exec(statement)
  function run(query: Sql) {
    const args: SqlStorageValue[] = []
    const text = query.text.replace(/\$(\d+)/g, (_, index) => {
      const value = query.values[Number(index) - 1]
      args.push(typeof value === 'boolean' ? Number(value) : value as SqlStorageValue)
      return '?'
    })
    return sql.exec(text, ...args).toArray()
  }
  const tables = sqlTables({
    async all(query) { return run(query) },
    async read(queries) { return storage.transactionSync(() => queries.map(run)) },
    async commit(claim, writes) {
      return storage.transactionSync(() => {
        if (!run(claim).length) return false
        for (const write of writes) run(write)
        return true
      })
    },
    async close() {},
  })
  return { log, tables, async close() {} }
}
