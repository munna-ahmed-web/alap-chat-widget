/** When the widget asks the visitor for a name + WhatsApp number.
 * The mode is the widget's `contact_capture`, sent by the server in `init_ok`. */
export type ContactCapture = 'off' | 'in_chat' | 'before_chat';

export interface ContactPromptState {
  mode: ContactCapture | undefined;
  hasContact: boolean;
  /** The shop has answered at least once this session. */
  hasAgentReply: boolean;
  /** The visitor pressed "Skip" on the during-chat card. */
  dismissed: boolean;
}

/**
 * 'form' replaces the message input (before_chat: no chat without a number);
 * 'card' sits above the input after the shop has answered once (in_chat), so
 * the visitor has seen it is worth leaving a number; null = don't ask.
 */
export function contactPrompt(s: ContactPromptState): 'form' | 'card' | null {
  if (s.hasContact) return null;
  if (s.mode === 'before_chat') return 'form';
  if (s.mode === 'in_chat' && s.hasAgentReply && !s.dismissed) return 'card';
  return null;
}
