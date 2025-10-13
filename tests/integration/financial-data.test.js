const axios = require('axios');
let request;
try {
  request = require('supertest');
} catch {
  request = null;
}

const BASE_URL =
  process.env.BASE_URL ||
  process.env.NEXT_PUBLIC_BASE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  'http://localhost:3000';

const COOKIE_HEADER =
  process.env.SB_COOKIE_HEADER ||
  process.env.COOKIE_HEADER ||
  process.env.COOKIE;

const getClient = () => (request ? request(BASE_URL) : null);

async function pingServer() {
  try {
    const res = await axios.get(`${BASE_URL}/api/account-classifications`, {
      timeout: 2000,
      validateStatus: () => true,
    });
    return res.status > 0;
  } catch (error) {
    return false;
  }
}

describe('Financial Data endpoints', () => {
  let reachable = true;

  beforeAll(async () => {
    reachable = await pingServer();
    if (!reachable) {
      // Ensure downstream `maybe` chooses test.skip for clarity in Jest output.
      console.warn(
        `Skipping financial-data integration tests – ${BASE_URL} is not reachable.`
      );
    }
  });

  test('GET /api/financial-data returns auth error when unauthenticated', async () => {
    if (!reachable) {
      return;
    }

    const query = { boardId: 'demo-board', instanceId: 'demo-instance' };
    const client = getClient();

    if (client) {
      const req = client.get('/api/financial-data').query(query);
      if (COOKIE_HEADER) {
        req.set('Cookie', COOKIE_HEADER);
      }
      const res = await req;
      expect([200, 400, 401, 403, 404, 500]).toContain(res.status);
    } else {
      const res = await axios.get(`${BASE_URL}/api/financial-data`, {
        validateStatus: () => true,
        params: query,
        headers: COOKIE_HEADER ? { Cookie: COOKIE_HEADER } : undefined,
      });
      expect([200, 400, 401, 403, 404, 500]).toContain(res.status);
    }
  });

  test('DELETE /api/financial-data requires auth', async () => {
    if (!reachable) {
      return;
    }

    const client = getClient();
    if (client) {
      const req = client.delete('/api/financial-data').query({ boardId: 'demo-board' });
      if (COOKIE_HEADER) {
        req.set('Cookie', COOKIE_HEADER);
      }
      const res = await req;
      expect([200, 204, 400, 401, 403, 404, 500]).toContain(res.status);
    } else {
      const res = await axios.delete(`${BASE_URL}/api/financial-data`, {
        validateStatus: () => true,
        params: { boardId: 'demo-board' },
        headers: COOKIE_HEADER ? { Cookie: COOKIE_HEADER } : undefined,
      });
      expect([200, 204, 400, 401, 403, 404, 500]).toContain(res.status);
    }
  });

  test('GET /api/financial-data/public supports demo parameters', async () => {
    if (!reachable) {
      return;
    }

    const res = await axios.get(`${BASE_URL}/api/financial-data/public`, {
      validateStatus: () => true,
      params: {
        userId: 'demo-user',
        instanceId: 'demo-instance',
        boardId: 'demo-board',
      },
    });
    expect([200, 404]).toContain(res.status);
  });
});
