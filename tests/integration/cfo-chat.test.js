const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

describe('CFO Chat API', () => {
  it('POST /api/cfo-chat returns 401 when unauthenticated', async () => {
    const res = await axios.post(`${BASE_URL}/api/cfo-chat`, {}, { validateStatus: () => true });
    expect([401, 400]).toContain(res.status);
  });
});

