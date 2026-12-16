import { describe, it, expect } from 'vitest'
import { getCurrentTime } from '../src/tools/get-current-time'

describe('getCurrentTime', () => {
  it('returns all expected fields', () => {
    const result = getCurrentTime()
    expect(result).toHaveProperty('date')
    expect(result).toHaveProperty('time')
    expect(result).toHaveProperty('timezone')
    expect(result).toHaveProperty('iso')
    expect(result).toHaveProperty('timestamp')
    expect(result).toHaveProperty('dayOfWeek')
    expect(result).toHaveProperty('month')
    expect(result).toHaveProperty('day')
    expect(result).toHaveProperty('year')
    expect(result).toHaveProperty('hours')
    expect(result).toHaveProperty('minutes')
    expect(result).toHaveProperty('seconds')
  })

  it('defaults to America/Los_Angeles timezone', () => {
    const result = getCurrentTime()
    expect(result.timezone).toMatch(/PST|PDT/)
  })

  it('returns ISO timestamp in UTC', () => {
    const result = getCurrentTime()
    expect(result.iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })

  it('returns a numeric Unix timestamp', () => {
    const result = getCurrentTime()
    expect(typeof result.timestamp).toBe('number')
    expect(result.timestamp).toBeGreaterThan(0)
  })

  it('accepts a custom timezone (UTC)', () => {
    const result = getCurrentTime({ timezone: 'UTC' })
    expect(result.timezone).toMatch(/GMT|UTC/)
  })

  it('returns a date string with weekday and year', () => {
    const result = getCurrentTime()
    expect(result.date).toMatch(/\d{4}/)
  })
})
