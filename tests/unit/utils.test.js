// Placeholder unit tests; expand with real utils when available.

describe('Utils sanity', () => {
  it('BASE_URL default is set for tests', () => {
    const base = process.env.BASE_URL || 'http://localhost:3000'
    expect(base.startsWith('http')).toBe(true)
  })
})

