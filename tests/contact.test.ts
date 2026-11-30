/**
 * contact.ts — when the widget asks for the visitor's name + WhatsApp number.
 * Covers: a before-chat widget shows the form in place of the input until a
 * number is on file; a during-chat widget shows the card only after the shop
 * has answered once, and never again once skipped; "off" never asks; and the
 * quick client-side number check (Bengali numerals, separators, too short).
 */
import { describe, expect, it } from 'vitest';

import { contactPrompt, looksLikePhone } from '../src/widget/contact';

describe('contactPrompt', () => {
  const base = { hasContact: false, agentReplies: 0, dismissed: false };

  it('before_chat shows the form until a number exists', () => {
    expect(contactPrompt({ ...base, mode: 'before_chat' })).toBe('form');
    expect(contactPrompt({ ...base, mode: 'before_chat', hasContact: true })).toBeNull();
  });

  it('before_chat cannot be skipped', () => {
    expect(contactPrompt({ ...base, mode: 'before_chat', dismissed: true })).toBe('form');
  });

  it('in_chat waits for the first reply, then shows the card', () => {
    expect(contactPrompt({ ...base, mode: 'in_chat' })).toBeNull();
    expect(contactPrompt({ ...base, mode: 'in_chat', agentReplies: 1 })).toBe('card');
  });

  it('in_chat stays away once skipped or given', () => {
    expect(contactPrompt({ ...base, mode: 'in_chat', agentReplies: 3, dismissed: true })).toBeNull();
    expect(contactPrompt({ ...base, mode: 'in_chat', agentReplies: 3, hasContact: true })).toBeNull();
  });

  it('off and unknown never ask', () => {
    expect(contactPrompt({ ...base, mode: 'off', agentReplies: 5 })).toBeNull();
    expect(contactPrompt({ ...base, mode: undefined, agentReplies: 5 })).toBeNull();
  });
});

describe('looksLikePhone', () => {
  it('accepts the ways a number is typed', () => {
    expect(looksLikePhone('01712345678')).toBe(true);
    expect(looksLikePhone('+880 1712-345678')).toBe(true);
    expect(looksLikePhone('০১৭১২৩৪৫৬৭৮')).toBe(true);
  });

  it('rejects too short, too long and letters-only', () => {
    expect(looksLikePhone('12345')).toBe(false);
    expect(looksLikePhone('1234567890123456')).toBe(false);
    expect(looksLikePhone('hello')).toBe(false);
  });
});
