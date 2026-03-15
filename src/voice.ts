import OpenAI, { toFile } from "openai";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { config } from "./config.js";

// ─── Whisper client (OpenAI) ────────────────────────────
let whisperClient: OpenAI | null = null;

if (config.openaiApiKey) {
    whisperClient = new OpenAI({ apiKey: config.openaiApiKey });
    console.log("  🎤 Whisper transcription: enabled");
} else {
    console.log("  🎤 Whisper transcription: disabled (no OPENAI_API_KEY)");
}

// ─── ElevenLabs client ──────────────────────────────────
let elevenClient: ElevenLabsClient | null = null;

if (config.elevenlabsApiKey) {
    elevenClient = new ElevenLabsClient({ apiKey: config.elevenlabsApiKey });
    console.log(`  🔊 ElevenLabs TTS: enabled (voice: ${config.elevenlabsVoiceId})`);
} else {
    console.log("  🔊 ElevenLabs TTS: disabled (no ELEVENLABS_API_KEY)");
}

/**
 * Transcribe audio using OpenAI Whisper.
 * Returns the transcribed text.
 */
export async function transcribe(audioBuffer: Buffer, filename: string): Promise<string> {
    if (!whisperClient) {
        throw new Error("Whisper not configured — set OPENAI_API_KEY in .env");
    }

    // Use OpenAI's toFile helper to convert Buffer → uploadable file
    const file = await toFile(audioBuffer, filename, { type: "audio/ogg" });

    const response = await whisperClient.audio.transcriptions.create({
        model: "whisper-1",
        file,
        language: "en",
    });

    return response.text;
}

/**
 * Synthesize speech using ElevenLabs TTS.
 * Returns an MP3 audio Buffer suitable for Telegram.
 */
export async function synthesize(text: string): Promise<Buffer> {
    if (!elevenClient) {
        throw new Error("ElevenLabs not configured — set ELEVENLABS_API_KEY in .env");
    }

    // Truncate very long text to avoid TTS limits
    const maxChars = 2500;
    const truncated = text.length > maxChars
        ? text.slice(0, maxChars) + "..."
        : text;

    const response = await elevenClient.textToSpeech.convert(config.elevenlabsVoiceId, {
        text: truncated,
        modelId: "eleven_turbo_v2_5",
        outputFormat: "mp3_44100_128",
    });

    // The response IS the ReadableStream — collect chunks into a Buffer
    const reader = (response as ReadableStream<Uint8Array>).getReader();
    const chunks: Uint8Array[] = [];

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
    }

    return Buffer.concat(chunks);
}

/** Check if voice features are available */
export function isTranscriptionAvailable(): boolean {
    return whisperClient !== null;
}

export function isTTSAvailable(): boolean {
    return elevenClient !== null;
}
