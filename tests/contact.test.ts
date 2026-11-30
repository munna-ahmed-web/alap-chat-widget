/**
 * contact.ts — when the widget asks for the visitor's name + WhatsApp number.
 * Covers: a before-chat widget shows the form in place of the input until a
 * number is on file; a during-chat widget shows the card only after the shop
 * has answered once, and never again once skipped; "off" never asks. The
 * number itself is checked by the server (WidgetContactSerializer).
 */
import { describe, expect, it } from 'vitest';

import { contactPrompt } from '../src/widget/contact';

describe('contactPrompt', () => {
  const base = { hasContact: false, hasAgentReply: false, dismissed: false };

  it('before_chat shows the form until a number exists', () => {
    expect(contactPrompt({ ...base, mode: 'before_chat' })).toBe('form');
    expect(contactPrompt({ ...base, mode: 'before_chat', hasContact: true })).toBeNull();
  });

  it('before_chat cannot be skipped', () => {
    expect(contactPrompt({ ...base, mode: 'before_chat', dismissed: true })).toBe('form');
  });

  it('in_chat waits for the first reply, then shows the card', () => {
    expect(contactPrompt({ ...base, mode: 'in_chat' })).toBeNull();
    expect(contactPrompt({ ...base, mode: 'in_chat', hasAgentReply: true })).toBe('card');
  });

  it('in_chat stays away once skipped or given', () => {
    expect(contactPrompt({ ...base, mode: 'in_chat', hasAgentReply: true, dismissed: true })).toBeNull();
    expect(contactPrompt({ ...base, mode: 'in_chat', hasAgentReply: true, hasContact: true })).toBeNull();
  });

  it('off and unknown never ask', () => {
    expect(contactPrompt({ ...base, mode: 'off', hasAgentReply: true })).toBeNull();
    expect(contactPrompt({ ...base, mode: undefined, hasAgentReply: true })).toBeNull();
  });
});
