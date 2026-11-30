import React, { useState } from "react";
import { ContactForm } from "./ContactForm";
import { contactPrompt } from "./contact";
import { MessageList, type Message } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { ConnectionStatusIndicator } from "./ConnectionStatus";
import type { ConnectionStatus, ContactState } from "../hooks/useWebSocket";

interface ChatWindowProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  onSendMessage: (text: string, images?: string[]) => void;
  status: ConnectionStatus;
  isTyping: boolean;
  title?: string;
  greeting?: string;
  contact: ContactState;
  onSubmitContact: (name: string, phone: string) => void;
  clientId: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  isOpen,
  onClose,
  messages,
  onSendMessage,
  status,
  isTyping,
  title,
  greeting,
  contact,
  onSubmitContact,
  clientId,
}) => {
  // A skipped during-chat card stays skipped on this site, across reloads.
  const dismissKey = `alapai_contact_skipped_${clientId}`;
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem(dismissKey) === "1"; } catch { return false; }
  });
  const skip = () => {
    setDismissed(true);
    try { localStorage.setItem(dismissKey, "1"); } catch { /* private mode */ }
  };
  const prompt = contactPrompt({
    mode: contact.mode,
    hasContact: contact.hasContact,
    agentReplies: messages.filter((m) => m.role === "agent").length,
    dismissed,
  });
  const form = prompt && (
    <ContactForm
      variant={prompt}
      onSubmit={onSubmitContact}
      onSkip={prompt === "card" ? skip : undefined}
      saving={contact.saving}
      error={contact.error}
      disabled={status !== "connected"}
    />
  );

  return (
    <div className={`alapai-chat-window ${isOpen ? "open" : ""}`}>
      <div className="alapai-chat-header">
        <div className="alapai-chat-header-info">
          <span className="alapai-chat-title">{title || "Chat Support"}</span>
          <ConnectionStatusIndicator status={status} />
        </div>
        <button onClick={onClose} aria-label="Close Chat">
          <svg viewBox="0 0 24 24">
            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
          </svg>
        </button>
      </div>
      <MessageList messages={messages} isTyping={isTyping} greeting={greeting} />
      {prompt === "card" && form}
      {prompt === "form" ? form : <MessageInput onSend={onSendMessage} status={status} />}
    </div>
  );
};
