import { describe, it, expect } from 'vitest'
import { formatToolResult } from '../src/core/tool-formatter'

describe('formatToolResult', () => {
  it('formats save_memory results', () => {
    const result = formatToolResult('save_memory', JSON.stringify({
      status: 'saved', id: 42, content: 'User name is Alex', category: 'fact',
    }))
    expect(result).toContain('✅')
    expect(result).toContain('ID: 42')
    expect(result).toContain('fact')
  })

  it('formats search_memory results with multiple items', () => {
    const result = formatToolResult('search_memory', JSON.stringify({
      results: [
        { id: 1, content: 'Remembers pizza preference', category: 'preference', created_at: '2026-01-01' },
        { id: 2, content: 'Favorite color is blue', category: 'fact', created_at: '2026-01-02' },
      ],
      count: 2,
    }))
    expect(result).toContain('2 matching')
    expect(result).toContain('Remembers pizza preference')
    expect(result).toContain('Favorite color is blue')
  })

  it('formats search_memory with zero results', () => {
    const result = formatToolResult('search_memory', JSON.stringify({
      results: [], count: 0,
    }))
    expect(result).toContain('No memories found')
  })

  it('formats list_directory results', () => {
    const result = formatToolResult('list_directory', JSON.stringify({
      path: '/home/user', count: 3,
      items: [
        { name: 'docs', type: 'directory' },
        { name: 'readme.md', type: 'file', size: 1024 },
        { name: 'app.js', type: 'file', size: 2048 },
      ],
    }))
    expect(result).toContain('📂')
    expect(result).toContain('docs/')
    expect(result).toContain('readme.md')
  })

  it('formats create_calendar_event success', () => {
    const result = formatToolResult('create_calendar_event', JSON.stringify({
      status: 'created', eventId: 'abc123',
      summary: 'Kitsap Mental Health', start: '2026-09-01T12:00:00',
      htmlLink: 'https://calendar.google.com/event?eid=abc123',
    }))
    expect(result).toContain('✅')
    expect(result).toContain('Kitsap Mental Health')
    expect(result).toContain('https://calendar.google.com')
  })

  it('formats create_calendar_event error', () => {
    const result = formatToolResult('create_calendar_event', JSON.stringify({
      error: 'Google Calendar OAuth token not found. Run: npm run auth-google',
    }))
    expect(result).toContain('Error:')
    expect(result).toContain('auth-google')
  })

  it('formats generate_image success', () => {
    const result = formatToolResult('generate_image', JSON.stringify({
      status: 'success', path: '/app/data/generated/img_123.png',
      bytes: 950000, filename: 'img_123.png',
    }))
    expect(result).toContain('🎨')
    expect(result).toContain('/app/data/generated/img_123.png')
  })

  it('formats get_current_time', () => {
    const result = formatToolResult('get_current_time', JSON.stringify({
      date: 'Tuesday, August 26, 2026', time: '10:30:00 PM', timezone: 'PDT',
      iso: '2026-08-27T05:30:00.000Z', timestamp: 1724000000,
    }))
    expect(result).toContain('⏰')
    expect(result).toContain('August 26, 2026')
    expect(result).toContain('PDT')
  })

  it('returns raw result for unknown tools', () => {
    const raw = JSON.stringify({ custom: 'data' })
    const result = formatToolResult('unknown_tool', raw)
    expect(result).toBe(raw)
  })

  it('returns raw result for non-JSON strings', () => {
    const result = formatToolResult('run_shell', 'Command output: hello world')
    expect(result).toBe('Command output: hello world')
  })

  it('formats list_calendar_events empty', () => {
    const result = formatToolResult('list_calendar_events', JSON.stringify({
      events: [], count: 0, message: 'No upcoming events found.',
    }))
    expect(result).toContain('No upcoming events found')
  })

  it('formats list_calendar_events with events', () => {
    const result = formatToolResult('list_calendar_events', JSON.stringify({
      events: [
        { summary: 'Team Meeting', start: '2026-08-27T10:00:00', location: 'Zoom' },
        { summary: 'Lunch', start: '2026-08-28T12:00:00', location: null },
      ],
      count: 2,
    }))
    expect(result).toContain('2 upcoming')
    expect(result).toContain('Team Meeting')
    expect(result).toContain('Lunch')
  })
})
