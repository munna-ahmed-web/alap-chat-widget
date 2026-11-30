/**
 * agentMessage.ts — turns the server's `message` frame into a chat bubble.
 * Covers: photos arrive under `image_urls` (the key the backend sends — the
 * widget used to read `images`, so no photo ever showed), voice notes under
 * `audio_urls`, videos under `video_urls`, the single TTS `audio_url`, and
 * malformed / non-http entries being dropped instead of rendered.
 */
import { describe, expect, it } from 'vitest';

import { agentMessageFromFrame } from '../src/widget/agentMessage';

describe('agentMessageFromFrame', () => {
  it('reads photos from image_urls', () => {
    const msg = agentMessageFromFrame(
      { type: 'message', text: 'here', image_urls: ['https://cdn.x/a.jpg'] },
      'id1',
    );
    expect(msg).toEqual({
      id: 'id1', role: 'agent', text: 'here',
      images: ['https://cdn.x/a.jpg'], audios: [], videos: [],
    });
  });

  it('reads voice notes and videos', () => {
    const msg = agentMessageFromFrame({
      type: 'message', text: '',
      audio_urls: ['https://cdn.x/v.ogg'],
      video_urls: ['https://cdn.x/c.mp4'],
    }, 'id2');
    expect(msg.audios).toEqual(['https://cdn.x/v.ogg']);
    expect(msg.videos).toEqual(['https://cdn.x/c.mp4']);
    expect(msg.images).toEqual([]);
  });

  it('includes a TTS voice reply sent as audio_url', () => {
    const msg = agentMessageFromFrame(
      { type: 'message', text: 'hi', audio_url: 'https://cdn.x/tts.mp3' }, 'id3',
    );
    expect(msg.audios).toEqual(['https://cdn.x/tts.mp3']);
  });

  it('drops non-string and non-http entries', () => {
    const msg = agentMessageFromFrame({
      type: 'message', text: 'x',
      image_urls: ['javascript:alert(1)', 42, '/media/rel.jpg', 'https://ok/1.png'],
      audio_urls: 'not-a-list',
    }, 'id4');
    expect(msg.images).toEqual(['https://ok/1.png']);
    expect(msg.audios).toEqual([]);
  });
});
