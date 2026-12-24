import cloudflare from '@cloudflare/oxlint-config'
import { defineConfig, type OxlintConfig } from 'oxlint'

/**
 * Cloudflare's preset under the house rules: whatever is written here wins over it. `docs/patterns/code-style.md` §13
 * says how a rule of the preset is added or left out.
 */

/** The preset's rules that are off here, each with the section it contradicts or the reason it does nothing for us. */
export const LEFT_OUT: Record<string, string> = {
  '@nkzw/no-instanceof': 'Contradicts §10, which narrows an error with `instanceof`.',
  '@typescript-eslint/array-type': 'Taste: `Array<T>` for `T[]`, in some three hundred files, with nothing gained.',
  'import/consistent-type-specifier-style': 'Contradicts §2, whose example is `import { cva, type VariantProps }`.',
  'import-x/no-namespace': 'Contradicts §4, which types props from `React.ComponentProps`.',
  'no-console': 'The command line and the scripts exist to print.',
  'no-promise-executor-return': 'Finds only tests that wait with `new Promise((resolve) => setTimeout(resolve))`.',
  'quality/no-array-filter-map': 'Saves one pass over lists too short to notice, and reads worse.',
  'quality/no-chained-type-assertions': 'Every one is at a seam with a library whose types are too wide.',
  'quality/no-conditional-empty-object-spread': 'Asks for `null` where we spread `{}`: the same object either way.',
  'quality/no-unknown-returns': 'Contradicts §11, which asks for `unknown` and then for narrowing it.',
  'quality/no-unsafe-dictionary-type': 'Contradicts §11: `Record<string, unknown>` is what unread JSON is.',
  'react/display-name': 'Contradicts §3: a component is a named function and has no `displayName`.',
  'typescript/no-non-null-assertion':
    'An index just checked is still possibly undefined to the compiler, and `!` says so.',
  'unicorn/consistent-function-scoping': 'A helper stays beside the one test or function that uses it.',
  'unicorn/numeric-separators-style': 'Splits a byte pattern such as `0xfeff` in the middle.'
}

const config: OxlintConfig = defineConfig({
  extends: [cloudflare],
  options: { typeAware: true, typeCheck: false },
  plugins: ['import', 'jsx-a11y', 'nextjs', 'oxc', 'promise', 'react', 'typescript', 'unicorn', 'vitest'],
  jsPlugins: ['eslint-plugin-simple-import-sort', 'eslint-plugin-turbo', './lint/altshelf-style.mjs'],
  categories: {
    correctness: 'warn',
    suspicious: 'warn',
    perf: 'warn'
  },
  env: {
    browser: true,
    node: true,
    es2026: true
  },
  rules: {
    'altshelf-style/next-image-sizes': 'error',
    'altshelf-style/no-index-files': 'error',
    'altshelf-style/no-inline-object-type': 'error',
    'altshelf-style/no-lucide': 'error',
    'altshelf-style/no-object-destructuring': 'error',
    'altshelf-style/no-radix': 'error',
    curly: ['error', 'all'],
    eqeqeq: [
      'warn',
      'always',
      {
        null: 'ignore'
      }
    ],
    'import/first': 'error',
    'import/newline-after-import': 'error',
    'import/no-duplicates': 'error',
    'import/no-dynamic-require': 'warn',
    'import/no-unassigned-import': 'off',
    'no-array-constructor': 'error',
    'no-await-in-loop': 'off',
    'no-debugger': 'error',
    'no-empty-pattern': 'error',
    'no-underscore-dangle': 'off',
    'no-unused-expressions': 'error',
    'no-unused-vars': [
      'warn',
      {
        vars: 'all',
        varsIgnorePattern: '^_',
        args: 'after-used',
        argsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        ignoreRestSiblings: true
      }
    ],
    'no-var': 'error',
    'oxc/no-barrel-file': [
      'error',
      {
        threshold: 0
      }
    ],
    'prefer-const': 'error',
    'react/jsx-curly-brace-presence': [
      'error',
      {
        props: 'never',
        children: 'never'
      }
    ],
    'react/jsx-key': 'error',
    'react/jsx-no-comment-textnodes': 'error',
    'react/jsx-no-duplicate-props': 'error',
    'react/jsx-no-target-blank': 'error',
    'react/jsx-no-undef': 'error',
    'react/no-children-prop': 'error',
    'react/no-danger-with-children': 'error',
    'react/no-direct-mutation-state': 'error',
    'react/no-find-dom-node': 'error',
    'react/no-is-mounted': 'error',
    'react/no-render-return-value': 'error',
    'react/no-string-refs': 'error',
    'react/react-in-jsx-scope': 'off',
    'react/rules-of-hooks': 'error',
    'require-await': 'warn',
    'simple-import-sort/exports': 'error',
    'simple-import-sort/imports': [
      'error',
      {
        groups: [
          [
            '^react',
            '^next',
            '^(?!@\\/)@?\\w',
            '^@altshelf(/.*|$)',
            '^@/(.*)$',
            '^\\.\\.(?!/?$)',
            '^\\.\\./?$',
            '^\\./(?=.*/)(?!/?$)',
            '^\\.(?!/?$)',
            '^\\./?$',
            '^\\u0000'
          ]
        ]
      }
    ],
    'turbo/no-undeclared-env-vars': 'warn',
    'typescript/consistent-type-imports': [
      'error',
      {
        disallowTypeAnnotations: false
      }
    ],
    'typescript/no-duplicate-enum-values': 'error',
    'typescript/no-empty-object-type': 'warn',
    'typescript/no-extra-non-null-assertion': 'error',
    'typescript/no-misused-new': 'error',
    'typescript/no-namespace': 'error',
    'typescript/no-non-null-asserted-optional-chain': 'error',
    'typescript/no-require-imports': 'error',
    'typescript/no-this-alias': 'error',
    'typescript/no-unnecessary-type-constraint': 'error',
    'typescript/no-unsafe-declaration-merging': 'error',
    'typescript/no-unsafe-function-type': 'error',
    'typescript/no-wrapper-object-types': 'error',
    'typescript/prefer-as-const': 'error',
    'typescript/prefer-namespace-keyword': 'error',
    'typescript/triple-slash-reference': 'error',
    'unicorn/no-instanceof-builtins': 'off',
    'unicorn/require-module-specifiers': 'off',
    'unicorn/require-post-message-target-origin': 'off',
    'vitest/valid-expect': 'off',
    'vitest/require-to-throw-message': 'off',
    // Its escapes are the point of an expression that finds what nobody sees.
    'no-misleading-character-class': ['error', { allowEscape: true }],
    // A form is sent by a function that returns a promise, which React leaves alone.
    'typescript/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
    // Worth seeing and not worth failing on: most assertions are in tests, a name is spread to count its characters, and
    // two components answer a navigation with a state.
    'react/set-state-in-effect': 'warn',
    'typescript/no-misused-spread': 'warn',
    'typescript/no-unsafe-type-assertion': 'warn',
    // Warnings until what they find is fixed.
    'no-control-regex': 'warn',
    'no-useless-assignment': 'warn',
    'react/button-has-type': 'warn',
    'typescript/no-import-type-side-effects': 'warn',
    'typescript/require-array-sort-compare': 'warn',
    'typescript/unbound-method': 'warn',
    'unicorn/no-useless-spread': 'warn',
    'unicorn/prefer-at': 'warn',
    'unicorn/prefer-import-meta-properties': 'warn',
    'unicorn/prefer-set-has': 'warn',
    'unicorn/prefer-string-raw': 'warn',
    'unicorn/prefer-string-replace-all': 'warn',
    'unicorn/prefer-structured-clone': 'warn',
    'unicorn/text-encoding-identifier-case': 'warn',
    ...Object.fromEntries(Object.keys(LEFT_OUT).map((rule) => [rule, 'off' as const]))
  },
  overrides: [
    {
      files: ['**/*.ts', '**/*.tsx', '**/*.mts', '**/*.cts'],
      rules: {
        'no-var': 'error',
        'prefer-const': 'error',
        'prefer-rest-params': 'error',
        'prefer-spread': 'error'
      }
    },
    {
      files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
      plugins: ['nextjs'],
      rules: {
        'nextjs/google-font-display': 'warn',
        'nextjs/google-font-preconnect': 'warn',
        'nextjs/next-script-for-ga': 'warn',
        'nextjs/no-async-client-component': 'warn',
        'nextjs/no-before-interactive-script-outside-document': 'warn',
        'nextjs/no-css-tags': 'warn',
        'nextjs/no-head-element': 'warn',
        'nextjs/no-html-link-for-pages': 'off',
        'nextjs/no-img-element': 'off',
        'nextjs/no-page-custom-font': 'warn',
        'nextjs/no-styled-jsx-in-document': 'warn',
        'nextjs/no-sync-scripts': 'error',
        'nextjs/no-title-in-document-head': 'warn',
        'nextjs/no-typos': 'warn',
        'nextjs/no-unwanted-polyfillio': 'warn',
        'nextjs/inline-script-id': 'error',
        'nextjs/no-assign-module-variable': 'error',
        'nextjs/no-document-import-in-page': 'error',
        'nextjs/no-duplicate-head': 'error',
        'nextjs/no-head-import-in-document': 'error',
        'nextjs/no-script-component-in-head': 'error'
      }
    },
    {
      files: ['**/__e2e-tests__/**', '**/e2e/**', '**/*.stories.*'],
      rules: {
        'no-empty-pattern': 'off',
        'react/rules-of-hooks': 'off'
      }
    },
    {
      files: ['packages/ui/src/components/*.tsx'],
      rules: {
        'altshelf-style/no-inline-object-type': 'off',
        'altshelf-style/no-object-destructuring': 'off'
      }
    },
    {
      files: [
        'packages/ui/src/components/icon.tsx',
        'packages/ui/src/components/responsive-alert-dialog.tsx',
        'packages/ui/src/components/responsive-dialog.tsx',
        'packages/ui/src/components/responsive-popover-content.tsx',
        'packages/ui/src/components/responsive-popover.tsx'
      ],
      rules: {
        'altshelf-style/no-inline-object-type': 'error',
        'altshelf-style/no-object-destructuring': 'error'
      }
    },
    {
      // A warning until what it finds is fixed. The preset sets it for these files, and only an override answers that.
      files: ['**/*.{ts,tsx,mts,cts}'],
      rules: { 'typescript/no-floating-promises': 'warn' }
    },
    {
      // The preset lets a test use an untyped value, such as a mock's calls or a parsed file. These two are the rest of it.
      files: ['**/*.{test,spec}.{ts,tsx}', '**/__tests__/**/*.{ts,tsx}'],
      rules: { 'typescript/no-unsafe-call': 'off', 'typescript/no-unsafe-return': 'off' }
    },
    {
      // Next reads the matcher as text while it builds, and does not know a tagged template.
      files: ['apps/web/proxy.ts'],
      rules: { 'unicorn/prefer-string-raw': 'off' }
    },
    {
      // The list is also a list of categories, and says so in its type.
      files: ['apps/web/modules/hub/categories.ts'],
      rules: { 'unicorn/prefer-set-has': 'off' }
    },
    {
      // Compiled by `cn build`.
      files: ['packages/ui/src/lib/cn-tables.ts'],
      rules: { 'typescript/no-unsafe-assignment': 'off', 'unicorn/prefer-string-raw': 'off' }
    },
    {
      // It gives jsdom the methods it lacks, and never calls one.
      files: ['tooling/vitest/setup-jsdom.ts'],
      rules: { 'typescript/unbound-method': 'off' }
    }
  ],
  ignorePatterns: [
    '**/*.config.{js,mjs,ts,mts}',
    '**/.next/**',
    '**/build/**',
    '**/coverage/**',
    '**/dist/**',
    '**/next-env.d.ts',
    '**/node_modules/**',
    '**/out/**',
    '**/playwright-report/**',
    '**/public/**',
    '**/storybook-static/**',
    '**/test-artifacts/**',
    '**/test-results/**',
    'lint-staged.config.mjs',
    'lint/__tests__/fixtures/**',
    'pnpm-lock.yaml'
  ]
})

export default config
