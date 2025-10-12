const axios = require('axios')

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000'

describe('Security basics', () => {
  it('Errors do not leak server internals on /api/financial-data (missing params)', async () => {
    const res = await axios.get(`${BASE_URL}/api/financial-data`, { validateStatus: () => true })
    expect([400, 401]).toContain(res.status)
    const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data)
    expect(text).not.toMatch(/stack|evalmachine|process\.env|password|secret/i)
  })

  it('Public endpoint responds without auth and without sensitive headers', async () => {
    const res = await axios.get(`${BASE_URL}/api/account-classifications`, { validateStatus: () => true })
    expect([200, 500]).toContain(res.status)
    const headers = Object.keys(res.headers || {}).join('\n')
    expect(headers).not.toMatch(/authorization/i)
  })
})

