const axios = require('axios');
const { z } = require('zod');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Define a minimal response contract for /api/financials
const FinancialsResponse = z.object({
  success: z.boolean().optional(),
  data: z.any().optional(),
  source: z.string().optional(),
});

describe('Contract - /api/financials', () => {
  it('conforms to expected shape (loosely)', async () => {
    const res = await axios.get(`${BASE_URL}/api/financials`, { validateStatus: () => true });
    // Accept 200 (preferred) or 401 (protected). Only validate body if 200.
    expect([200, 401]).toContain(res.status);
    if (res.status === 200) {
      const parsed = FinancialsResponse.safeParse(res.data);
      expect(parsed.success).toBe(true);
    }
  });
});

