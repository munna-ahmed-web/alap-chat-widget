import type { Message } from './MessageList';

/** Only absolute http(s) URLs are rendered — the widget lives on someone
 * else's site, so a relative path would resolve against their origin. */
function urlList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u),
  );
}

/**
 * The bubble for one server `message` frame.
 *
 * The backend lists sent media by kind under `image_urls` / `audio_urls` /
 * `video_urls` (conversations.models.MEDIA_URL_KEYS). This widget used to read
 * `images`, a key the server never sends, so every photo, service voice note
 * and video reply arrived as text only.
 */
export function agentMessageFromFrame(data: Record<string, unknown>, id: string): Message {
  const audios = urlList(data['audio_urls']);
  // A spoken (TTS) reply comes as a single `audio_url`.
  const tts = urlList([data['audio_url']]);
  return {
    id,
    role: 'agent',
    text: typeof data['text'] === 'string' ? data['text'] : '',
    images: urlList(data['image_urls']),
    audios: [...audios, ...tts.filter((u) => !audios.includes(u))],
    videos: urlList(data['video_urls']),
  };
}
