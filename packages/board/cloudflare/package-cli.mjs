// Run after the workspace build. Stage a standalone, fork-branded npm archive.
import { mkdtemp, cp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const output = resolve(process.argv[2] || '.')
const version = process.argv[3]
if (!/^\d+\.\d+\.\d+$/.test(version || '')) throw new Error('Expected output directory and release version')
const stage = await mkdtemp(join(tmpdir(), 'agentboard-package-'))
try {
  const source = JSON.parse(await readFile(new URL('../package.json', import.meta.url)))
  await cp(new URL('../dist/', import.meta.url), join(stage, 'dist'), { recursive: true })
  await cp(new URL('../../../LICENSE', import.meta.url), join(stage, 'LICENSE'))
  await writeFile(join(stage, 'package.json'), JSON.stringify({
    name: 'agentboard-cloudflare-cli', version, license: source.license,
    repository: 'github:barryking/board-cloudflare', type: 'module',
    bin: { agentboard: './dist/agentboard.mjs' }, engines: source.engines,
    dependencies: source.dependencies,
  }, null, 2))
  execFileSync('npm', ['pack', '--ignore-scripts', '--pack-destination', output], { cwd: stage, stdio: 'inherit' })
} finally {
  await rm(stage, { recursive: true, force: true })
}
