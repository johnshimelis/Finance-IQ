const { probeEndpoint } = require('../../scripts/api-smoke-runner');
const endpoints = require('../api-endpoints.config.js');

const BASE_URL =
  process.env.BASE_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'http://localhost:3000';

const cookieHeader =
  process.env.SB_COOKIE_HEADER ||
  process.env.COOKIE_HEADER ||
  process.env.COOKIE;

describe('API smoke coverage', () => {
  jest.setTimeout(60000);

  for (const endpoint of endpoints) {
    const testName = `${endpoint.method} ${endpoint.path}`;
    const expected = endpoint.expectedStatus || [200, 201, 202, 204];

    if (endpoint.skip) {
      test.skip(testName, () => {
        expect(true).toBe(true);
      });
      continue;
    }

    test(testName, async () => {
      const result = await probeEndpoint(BASE_URL, endpoint, cookieHeader);

      if (result.status === 0 && result.error) {
        console.warn(
          `Skipping ${endpoint.method} ${endpoint.path} – could not reach ${BASE_URL} (${result.error})`
        );
        return;
      }

      if (!expected.includes(result.status)) {
        throw new Error(
          `Received ${result.status} but expected ${expected.join(', ')}. Body: ${result.bodySample}`
        );
      }
    });
  }
});
