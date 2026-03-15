import { registerTool } from "./index.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "get_current_time",
            description:
                "Returns the current date and time in both ISO 8601 and human-readable format, including the local timezone.",
            parameters: {
                type: "object",
                properties: {
                    timezone: {
                        type: "string",
                        description:
                            'IANA timezone string (e.g. "America/New_York"). Defaults to the server\'s local timezone if not provided.',
                    },
                },
                required: [],
            },
        },
    },

    execute: async (input) => {
        const tz = (input.timezone as string) || Intl.DateTimeFormat().resolvedOptions().timeZone;

        const now = new Date();

        const formatter = new Intl.DateTimeFormat("en-US", {
            timeZone: tz,
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZoneName: "long",
        });

        return JSON.stringify({
            iso: now.toISOString(),
            human: formatter.format(now),
            timezone: tz,
            unix: Math.floor(now.getTime() / 1000),
        });
    },
});
