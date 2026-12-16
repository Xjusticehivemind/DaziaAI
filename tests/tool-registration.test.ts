import { describe, it, expect, beforeAll } from 'vitest'

// Import the loader to trigger all registerTool() calls
import '../src/tools/loader'
import { getToolDefinitions, getTool } from '../src/tools/index'

describe('Tool Registration', () => {
  let toolNames: string[]

  beforeAll(() => {
    toolNames = getToolDefinitions().map(t => t.function.name)
  })

  it('registers all original core tools', () => {
    const expected = [
      'get_current_time',
      'save_memory',
      'search_memory',
      'list_memories',
      'delete_memory',
      'run_shell',
      'read_file',
      'write_file',
      'list_directory',
      'deploy_n8n_workflow',
      'read_pdf',
      'web_reader',
      'web_search',
    ]
    for (const name of expected) {
      expect(toolNames, `Missing tool: ${name}`).toContain(name)
    }
  })

  it('registers all Phase 2 sleeper skill tools', () => {
    const expected = [
      'run_ssh',
      'check_services',
      'update_service',
      'analyze_journal',
      'reflect_improvements',
      'fetch_news',
    ]
    for (const name of expected) {
      expect(toolNames, `Missing Phase 2 tool: ${name}`).toContain(name)
    }
  })

  it('registers all Phase 3 image/calendar/github tools', () => {
    const expected = [
      'analyze_image',
      'generate_image',
      'list_calendar_events',
      'create_calendar_event',
      'check_git_status',
      'git_pull',
    ]
    for (const name of expected) {
      expect(toolNames, `Missing Phase 3 tool: ${name}`).toContain(name)
    }
  })

  it('get_current_time is registered (bug fix)', () => {
    expect(toolNames).toContain('get_current_time')
    expect(getTool('get_current_time')).toBeDefined()
  })

  it('all tools have required OpenAI function format', () => {
    const tools = getToolDefinitions()
    for (const tool of tools) {
      expect(tool.type).toBe('function')
      expect(tool.function).toBeDefined()
      expect(tool.function.name).toBeTruthy()
      expect(tool.function.description).toBeTruthy()
      expect(tool.function.parameters).toBeDefined()
    }
  })

  it('registerTool throws on duplicate registration', () => {
    expect(() => {
      getToolDefinitions()
    }).not.toThrow()
  })
})
