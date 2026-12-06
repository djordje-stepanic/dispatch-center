// Architecture rules, checked in CI. The point: the library stays independent,
// and inside the app, dependencies only point "down" (app -> features -> common).
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular imports make code hard to reason about and to split.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'ui-is-independent',
      severity: 'error',
      comment: 'The component library must not know about the demo app.',
      from: { path: '^packages/ui' },
      to: { path: '^apps/' },
    },
    {
      name: 'ui-has-no-app-state',
      severity: 'error',
      comment:
        'The library gets data, texts and callbacks through props. State and i18n libraries belong to the app.',
      from: { path: '^packages/ui' },
      to: { path: 'node_modules/.*(mobx|i18next)' },
    },
    {
      name: 'common-does-not-know-features',
      severity: 'error',
      comment: 'Shared code must not depend on a feature or on the app shell.',
      from: { path: '^apps/demo/src/common' },
      to: { path: '^apps/demo/src/(features|app)/' },
    },
    {
      name: 'features-do-not-know-app',
      severity: 'error',
      comment: 'Features are composed by the app, not the other way around.',
      from: { path: '^apps/demo/src/features' },
      to: { path: '^apps/demo/src/app/' },
    },
    {
      name: 'no-cross-feature-imports',
      severity: 'error',
      comment: 'Features stay independent. Shared code goes to common, wiring goes to the app.',
      from: { path: '^apps/demo/src/features/([^/]+)/' },
      to: { path: '^apps/demo/src/features/', pathNot: '^apps/demo/src/features/$1/' },
    },
    {
      name: 'features-through-index',
      severity: 'error',
      comment: "Outside a feature, import only its index.ts, so the feature's insides can change.",
      from: { pathNot: '^apps/demo/src/features/' },
      to: {
        path: '^apps/demo/src/features/[^/]+/.+',
        pathNot: '^apps/demo/src/features/[^/]+/index[.]ts$',
      },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Build output is not source.
    exclude: { path: '(^|/)dist/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};
