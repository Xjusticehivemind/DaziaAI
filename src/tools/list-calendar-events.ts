import { registerTool } from "./index.js";
import { getCalendarEvents } from "../skills/personal/calendarAuth.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "list_calendar_events",
            description:
                "List upcoming events from the user's Google Calendar (next 10 events). Requires Google OAuth credentials to be configured in data/google_credentials.json and data/google_token.json.",
            parameters: {
                type: "object",
                properties: {
                    max_results: {
                        type: "number",
                        description: "Maximum number of events to return (default 10, max 25).",
                    },
                },
                required: [],
            },
        },
    },

    execute: async (input) => {
        try {
            const maxResults = Math.min((input.max_results as number) || 10, 25);
            const events = await getCalendarEvents(maxResults);
            if (!events || events.length === 0) {
                return JSON.stringify({ events: [], message: "No upcoming events found." });
            }
            const formatted = events.map((e: any) => ({
                summary: e.summary,
                start: e.start?.dateTime || e.start?.date,
                end: e.end?.dateTime || e.end?.date,
                location: e.location || null,
                description: e.description || null,
            }));
            return JSON.stringify({ events: formatted, count: formatted.length });
        } catch (error) {
            return JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
            });
        }
    },
});
