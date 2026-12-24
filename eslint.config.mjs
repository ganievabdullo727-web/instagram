import js from '@eslint/js'
import ts from 'typescript-eslint'
import next from 'eslint-config-next/core-web-vitals'
import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'
export default defineConfig(
  globalIgnores([
    '.github/modernize/.runtime/**',
    '**/.next/**',
    '**/dist/**',
    '**/next-env.d.ts',
    'apps/backend/src/generated/**',
    'test-results/**',
    'playwright-report/**',
    '**/coverage/**',
  ]),
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  { files: ['**/*.ts', '**/*.tsx'], extends: [...ts.configs.recommended] },
  {
    files: ['apps/frontend/**/*.tsx'],
    extends: [...next.filter((c) => !c.ignores)],
    settings: { next: { rootDir: 'apps/frontend/' } },
  },
)
