import React, { useEffect, useRef, useState } from 'react';
import { Send, Plus, Video, FileText } from 'lucide-react';
import { ClientSnapshot } from '../../lib/types';
import { api } from '../../lib/api';
import { formatTime } from '../../lib/format';

export function ClientMessages({
  snap,
  onSent,
}: {
  snap: ClientSnapshot;
  onSent: () => void;
}) {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [snap.messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await api.post('/messages', {
      client_id: snap.client.id,
      sender_role: 'client',
      sender_name: snap.client.name,
      body: text.trim(),
    });
    setText('');
    onSent();
  };

  return (
    <div className="flex flex-col h-full bg-[#FAFAFA]">
      <div className="px-4 py-3 bg-white border-b border-slate-100 flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-full bg-coral-500 text-white text-xs font-bold flex items-center justify-center">
          TS
        </div>
        <div>
          <div className="text-sm font-bold text-slate-900">Direct Messages</div>
          <div className="text-[10px] text-emerald-600 font-semibold">Coach Teja · Online</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24">
        {snap.messages.map((m) => {
          const isMe = m.sender_role === 'client';
          return (
            <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-sm leading-relaxed ${
                isMe ? 'bg-slate-200 text-slate-900 rounded-br-sm' : 'bg-white border border-slate-100 text-slate-800 rounded-bl-sm'
              }`}>
                {m.attachment_type === 'video' && (
                  <div className="mb-2 h-28 w-44 rounded-xl bg-slate-800 text-white flex flex-col items-center justify-center gap-1">
                    <div className="w-9 h-9 rounded-full bg-white/25 flex items-center justify-center">
                      <Video className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] opacity-85">{m.attachment_label}</span>
                  </div>
                )}
                {m.attachment_type === 'pdf' && (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-coral-50 text-coral-700 mb-1">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="font-bold truncate">{m.attachment_label}</span>
                  </div>
                )}
                <div className="whitespace-pre-wrap">{m.body}</div>
              </div>
              <span className="text-[9px] text-slate-400 mt-1 px-1">{formatTime(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="p-3 bg-white border-t border-slate-100 flex items-center gap-2 pb-20 shrink-0">
        <button type="button" className="w-8 h-8 rounded-full bg-coral-50 text-coral-500 flex items-center justify-center shrink-0">
          <Plus className="w-4 h-4" />
        </button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter message..."
          className="flex-1 px-3.5 py-2 rounded-full bg-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-coral-500/20"
        />
        <button type="submit" className="w-9 h-9 rounded-full bg-coral-500 text-white flex items-center justify-center shrink-0 shadow">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
