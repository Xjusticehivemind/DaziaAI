interface GetCurrentTimeParams {
    timezone?: string;
}

export function getCurrentTime(params?: GetCurrentTimeParams) {
    // Use America/Los_Angeles as default (PST/PDT)
    const timezone = params?.timezone || "America/Los_Angeles";
    
    const now = new Date();
    
    // Format the date in the specified timezone
    const dateString = now.toLocaleDateString("en-US", {
        timeZone: timezone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
    
    const timeString = now.toLocaleTimeString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
    });
    
    const timezoneName = now.toLocaleTimeString("en-US", {
        timeZone: timezone,
        timeZoneName: "short",
    }).split(" ").pop();
    
    const isoString = now.toISOString();
    const timestamp = Math.floor(now.getTime() / 1000);
    
    return {
        date: dateString,
        time: timeString,
        timezone: timezoneName || "PST",
        iso: isoString,
        timestamp: timestamp,
        dayOfWeek: now.toLocaleDateString("en-US", { timeZone: timezone, weekday: "long" }),
        month: now.toLocaleDateString("en-US", { timeZone: timezone, month: "long" }),
        day: now.getDate(),
        year: now.getFullYear(),
        hours: now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds(),
    };
}

import { registerTool } from "./index.js";

registerTool({
    definition: {
        type: "function",
        function: {
            name: "get_current_time",
            description:
                "Get the current date and time in PST/PDT timezone. Use this whenever you need to know the current time, date, or for scheduling tasks.",
            parameters: {
                type: "object",
                properties: {
                    timezone: {
                        type: "string",
                        description: "Optional timezone (defaults to America/Los_Angeles)",
                        enum: ["America/Los_Angeles", "America/New_York", "UTC", "Europe/London", "Asia/Tokyo"],
                    },
                },
                required: [],
            },
        },
    },

    execute: async (input) => {
        const timezone = input.timezone as string | undefined;
        return JSON.stringify(getCurrentTime(timezone ? { timezone } : undefined), null, 2);
    },
});
