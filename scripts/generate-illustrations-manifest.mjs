import { join } from 'node:path'
import { generateAssetManifest, writeAssetManifest } from './recovery/asset-manifest.mjs'

const outPath = process.argv[2] ?? join(process.cwd(), 'ops', 'illustrations-manifest.sha256.json')

const manifest = await generateAssetManifest(process.cwd())
writeAssetManifest(manifest, outPath)
console.log(`Zapisano wykaz ilustracji (${Object.keys(manifest.files).length} plików): ${outPath}`)
