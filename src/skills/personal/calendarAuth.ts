import { google } from "googleapis";
import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";
import { config } from "../../core/config.js";

const SCOPES = ["https://www.googleapis.com/auth/calendar"];
const TOKEN_PATH = path.join(process.cwd(), "data", "google_token.json");

function createOAuth2Client() {
    const clientId = config.googleClientId;
    const clientSecret = config.googleClientSecret;
    const redirectUri = config.googleRedirectUri;

    if (!clientId || !clientSecret) {
        throw new Error(
            "Google OAuth credentials not configured. Set Client_ID and Client_Secret in your .env file.\n" +
            "Steps:\n" +
            "1. Go to https://console.cloud.google.com/apis/credentials\n" +
            "2. Create OAuth 2.0 Client ID (Desktop app)\n" +
            "3. Add the credentials to your .env file:\n" +
            "   Client_ID=your-client-id.apps.googleusercontent.com\n" +
            "   Client_Secret=your-client-secret\n" +
            "4. Run: npm run auth-google\n" +
            "5. Visit the generated URL, paste the verification code\n" +
            "6. Restart the bot"
        );
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export async function authorize(): Promise<any> {
    const oAuth2Client = createOAuth2Client();

    // Check if we have a token
    if (fs.existsSync(TOKEN_PATH)) {
        const token = JSON.parse(fs.readFileSync(TOKEN_PATH, "utf-8"));
        oAuth2Client.setCredentials(token);
        return oAuth2Client;
    }

    throw new Error(
        "Google Calendar OAuth token not found. Run the following to authenticate:\n" +
        "  npm run auth-google\n\n" +
        "This will open an OAuth URL in your browser. Paste the verification code, " +
        "and the bot will save the token for future use."
    );
}

export async function getCalendarEvents(maxResults: number = 10) {
    const auth = await authorize();
    const calendar = google.calendar({ version: "v3", auth });

    const response = await calendar.events.list({
        calendarId: "primary",
        timeMin: new Date().toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: "startTime",
    });

    return response.data.items;
}

export async function createCalendarEvent(event: {
    summary: string;
    description?: string;
    location?: string;
    start: { dateTime: string };
    end: { dateTime: string };
}) {
    const auth = await authorize();
    const calendar = google.calendar({ version: "v3", auth });

    const response = await calendar.events.insert({
        calendarId: "primary",
        requestBody: event,
    });

    return response.data;
}

/**
 * Standalone OAuth authorization flow.
 * Generates a URL for the user to visit, then exchanges the paste-in code for a token.
 * Run with: npm run auth-google
 */
export async function runOAuthFlow(): Promise<void> {
    const oAuth2Client = createOAuth2Client();

    const authUrl = oAuth2Client.generateAuthUrl({
        access_type: "offline",
        scope: SCOPES,
    });

    console.log("🔑 Google Calendar OAuth Setup");
    console.log("─".repeat(50));
    console.log("1. Open this URL in your browser:");
    console.log(`   ${authUrl}`);
    console.log("2. Select your Google account and grant calendar access");
    console.log("3. Copy the verification code");
    console.log("4. Paste it below (Ctrl+Shift+V, then Enter)");
    console.log("─".repeat(50));

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    rl.question("Verification code: ", async (code) => {
        rl.close();

        try {
            const { tokens } = await oAuth2Client.getToken(code);
            oAuth2Client.setCredentials(tokens);

            // Save the token
            const dataDir = path.join(process.cwd(), "data");
            if (!fs.existsSync(dataDir)) {
                fs.mkdirSync(dataDir, { recursive: true });
            }
            fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
            console.log("✅ Token saved to " + TOKEN_PATH);
        } catch (error) {
            console.error("❌ OAuth failed:", error instanceof Error ? error.message : String(error));
            process.exit(1);
        }
    });
}
