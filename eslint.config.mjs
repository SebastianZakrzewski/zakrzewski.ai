import next from '@next/eslint-plugin-next'
import ts from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
export default defineConfig([
  ...ts.configs.recommended,
  next.configs['core-web-vitals'],
  globalIgnores([
    '.next/**',
    'next-env.d.ts',
    'src/features/content/generated/**',
    'src/design/**',
    'playwright-report/**',
    'test-results/**',
  ]),
])
