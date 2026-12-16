import { registerTool } from "./index.js";
import { createCalendarEvent } from "../skills/personal/calendarAuth.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "create_calendar_event",
            description:
                "Create a new event on the user's Google Calendar. Requires Google OAuth credentials to be configured and `npm run auth-google` to have been run at least once to obtain a token.",
            parameters: {
                type: "object",
                properties: {
                    title: {
                        type: "string",
                        description: "The title/summary of the event.",
                    },
                    start_time: {
                        type: "string",
                        description: "Start time in ISO 8601 format (e.g. '2026-09-01T12:00:00' for Sept 1, 2026 noon).",
                    },
                    end_time: {
                        type: "string",
                        description: "End time in ISO 8601 format (e.g. '2026-09-01T13:00:00').",
                    },
                    description: {
                        type: "string",
                        description: "Optional description or notes for the event.",
                    },
                    location: {
                        type: "string",
                        description: "Optional location for the event.",
                    },
                },
                required: ["title", "start_time", "end_time"],
            },
        },
    },

    execute: async (input) => {
        try {
            const event = {
                summary: input.title as string,
                start: { dateTime: input.start_time as string },
                end: { dateTime: input.end_time as string },
                ...(input.description ? { description: input.description as string } : {}),
                ...(input.location ? { location: input.location as string } : {}),
            };

            const response = await createCalendarEvent(event);
            return JSON.stringify({
                status: "created",
                eventId: response.id,
                htmlLink: response.htmlLink,
                summary: response.summary,
                start: response.start?.dateTime || response.start?.date,
                end: response.end?.dateTime || response.end?.date,
            });
        } catch (error: any) {
            return JSON.stringify({
                error: error?.message || String(error),
            });
        }
    },
});
