/**
 * Transcribe audio using OpenAI Whisper.
 * Returns the transcribed text.
 */
export declare function transcribe(audioBuffer: Buffer, filename: string): Promise<string>;
/**
 * Synthesize speech using ElevenLabs TTS.
 * Returns an MP3 audio Buffer suitable for Telegram.
 */
export declare function synthesize(text: string): Promise<Buffer>;
/** Check if voice features are available */
export declare function isTranscriptionAvailable(): boolean;
export declare function isTTSAvailable(): boolean;
//# sourceMappingURL=voice.d.ts.map