/** When the widget asks the visitor for a name + WhatsApp number.
 * The mode is the widget's `contact_capture`, sent by the server in `init_ok`. */
export type ContactCapture = 'off' | 'in_chat' | 'before_chat';

export interface ContactPromptState {
  mode: ContactCapture | undefined;
  hasContact: boolean;
  /** Agent bubbles shown so far this session. */
  agentReplies: number;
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
  if (s.mode === 'in_chat' && s.agentReplies > 0 && !s.dismissed) return 'card';
  return null;
}

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

/** A quick check before sending; the server's normalisation is the real rule. */
export function looksLikePhone(raw: string): boolean {
  const digits = raw.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d]).replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}
