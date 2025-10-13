/**
 * Minimal Jest config focusing on integration tests using axios.
 * Keeps transforms off to avoid TypeScript transpilation.
 */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/jest.setup.js'],
  testTimeout: 30000,
  verbose: true,
};

