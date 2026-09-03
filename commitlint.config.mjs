export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'web',
        'ui',
        'core',
        'db',
        'indexer',
        'registry',
        'cli',
        'constants',
        'stix',
        'docs',
        'ci',
        'lint',
        'deps',
        'release',
        'repo'
      ]
    ],
    'body-max-line-length': [0]
  }
}
