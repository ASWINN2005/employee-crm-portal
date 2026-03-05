import { useState } from 'react';

export default function MessageItem({ m, isMe, currentUser, selectedUser, onEdit, onDelete, onReact }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(m.message);
  const [showDeleteMenu, setShowDeleteMenu] = useState(false);
  const [showReactionMenu, setShowReactionMenu] = useState(false);

  const canDelete = isMe || (currentUser.role === 'admin' && selectedUser.type === 'group');
  const bubbleColor = isMe ? (m.is_read ? 'bg-emerald-500' : 'bg-slate-500') : 'bg-white border border-slate-200 text-slate-800';

  if (m.is_deleted_everyone) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-[9px] text-slate-400 italic bg-slate-100 px-3 py-1 rounded-full">🚫 Message deleted</span>
      </div>
    );
  }

  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div className={`group relative max-w-[75%] p-3 rounded-2xl text-[11px] shadow-sm transition-all ${bubbleColor} ${isMe ? 'text-white rounded-br-none' : 'rounded-bl-none'}`}>
        
        {selectedUser.type === 'group' && !isMe && (
          <p className="text-[8px] font-bold text-orange-500 mb-1 uppercase">{m.sender_name}</p>
        )}

        {isEditing ? (
          <div className="flex flex-col gap-2">
            <input className="text-slate-900 p-1 rounded text-[10px] border outline-none" value={editValue} onChange={e => setEditValue(e.target.value)} autoFocus />
            <div className="flex gap-2">
              <button onClick={() => { onEdit(m.id, editValue); setIsEditing(false); }} className="text-[9px] font-bold text-white uppercase">Save</button>
              <button onClick={() => setIsEditing(false)} className="text-[9px] font-bold text-rose-500 uppercase">Cancel</button>
            </div>
          </div>
        ) : (
          <>
            {/* 1. Seleciton of emoji */}
            {showReactionMenu && (
              <div className={`absolute z-100 -top-12 flex items-center gap-1 bg-white p-2 rounded-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200 ${isMe ? 'right-0' : 'left-0'}`}>
                {['👍', '❤️', '😂', '😮', '😢'].map(emoji => (
                  <button key={emoji} onClick={() => { onReact(m.id, emoji); setShowReactionMenu(false); }} className="hover:scale-150 transition-transform text-xl px-1">{emoji}</button>
                ))}
                <button onClick={() => setShowReactionMenu(false)} className="text-xs text-rose-500 px-2 ml-1 border-l font-bold">X</button>
              </div>
            )}

            {/* 2. Delete Menu  */}
            {showDeleteMenu && (
              <div className="absolute top-0 right-0 z-50 bg-white shadow-xl border border-slate-200 rounded-lg p-2 min-w-24 flex flex-col gap-2 transform -translate-y-full">
                <button onClick={() => { onDelete(m.id, 'me'); setShowDeleteMenu(false); }} className="bg-slate-100 p-2 rounded text-[9px] font-bold uppercase text-left">For Me</button>
                {canDelete && <button onClick={() => { onDelete(m.id, 'everyone'); setShowDeleteMenu(false); }} className="bg-rose-500 text-white p-2 rounded text-[9px] font-bold uppercase text-left">Everyone</button>}
                <button onClick={() => setShowDeleteMenu(false)} className="text-[8px] underline text-center">Cancel</button>
              </div>
            )}

            {/* 3. The Message Text */}
            <p className="whitespace-pre-wrap relative z-0">{m.message}</p>

            {/* 4. Clickable Reactions Badges (At the bottom) */}
            <div className="flex flex-wrap gap-1 mt-2 relative z-0">
              {m.reactions && Object.entries(m.reactions).map(([emoji, ids]) => {
                if (!Array.isArray(ids) || ids.length === 0) return null;
                const iReacted = ids.includes(currentUser.emp_id);
                return (
                  <button 
                    key={emoji} 
                    onClick={() => onReact(m.id, emoji)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border transition-all active:scale-90
                      ${iReacted ? 'bg-blue-100 border-blue-300 text-blue-700 shadow-sm' : 'bg-slate-50/30 border-white/20 text-inherit'}`}
                  >
                    <span className="text-[10px]">{emoji}</span> 
                    <span className="font-bold text-[9px]">{ids.length}</span>
                  </button>
                );
              })}
            </div>

            {/* 5. Message Metadata (Time & Read Status) */}
            <div className="flex items-center justify-end gap-2 mt-1 opacity-70">
              <span className="text-[7px]">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              {isMe && selectedUser.type !== 'group' && <span className="text-[8px]">{m.is_read ? '✓✓' : '✓'}</span>}
            </div>

            {/* 6. Hover Actions (Buttons that appear on hover) */}
            <div className="hidden group-hover:flex absolute -top-3 right-0 gap-1 bg-white border border-slate-200 rounded-full px-2 py-0.5 shadow-md text-slate-800 z-10">
               <button onClick={() => setShowReactionMenu(true)} className="hover:scale-110 text-[10px]">😀</button>
               {isMe && <button onClick={() => setIsEditing(true)} className="hover:text-blue-600 text-[10px]">✎</button>}
               {canDelete && <button onClick={() => setShowDeleteMenu(true)} className="hover:text-rose-600 text-[10px]">🗑</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}