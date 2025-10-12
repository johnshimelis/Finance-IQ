const axios = require('axios');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

const shouldRunPerf = process.env.PERF === '1';

(shouldRunPerf ? describe : describe.skip)('Performance - /api/financials (lightweight)', () => {
  it('handles 5 sequential requests under ~2s each', async () => {
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const t0 = Date.now();
      const res = await axios.get(`${BASE_URL}/api/financials`, { validateStatus: () => true });
      const dt = Date.now() - t0;
      samples.push({ status: res.status, ms: dt });
    }
    // Make sure most requests respond and are reasonably fast in dev mode
    const ok = samples.filter(s => s.status === 200 || s.status === 401).length >= 4;
    expect(ok).toBe(true);
    const slow = samples.filter(s => s.ms > 2000).length;
    expect(slow).toBeLessThanOrEqual(1);
  });
});

