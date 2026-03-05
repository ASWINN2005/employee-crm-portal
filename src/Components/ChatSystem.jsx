import { useState, useEffect, useCallback, useRef } from 'react';
import GroupManager from './GroupManager';
import MessageItem from './MessageItem';

export default function ChatSystem({ currentUser }) {
  const [contacts, setContacts] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const scrollRef = useRef();
  const [showGroupManager, setShowGroupManager] = useState(false);

  // 1. Fetch Contact List
  const loadContacts = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:5001/api/chat/list/${currentUser.emp_id}`);
      const data = await res.json();
      setContacts(Array.isArray(data) ? data : []);
    } catch (err) { console.error(err); setContacts([]); }
  }, [currentUser]);

  useEffect(() => {
    const init = async () => { await loadContacts(); };
    init();
  }, [loadContacts]);

  // 2. Fetch Messages
  const fetchMessages = useCallback(async () => {
    if (!selectedUser?.id) return;
    try {
      const type = selectedUser.type || 'user';
      const res = await fetch(`http://localhost:5001/api/chat/history?userId=${currentUser.emp_id}&targetId=${selectedUser.id}&type=${type}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        // Update Read Status
        const endpoint = type === 'user' ? 'read' : 'read-group';
        const body = type === 'user' 
          ? { sender_id: selectedUser.id, receiver_id: currentUser.emp_id }
          : { userId: currentUser.emp_id, groupId: selectedUser.id };

        await fetch(`http://localhost:5001/api/chat/${endpoint}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      }
    } catch (err) { console.error(err); }
  }, [currentUser, selectedUser]);

  // 3. Polling
  useEffect(() => {
    if (!selectedUser) {
      const interval = setInterval(loadContacts, 5000);
      return () => clearInterval(interval);
    }
    const trigger = async () => { await Promise.all([fetchMessages(), loadContacts()]); };
    trigger();
    const interval = setInterval(() => { fetchMessages(); loadContacts(); }, 2000);
    return () => clearInterval(interval);
  }, [selectedUser, fetchMessages, loadContacts]);

//   useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

const onSend = async (e) => {
  e.preventDefault();
  if (!text.trim() || !selectedUser) return;
  try {
    const res = await fetch('http://localhost:5001/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender_id: currentUser.emp_id,
        target_id: selectedUser.id,
        message: text,
        type: selectedUser.type || 'user'
      })
    });
    if (res.ok) {
      setText("");
      await fetchMessages(); 
      await loadContacts();
      setTimeout(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
     } catch (err) {
        console.error("Send error:", err);
     }
    };

  const onEdit = async (id, newValue) => {
    await fetch(`http://localhost:5001/api/chat/edit/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: newValue, sender_id: currentUser.emp_id })
    });
    fetchMessages();
  };

  const onDelete = async (msgId, deleteType) => {
    await fetch(`http://localhost:5001/api/chat/delete/${msgId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.emp_id, userRole: currentUser.role, deleteType })
    });
    fetchMessages();
  };

const onReact = async (msgId, emoji) => {
  try {
    const msg = messages.find(m => m.id === msgId);
    const reactionData = msg.reactions?.[emoji];
    const userIds = Array.isArray(reactionData) ? reactionData : [];
    const isRemoving = userIds.includes(currentUser.emp_id);
    const payload = isRemoving ? null : emoji;
    const res = await fetch(`http://localhost:5001/api/chat/react/${msgId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        reaction: payload, 
        userId: currentUser.emp_id 
      })
    });
    if (res.ok) {
      fetchMessages();
    }
  } catch (err) {
    console.error("Reaction error:", err);
  }
};

  return (
    <div className="flex h-[calc(100vh-200px)] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      {/* Sidebar */}
      <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/30 text-left">
        <div className="p-4 border-b border-slate-100 bg-white flex justify-between items-center ">
          <h3 className="text-[10px] font-bold text-black uppercase tracking-widest">Groups & Chats</h3>
          {currentUser.role === 'admin' && (<button onClick={() => setShowGroupManager(true)} className="text-[10px] bg-slate-800 text-white px-2 py-1 rounded hover:bg-emerald-600">Group Settings</button>)}
        </div>
        <div className="flex-1 overflow-y-auto">
          {contacts.map(u => (
            <button key={`${u.type}-${u.id}`} onClick={() => setSelectedUser(u)}
              className={`w-full p-4 flex flex-col gap-1 border-b border-slate-50 transition-all text-left ${selectedUser?.id === u.id ? 'bg-slate-800 text-white shadow-md rounded-3xl' : 'hover:bg-slate-100 rounded-3xl'}`}>
              <div className="flex justify-between w-full">
                <span className="font-bold text-sm">{u.type === 'group' ? `👥 ${u.name}` : u.name}</span>
                {u.last_time && <span className="text-[9px] opacity-60">{new Date(u.last_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
              </div>
              <div className="flex justify-between items-center w-full">
                <span className="text-[9px] uppercase font-bold opacity-60 tracking-wider truncate max-w-30">{u.type === 'group' ? 'Group Chat' : u.role}</span>
                {parseInt(u.unread_count) > 0 && <span className="bg-rose-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">{u.unread_count}</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-white text-left relative">{ selectedUser ? ( <>
            <div className="p-4 border-b border-slate-100 bg-white z-20 relative">
              <span className="font-bold text-slate-800 uppercase text-xs tracking-tight">{selectedUser.type === 'group' ? 'Group: ' : 'Conversation With '} {selectedUser.name}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/20 z-0">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-300 text-[10px] font-bold uppercase italic">No history found</div>
              ) : (
                messages.map(m => (
                  <MessageItem 
                    key={m.id} 
                    m={m} 
                    isMe={m.sender_id === currentUser.emp_id} 
                    currentUser={currentUser} 
                    selectedUser={selectedUser} 
                    onEdit={onEdit} 
                    onDelete={onDelete} 
                    onReact={onReact} 
                  />
                ))
              )}
              <div ref={scrollRef} />
            </div>

            <form onSubmit={onSend} className="p-4 border-t border-slate-100 bg-white flex gap-2 z-20 relative">
              <input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message" className="flex-1 bg-slate-100 rounded-lg px-4 py-2 text-xs focus:ring-1 focus:ring-slate-800 outline-none" />
              <button type="submit" className="bg-slate-800 text-white px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-emerald-500">Send</button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-black text-[10px] font-bold uppercase tracking-widest">Select a user or group to Interact</div>)}</div>

      {showGroupManager && <GroupManager currentUser={currentUser} onClose={() => setShowGroupManager(false)} refreshChatList={loadContacts} />}
    </div>
  );
}