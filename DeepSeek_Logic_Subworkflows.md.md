# Topic: Advanced Sub-Workflow Triggering (DeepSeek Logic)
**Source:** DeepSeek Research (Jan 2026)
**Core Concept:** Using the "Call n8n Workflow" tool as a modular skill for an AI Agent.

**Key Logic:**
- **Trigger:** Use the 'Execute Workflow Trigger' to accept JSON inputs (like a `query` string).
- **Execution Mode:** Use 'Execute Once' for RAG tasks to save on API credits and prevent loops.
- **Data Handoff:** Ensure the sub-workflow returns a 'Response' node so the main DaziaAI agent receives the data as a string, not just a binary file.

**Dazia's Instruction:** "When building new skills, refer to this modular structure. Always keep the 'Brain' (Main Agent) separate from the 'Tools' (Sub-workflows) for better troubleshooting."