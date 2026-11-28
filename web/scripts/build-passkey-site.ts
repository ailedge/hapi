import { cp, mkdir, rm } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { PASSKEY_HUB_PAGE } from '@hapi/protocol/passkey'

// Independent output: never deploy the marketing app/scripts to this origin.
const hub = process.argv.includes('--hub')
const outdir = hub
    ? resolve(import.meta.dir, '../public', dirname(PASSKEY_HUB_PAGE.slice(1)))
    : resolve(import.meta.dir, '../../website/dist/auth')
const source = resolve(import.meta.dir, '../passkey-site')
await rm(outdir, { recursive: true, force: true })
await mkdir(outdir, { recursive: true })
if (hub) {
    // Keep the official native app associations exclusive to the shared RP.
    for (const file of ['index.html', 'style.css']) await cp(resolve(source, file), resolve(outdir, file))
} else {
    await cp(source, outdir, { recursive: true })
}
const result = await Bun.build({
    entrypoints: [resolve(import.meta.dir, '../src/passkey-site/main.ts')],
    outdir, target: 'browser', minify: true, naming: 'main.js'
})
if (!result.success) throw new AggregateError(result.logs, 'Passkey site build failed')
console.log(`Static passkey site: ${outdir}`)
