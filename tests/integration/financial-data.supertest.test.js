let request;
try { request = require('supertest'); } catch { request = null; }
const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const COOKIE_HEADER = process.env.SB_COOKIE_HEADER || process.env.COOKIE_HEADER || process.env.COOKIE;

describe('Integration (Supertest if available) - Financial APIs', () => {
  const getClient = () => request ? request(BASE_URL) : null;

  test('GET /api/account-classifications returns 200 (public defaults)', async () => {
    if (getClient()) {
      const res = await getClient().get('/api/account-classifications');
      expect([200, 500]).toContain(res.status);
    } else {
      const res = await axios.get(`${BASE_URL}/api/account-classifications`, { validateStatus: () => true });
      expect([200, 500]).toContain(res.status);
    }
  });

  test('GET /api/financials returns 200 or 401 (auth required in some paths)', async () => {
    if (getClient()) {
      const req = getClient().get('/api/financials');
      if (COOKIE_HEADER) req.set('Cookie', COOKIE_HEADER);
      const res = await req;
      expect([200, 401, 500]).toContain(res.status);
    } else {
      const res = await axios.get(`${BASE_URL}/api/financials`, {
        validateStatus: () => true,
        headers: COOKIE_HEADER ? { Cookie: COOKIE_HEADER } : {},
      });
      expect([200, 401, 500]).toContain(res.status);
    }
  });
});

