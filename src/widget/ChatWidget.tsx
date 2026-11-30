import React, { useState } from 'react';
import { ChatButton } from './ChatButton';
import { ChatWindow } from './ChatWindow';
import { useWebSocket } from '../hooks/useWebSocket';
import type { AlapaiWidgetConfig, WidgetAppearance } from '../global';

interface ChatWidgetProps {
  config: AlapaiWidgetConfig;
  appearance: WidgetAppearance | null;
}

export const ChatWidget: React.FC<ChatWidgetProps> = ({ config, appearance }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, status, isTyping, sendMessage, contact, submitContact } =
    useWebSocket(config.clientId);

  return (
    <div
      className={`alapai-widget-container${appearance?.position === 'left' ? ' position-left' : ''}`}
    >
      <ChatWindow
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        messages={messages}
        onSendMessage={sendMessage}
        status={status}
        isTyping={isTyping}
        title={appearance?.title}
        greeting={appearance?.greeting}
        contact={contact}
        onSubmitContact={submitContact}
        clientId={config.clientId}
      />
      <ChatButton
        isOpen={isOpen}
        onClick={() => setIsOpen(prev => !prev)}
        icon={appearance?.icon}
        iconUrl={appearance?.icon_url}
      />
    </div>
  );
};
