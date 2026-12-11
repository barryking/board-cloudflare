#!/usr/bin/env node
import { main } from './main.ts'

const args = process.argv.slice(2)
const help = args.length === 0 || args.some(arg => ['help', '--help', '-h', '--version', '-v'].includes(arg))
if (!help && (!process.env.BOARD_URL || !process.env.BOARD_TOKEN)) {
  console.error('Set BOARD_URL and BOARD_TOKEN for your Cloudflare Board.')
  process.exitCode = 1
} else {
  process.exitCode = await main(args, { name: 'agentboard', commands: {} })
}
