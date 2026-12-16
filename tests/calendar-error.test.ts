import { describe, it, expect } from 'vitest'

import '../src/tools/loader'
import { getTool } from '../src/tools/index'

describe('Calendar Tool Error Handling', () => {
  it('create_calendar_event returns actionable error when not authenticated', async () => {
    const tool = getTool('create_calendar_event')
    expect(tool).toBeDefined()

    const result = await tool!.execute({
      title: 'Kitsap Mental Health',
      start_time: '2026-09-01T12:00:00',
      end_time: '2026-09-01T13:00:00',
    })

    const parsed = JSON.parse(result)
    expect(parsed).toHaveProperty('error')

    // Error should be actionable — either credentials missing or token not found
    const msg = parsed.error as string
    expect(msg).toMatch(/Google Calendar OAuth/i)
    // Should mention the auth script to run
    expect(msg).toMatch(/auth-google/i)
  })

  it('list_calendar_events returns actionable error when not authenticated', async () => {
    const tool = getTool('list_calendar_events')
    expect(tool).toBeDefined()

    const result = await tool!.execute({})

    const parsed = JSON.parse(result)
    expect(parsed).toHaveProperty('error')
    expect(parsed.error).toMatch(/Google Calendar OAuth/i)
    expect(parsed.error).toMatch(/auth-google/i)
  })
})
