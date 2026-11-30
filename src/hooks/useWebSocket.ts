import { useState, useEffect, useRef, useCallback } from 'react';
import type { Message } from '../widget/MessageList';
import { agentMessageFromFrame } from '../widget/agentMessage';
import type { ContactCapture } from '../widget/contact';

export type ConnectionStatus = 'connecting' | 'connected' | 'error' | 'disconnected';

interface UseWebSocketReturn {
  messages: Message[];
  status: ConnectionStatus;
  isTyping: boolean;
  sendMessage: (text: string, images?: string[]) => void;
  contact: ContactState;
  submitContact: (name: string, phone: string) => void;
}

export interface ContactState {
  /** The widget's contact_capture, from init_ok. */
  mode: ContactCapture | undefined;
  hasContact: boolean;
  saving: boolean;
  error: string | null;
}

const NO_CONTACT: ContactState = { mode: undefined, hasContact: false, saving: false, error: null };

const WS_BASE = 'wss://api.alapai.app/ws/widget/';
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 2000;

export function useWebSocket(clientId: string): UseWebSocketReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [isTyping, setIsTyping] = useState(false);
  const [contact, setContact] = useState<ContactState>(NO_CONTACT);
  // A message the server held back with `contact_required`; sent once the
  // visitor leaves a number, so they don't have to type it again.
  const heldMessageRef = useRef<Record<string, unknown> | null>(null);
  const lastSentRef = useRef<Record<string, unknown> | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isReadyRef = useRef(false);
  const connectRef = useRef<() => void>(() => { /* assigned below */ });

  const sessionKey = `alapai_session_${clientId}`;

  const appendMessage = useCallback((msg: Message) => {
    setMessages(prev => [...prev, msg]);
  }, []);

  useEffect(() => {
    const connect = () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }

      setStatus('connecting');
      setIsTyping(false);
      isReadyRef.current = false;

      const url = `${WS_BASE}?key=${encodeURIComponent(clientId)}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        const savedSessionId = localStorage.getItem(sessionKey) ?? '';
        ws.send(JSON.stringify({ type: 'init', session_id: savedSessionId }));
      };

      ws.onmessage = (event: MessageEvent) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(event.data as string) as Record<string, unknown>;
        } catch {
          console.warn('[AlapaiWidget] Non-JSON message:', event.data);
          return;
        }

        const type = data['type'] as string;

        if (type === 'init_ok') {
          const sessionId = data['session_id'] as string | undefined;
          if (sessionId) localStorage.setItem(sessionKey, sessionId);
          retryCountRef.current = 0;
          isReadyRef.current = true;
          setContact((prev) => ({
            ...prev,
            mode: data['contact_capture'] as ContactCapture | undefined,
            hasContact: Boolean(data['has_contact']),
          }));
          setStatus('connected');
        } else if (type === 'typing') {
          // Agent is typing — show the animated indicator
          setIsTyping(true);
        } else if (type === 'message') {
          // Incoming agent message — clear typing indicator first
          setIsTyping(false);
          appendMessage(agentMessageFromFrame(data, `agent-${Date.now()}`));
        } else if (type === 'contact_ok') {
          setContact((prev) => ({ ...prev, hasContact: true, saving: false, error: null }));
          const held = heldMessageRef.current;
          heldMessageRef.current = null;
          if (held) ws.send(JSON.stringify(held));
        } else if (type === 'contact_error') {
          setContact((prev) => ({
            ...prev, saving: false,
            error: (data['text'] as string) || 'Please check the number.',
          }));
        } else if (type === 'contact_required') {
          // The config said otherwise (an owner just switched the mode):
          // trust the server and show the form.
          setIsTyping(false);
          heldMessageRef.current = lastSentRef.current;
          setContact((prev) => ({ ...prev, mode: 'before_chat', hasContact: false }));
        } else if (type === 'error') {
          console.error('[AlapaiWidget] Server error:', data['message']);
          setIsTyping(false);
          setStatus('error');
        }
      };

      ws.onerror = () => {
        setStatus('error');
        setIsTyping(false);
      };

      ws.onclose = () => {
        isReadyRef.current = false;
        setIsTyping(false);
        if (retryCountRef.current < MAX_RETRIES) {
          const delay = RETRY_BASE_DELAY_MS * Math.pow(2, retryCountRef.current);
          retryCountRef.current += 1;
          setStatus('connecting');
          retryTimerRef.current = setTimeout(() => {
            connectRef.current();
          }, delay);
        } else {
          setStatus('disconnected');
        }
      };
    };

    connectRef.current = connect;
    connect();

    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, [clientId, sessionKey, appendMessage]);

  const sendMessage = useCallback((text: string, images?: string[]) => {
    if (!isReadyRef.current || wsRef.current?.readyState !== WebSocket.OPEN) {
      console.warn('[AlapaiWidget] Cannot send: not connected.');
      return;
    }

    appendMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      images,
    });

    const payload: Record<string, unknown> = { type: 'message', text };
    if (images && images.length > 0) {
      payload['images'] = images.slice(0, 5);
    }
    lastSentRef.current = payload;
    wsRef.current!.send(JSON.stringify(payload));
  }, [appendMessage]);

  const submitContact = useCallback((name: string, phone: string) => {
    if (!isReadyRef.current || wsRef.current?.readyState !== WebSocket.OPEN) return;
    setContact((prev) => ({ ...prev, saving: true, error: null }));
    wsRef.current!.send(JSON.stringify({ type: 'contact', name, phone }));
  }, []);

  return { messages, status, isTyping, sendMessage, contact, submitContact };
}
