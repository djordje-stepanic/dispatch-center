// @ts-check
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import compat from 'eslint-plugin-compat';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist', '**/coverage', '**/node_modules'] },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: {
        projectService: { allowDefaultProject: ['*.js', '*.cjs'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // Rules of hooks plus the React Compiler rules (purity, refs, immutability...).
  reactHooks.configs.flat.recommended,

  // Accessibility rules for JSX. The original jsx-a11y plugin has no ESLint 10 release,
  // so we use the maintained eslint-community fork.
  jsxA11y.configs.recommended,

  // Flags browser APIs that the browsers in package.json "browserslist" don't have (e.g. iOS 16.4).
  { ...compat.configs['flat/recommended'], files: ['apps/*/src/**', 'packages/*/src/**'] },

  {
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // A scrollable region must be focusable, or keyboard users can't scroll it (WCAG 2.1.1).
      'jsx-a11y-x/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'region'] }],
    },
  },

  // Blank lines between the steps of a function, so it reads in paragraphs: the values it
  // needs, then each block, then what it returns. Prettier keeps blank lines but doesn't add them.
  {
    plugins: { '@stylistic': stylistic },
    rules: {
      '@stylistic/padding-line-between-statements': [
        'error',
        { blankLine: 'always', prev: ['const', 'let'], next: '*' },
        { blankLine: 'any', prev: ['const', 'let'], next: ['const', 'let'] },
        { blankLine: 'always', prev: '*', next: ['multiline-block-like', 'return'] },
        { blankLine: 'always', prev: 'multiline-block-like', next: '*' },
        { blankLine: 'any', prev: ['case', 'default'], next: ['case', 'default'] },
      ],
    },
  },

  // Config files are plain JS run by Node: no type-aware rules there.
  {
    files: ['**/*.js', '**/*.cjs'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
  },
);
