import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const eslintConfig = [
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // Next 16 adds compiler diagnostics; retain visibility while migrating legacy components.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/refs': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      '.open-next/',
      '.wrangler/',
      '.wrangler.backup-*/',
      '.local/',
      'prototype-webflow/',
      'playwright-report/',
      'test-results/',
      'blob-report/',
      'playwright/',
      // Third-party PDF.js distributions and the generated homepage bundle. Lint the sources.
      'public/assets/pdf/pdf.min.mjs',
      'public/assets/pdf/pdf.worker.min.mjs',
      'public/assets/home/headlands/interactive.*.js',
      'src/payload-types.ts',
      'src/payload-generated-schema.ts',
    ],
  },
]

export default eslintConfig
