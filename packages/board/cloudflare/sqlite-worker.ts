// Workers supply a Durable Object connection to the store.
export class DatabaseSync {
  constructor() { throw new Error('A Durable Object SQLite connection is required') }
}
