import path from "node:path";

export function formatToolResult(toolName: string, rawResult: string): string {
    try {
        const data = JSON.parse(rawResult);

        // If error, return a clean error message
        if (data && typeof data === "object" && data.error) {
            return `Error: ${data.error}`;
        }

        switch (toolName) {
            case "save_memory":
                if (data.status === "saved") {
                    return `✅ Saved to memory (ID: ${data.id}, category: ${data.category}): "${data.content}"`;
                }
                return `Error saving memory: ${rawResult}`;

            case "search_memory":
                if (data.count === 0) {
                    return "📭 No memories found matching your query.";
                }
                return `🧠 Found ${data.count} matching memor${data.count === 1 ? 'y' : 'ies'}:\n` +
                    data.results.map((m: any) => `  • [${m.category}] ${m.content} (ID: ${m.id})`).join("\n");

            case "list_memories":
                if (data.count === 0) {
                    return "📭 No memories stored yet.";
                }
                return `🧠 ${data.count} memor${data.count === 1 ? 'y' : 'ies'} stored:\n` +
                    data.results.map((m: any) =>
                        `  • [${m.category}] ${m.content} (ID: ${m.id}, ${m.created_at})`
                    ).join("\n");

            case "delete_memory":
                if (data.status === "deleted") {
                    return `✅ Deleted memory ID ${data.id}.`;
                }
                return `❌ ${data.message || "Memory not found."}`;

            case "list_directory":
                if (data.error) return `Error: ${data.error}`;
                const itemList = data.items
                    ?.map((item: any) =>
                        item.type === "directory"
                            ? `  📁 ${item.name}/`
                            : `  📄 ${item.name} (${item.size ?? 0} bytes)`
                    ).join("\n") || "(empty)";
                return `📂 ${data.path}\n${itemList}`;

            case "read_file":
                if (data.error) return `Error: ${data.error}`;
                return `📄 ${data.path} (${data.size} bytes)\n\n${data.content}`;

            case "generate_image":
                if (data.error) return `Error: ${data.error}`;
                if (data.status === "success") {
                    return `🎨 Image generated successfully!\nSaved to: ${data.path} (${data.bytes} bytes)`;
                }
                return `Image generation result: ${rawResult}`;

            case "list_calendar_events":
                if (data.error) return `Error: ${data.error}`;
                if (!data.events || data.count === 0) {
                    return "📅 No upcoming events found.";
                }
                return `📅 ${data.count} upcoming event(s):\n` +
                    data.events.map((e: any) =>
                        `  • ${e.start} → ${e.summary}${e.location ? ` @ ${e.location}` : ""}`
                    ).join("\n");

            case "create_calendar_event":
                if (data.error) return `Error: ${data.error}`;
                return `✅ Calendar event created: "${data.summary}" at ${data.start}\n🔗 ${data.htmlLink}`;

            case "check_services":
                if (data.error) return `Error: ${data.error}`;
                return `🔧 Service Status:\n${data.results.join("\n")}`;

            case "check_git_status":
                if (data.error) return `Error: ${data.error}`;
                return `📋 Git Status:\n${data.results.join("\n")}`;

            case "git_pull":
                if (data.error) return `Error: ${data.error}`;
                return data;

            case "analyze_journal":
                if (data.error) return `Error: ${data.error}`;
                if (data.status === "no_journal_found") {
                    return "📓 No journal entries found.";
                }
                return `📓 Journal Analysis:\n\n${data.feedback}`;

            case "reflect_improvements":
                if (data.error) return `Error: ${data.error}`;
                if (!data.suggestions) return "No improvement suggestions available.";
                return `💡 Improvement Suggestions:\n${data.suggestions}`;

            case "fetch_news":
                if (data.error) return `Error: ${data.error}`;
                return `📰 News:\n${data.news}`;

            case "analyze_image":
                if (data.error) return `Error: ${data.error}`;
                return `📸 Image Analysis:\n${data.analysis}`;

            case "deploy_n8n_workflow":
                if (data.error) return `Error: ${data.error}`;
                if (data.status === "created" || data.status === "created_and_activated") {
                    return `✅ n8n workflow deployed: ${data.name}\n🔗 ${data.url}`;
                }
                return `Deployment: ${data.status}`;

            case "read_pdf":
                if (data.error) return `Error reading PDF: ${data.error}`;
                return `📄 ${data.title || path.basename(data.path)} (${data.pages} pages)\n\n${data.text}`;

            case "web_search":
                if (rawResult.startsWith("Error")) return rawResult;
                return `🔍 Search results:\n${rawResult}`;

            case "web_reader":
                if (rawResult.startsWith("Error")) return rawResult;
                return rawResult;

            case "get_current_time":
                return `⏰ ${data.date} ${data.time} ${data.timezone}`;

            case "run_shell":
            case "run_ssh":
            case "update_service":
                return rawResult;

            default:
                return rawResult;
        }
    } catch {
        // Not JSON — return as-is
        return rawResult;
    }
}
