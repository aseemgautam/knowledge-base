const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'e2e',
  globalSetup: require.resolve('./e2e/global.setup.js'),
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:8191',
    trace: 'retain-on-failure',
    screenshot: process.env.E2E_EVIDENCE ? 'on' : 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.js/ },
    {
      name: 'ui',
      testDir: 'e2e/ui',
      use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/owner.json' },
      dependencies: ['setup'],
    },
    // No browser: these tests send requests straight to PocketBase.
    { name: 'api', testDir: 'e2e/api', dependencies: ['setup'] },
  ],
});