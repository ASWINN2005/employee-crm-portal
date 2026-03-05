import { useState, useEffect, useCallback } from 'react';

export default function GroupManager({ currentUser, onClose, refreshChatList }) {
  const [view, setView] = useState('list'); 
  const [groups, setGroups] = useState([]);
  const [employees, setEmployees] = useState([]); 
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [membersList, setMembersList] = useState([]); 
  const [formData, setFormData] = useState({ name: '', members: [] });

  // 1. Load Initial Data (Parallel Fetching)
  const loadData = useCallback(async (isMounted) => {
    try {
      const [groupsRes, empRes] = await Promise.all([
        fetch(`http://localhost:5001/api/groups/list/${currentUser.emp_id}`),
        fetch(`http://localhost:5001/api/chat/users/admin/${currentUser.emp_id}`)
      ]);
      const gData = await groupsRes.json();
      const eData = await empRes.json();
      if (isMounted) {
        setGroups(gData);
        setEmployees(eData);
      }
    } catch (err) { console.error("Fetch error:", err); }
  }, [currentUser.emp_id]);

  // 2. Fetch members for the selected group
  const fetchGroupMembers = useCallback(async (groupId) => {
    try {
      const res = await fetch(`http://localhost:5001/api/groups/members/${groupId}`);
      const data = await res.json();
      setMembersList(data);
    } catch (err) { console.error("Member fetch error:", err); }
  }, []);

  // Effect for initial load
  useEffect(() => {
    let isMounted = true;
    const startLoad = async () => { await loadData(isMounted); };
    startLoad();
    return () => { isMounted = false; };
  }, [loadData]);

  // Effect for member fetch (Fixes ESLint cascading render)
  useEffect(() => {
    let isMounted = true;
    const getMembers = async () => {
      if (selectedGroup?.id && isMounted) {
        await fetchGroupMembers(selectedGroup.id);
      }
    };
    getMembers();
    return () => { isMounted = false; };
  }, [selectedGroup, fetchGroupMembers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    try {
      const res = await fetch('http://localhost:5001/api/groups/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          created_by: currentUser.emp_id,
          members: [currentUser.emp_id, ...formData.members] 
        })
      });
      if (res.ok) {
        setFormData({ name: '', members: [] });
        setView('list');
        loadData(true);
        refreshChatList(); 
      }
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (groupId) => {
    if (!window.confirm("Delete this group for everyone?")) return;
    try {
      await fetch(`http://localhost:5001/api/groups/delete/${groupId}`, { method: 'DELETE' });
      loadData(true);
      refreshChatList();
      if (selectedGroup?.id === groupId) setView('list');
    } catch (err) { console.error(err); }
  };

  const toggleMemberSelection = (empId) => {
    setFormData(prev => ({
      ...prev,
      members: prev.members.includes(empId) ? prev.members.filter(id => id !== empId) : [...prev.members, empId]
    }));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg h-[80vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200">
        
        {/* HEADER: Using Slate-50 and Black text from your ChatSystem */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="font-bold text-black uppercase tracking-widest text-[10px]">
            {view === 'list' ? 'Manage Groups' : view === 'create' ? 'New Group' : `Directory: ${selectedGroup?.name}`}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-rose-500 font-bold text-xl transition-colors">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-white">
          
          {/* VIEW: List of Groups */}
          {view === 'list' && (
            <div className="space-y-4">
              <button onClick={() => setView('create')} className="w-full py-3 border-2 border-dashed border-slate-200 rounded-xl text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:border-emerald-500 hover:text-emerald-500 transition-all">
                + Create New Group
              </button>
              <div className="space-y-2">
                {groups.map(g => (
                  <div key={g.id} className="flex justify-between items-center p-4 bg-slate-50/50 rounded-xl border border-slate-100 hover:bg-slate-100 transition-colors">
                    <span className="font-bold text-sm text-slate-800">👥 {g.name}</span>
                    <div className="flex gap-2">
                      <button onClick={() => { setSelectedGroup(g); setView('details'); }} className="text-[9px] font-bold text-emerald-600 uppercase bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors">View Members</button>
                      <button onClick={() => handleDelete(g.id)} className="text-[9px] font-bold text-rose-500 uppercase bg-rose-50 px-3 py-1.5 rounded-lg hover:bg-rose-100 transition-colors">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: Create New Group */}
          {view === 'create' && (
            <form onSubmit={handleCreate} className="space-y-6">
              <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-100 rounded-lg text-xs font-bold focus:ring-1 focus:ring-slate-800 outline-none" placeholder="Enter Group Name..." autoFocus />
              <div className="h-64 overflow-y-auto border border-slate-100 rounded-xl divide-y bg-slate-50/20">
                {employees.map(emp => (
                  <div key={emp.emp_id} onClick={() => toggleMemberSelection(emp.emp_id)} 
                    className={`p-3 flex justify-between items-center cursor-pointer transition-all ${formData.members.includes(emp.emp_id) ? 'bg-slate-800 text-white' : 'hover:bg-slate-100'}`}>
                    <div>
                      <p className="text-xs font-bold">{emp.name}</p>
                      <p className={`text-[8px] uppercase font-bold tracking-tighter ${formData.members.includes(emp.emp_id) ? 'text-emerald-400' : 'text-slate-400'}`}>{emp.role}</p>
                    </div>
                    {formData.members.includes(emp.emp_id) && <span className="text-emerald-400 font-bold text-xs">✓</span>}
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setView('list')} className="flex-1 py-3 text-slate-500 font-bold text-[10px] uppercase bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors">Back</button>
                <button type="submit" className="flex-1 py-3 text-white font-bold text-[10px] uppercase bg-slate-800 rounded-lg shadow-md active:scale-95 transition-transform hover:bg-emerald-600">Create Group</button>
              </div>
            </form>
          )}

          {/* VIEW: Group Details (Directory) */}
          {view === 'details' && selectedGroup && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <h3 className="font-bold text-sm text-slate-800 underline decoration-emerald-500 underline-offset-8">{selectedGroup.name}</h3>
              </div>
              <div className="bg-slate-50/30 rounded-xl border border-slate-100 divide-y divide-slate-100">
                {membersList.length === 0 ? (
                  <p className="p-8 text-center text-[9px] text-slate-400 uppercase font-bold italic animate-pulse">Fetching Members...</p>
                ) : (
                  membersList.map(member => (
                    <div key={member.emp_id} className="p-4 flex flex-col gap-1 hover:bg-white transition-colors">
                      <p className="text-xs font-bold text-slate-800">{member.name}</p>
                      <p className="text-[9px] text-emerald-600 uppercase font-bold tracking-widest">{member.role}</p>
                    </div>
                  ))
                )}
              </div>

              <button onClick={() => { setView('list'); setSelectedGroup(null); setMembersList([]); }} 
                className="w-full mt-6 py-3 text-slate-400 font-bold text-[10px] uppercase border border-slate-200 rounded-xl hover:border-slate-800 hover:text-slate-800 transition-all active:scale-95">
                Back to Groups
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}