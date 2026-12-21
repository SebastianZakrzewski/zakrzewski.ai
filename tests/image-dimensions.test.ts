import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  readImageDimensionsFromBuffer,
  readImageDimensionsFromFile,
} from '../src/features/content/image-dimensions.ts'

describe('wymiary obrazu portretu', () => {
  it('odczytuje WebP VP8 portretu wyświetlanego jako 1200×1500', () => {
    const path = join(process.cwd(), 'public/images/sebastian-portrait.webp')
    expect(readImageDimensionsFromFile(path)).toEqual({
      width: 1200,
      height: 1500,
      kind: 'webp',
    })
  })

  it('odrzuca uszkodzony nagłówek VP8', () => {
    const buffer = readFileSync(join(process.cwd(), 'public/images/sebastian-portrait.webp'))
    const broken = Buffer.from(buffer)
    broken[23] = 0
    expect(readImageDimensionsFromBuffer(broken)).toBeUndefined()
  })
})
