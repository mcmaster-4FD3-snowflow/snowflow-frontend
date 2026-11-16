const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    // node_modules and .git are ignored by ESLint's defaults.
    ignores: ['dist/*', '.expo/**', 'coverage/**'],
  },
  {
    files: ['__tests__/**', 'test-utils/**'],
    rules: {
      // `jest.mock` factories must load shared mocks lazily with `require()`.
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
]);
