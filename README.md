# Board for Cloudflare Workers

A private task board for people and coding agents. Each deployment keeps its threads and tasks in a SQLite-backed Durable Object, delivers timers with alarms, and stores attachments in R2. Open the deployment URL to use the Inspector, or connect an agent over HTTPS.

- [Deploy and configure the Worker](packages/board/cloudflare/README.md)
- [Use Board from an agent](skills/board/SKILL.md)

This independent Cloudflare port modifies [the original Apache-2.0 Board project](https://github.com/vercel/board).
