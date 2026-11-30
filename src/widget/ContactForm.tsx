import React, { useState } from 'react';

interface ContactFormProps {
  /** 'form' replaces the input before the chat; 'card' sits in the chat and can be skipped. */
  variant: 'form' | 'card';
  onSubmit: (name: string, phone: string) => void;
  onSkip?: () => void;
  saving: boolean;
  /** The server's reason the number was refused. */
  error: string | null;
  disabled: boolean;
}

export const ContactForm: React.FC<ContactFormProps> = ({
  variant, onSubmit, onSkip, saving, error, disabled,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  // The number's rule lives on the server (one normaliser); its error shows here.
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(name.trim(), phone.trim());
  };

  return (
    <form className={`alapai-contact alapai-contact-${variant}`} onSubmit={submit}>
      <p className="alapai-contact-title">
        {variant === 'form'
          ? 'Before we start, how can we reach you?'
          : 'Leave your WhatsApp number so we can reach you if you leave.'}
      </p>
      <input
        type="text"
        placeholder="Your name"
        autoComplete="name"
        maxLength={255}
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={disabled || saving}
      />
      <input
        type="tel"
        inputMode="tel"
        placeholder="WhatsApp number, e.g. 01712345678"
        autoComplete="tel"
        maxLength={32}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        disabled={disabled || saving}
        required
      />
      {error && <p className="alapai-contact-error">{error}</p>}
      <div className="alapai-contact-actions">
        {onSkip && (
          <button type="button" className="alapai-contact-skip" onClick={onSkip} disabled={saving}>
            Skip
          </button>
        )}
        <button type="submit" className="alapai-contact-submit" disabled={disabled || saving}>
          {saving ? 'Saving…' : variant === 'form' ? 'Start chat' : 'Save'}
        </button>
      </div>
      <p className="alapai-contact-note">We'll only use this to reply to you.</p>
    </form>
  );
};
