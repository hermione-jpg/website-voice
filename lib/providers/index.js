// Provider registry. The rest of the app only talks to this interface:
//   transcribe({ audio, lang, signal }) -> { transcript, language }
//   chatStream({ messages, signal })     -> async iterable of { text } | { usage }
//   synthesize({ text, lang, signal })   -> Response with an audio body
//
// To add ElevenLabs (or another vendor) later, create lib/providers/elevenlabs.js
// implementing the same three functions (it can mix vendors, e.g. Sarvam STT +
// ElevenLabs TTS) and register it below. Selection is server-side only via the
// VOICE_PROVIDER env var; visitors never see or choose the provider.
import { cfg } from '../config.js';
import * as sarvam from './sarvam.js';

const PROVIDERS = { sarvam };

export function getProvider() {
  const p = PROVIDERS[cfg.provider];
  if (!p) throw new Error(`Unknown VOICE_PROVIDER "${cfg.provider}"`);
  return p;
}
