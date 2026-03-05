import { useState, useEffect, useCallback } from 'react';

const API_BASE = 'http://localhost:5001/api';

export default function Documents({ user }) {
  const [docs, setDocs] = useState([]);
  const [stats, setStats] = useState([]); 
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState(null);
  const [uploadData, setUploadData] = useState({ title: '', category: 'HR' });
  const [hasNewDoc, setHasNewDoc] = useState(false);

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const loadPageData = useCallback(async (isMounted) => {
    if (!user?.emp_id) return;
    try {
      const [docRes, statRes] = await Promise.all([
        fetch(`${API_BASE}/documents/employee/${user.emp_id}`),
        isAdmin ? fetch(`${API_BASE}/admin/compliance-stats`) : Promise.resolve(null)
      ]);

      if (!docRes.ok) return;
      const { documents = [] } = await docRes.json();
      
      if (isMounted) {
        setDocs(documents);
        const lastVisit = localStorage.getItem(`lastDocVisit_${user.emp_id}`);
        setHasNewDoc(documents.some(d => !lastVisit || new Date(d.uploaded_at) > new Date(lastVisit)));
        
        if (isAdmin && statRes?.ok) {
          const statData = await statRes.json();
          setStats(statData); 
        }
      }
    } catch (err) { 
      console.error("Sync Error:", err); 
    }
  }, [user, isAdmin]); 

  
  useEffect(() => {
    let m = true;
    if (user?.emp_id) {
      const init = async () => await loadPageData(m);
      init();
      const poll = setInterval(() => loadPageData(m), 10000);
      return () => { 
        m = false; 
        clearInterval(poll); 
      };
    }
  }, [loadPageData, user?.emp_id]);

  if (!user) {
    return (
      <div className="p-6 text-center text-slate-400 font-bold uppercase text-[10px] tracking-widest">
        Loading User Context...
      </div>
    );
  }

  const handleAction = async (url, method = 'POST', body = null) => {
    const res = await fetch(`${API_BASE}${url}`, { 
      method, headers: { 'Content-Type': 'application/json' }, 
      body: body ? JSON.stringify(body) : null 
    });
    if (res.ok) loadPageData(true);
  };

  // NEW: Function to clear red alert immediately
  const markAsSeen = () => {
    if (!user?.emp_id) return;
    const now = new Date().toISOString();
    localStorage.setItem(`lastDocVisit_${user.emp_id}`, now);
    setHasNewDoc(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries({ ...uploadData, file, uploaded_by: user.name }).forEach(([k, v]) => formData.append(k, v));
    if ((await fetch(`${API_BASE}/admin/documents/upload`, { method: 'POST', body: formData })).ok) {
      setShowUpload(false); setFile(null); loadPageData(true);
    }
  };

  const fmtDate = (d) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(d));

  return (
    
    <div className="p-6 bg-slate-50 min-h-screen text-left font-sans">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Policies & Compliance</h1>
          {hasNewDoc && <span className="flex h-3 w-3"><span className="relative rounded-full h-3 w-3 bg-rose-500"></span></span>}
        </div>
        {isAdmin && <button onClick={() => setShowUpload(true)} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-wider hover:bg-emerald-500 transition-all shadow-md">+ Document</button>}
      </div>

      {isAdmin && stats.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {stats.map((s, i) => (
            <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{s.title}</p>
              <div className="flex justify-between items-end">
                <span className="text-3xl font-black text-slate-900">{Math.round((s.acknowledged_count / s.total_staff) * 100) || 0}%</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase">{s.acknowledged_count}/{s.total_staff} Completed</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
                <div className="bg-emerald-500 h-full transition-all duration-700" style={{ width: `${(s.acknowledged_count / s.total_staff) * 100}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-4xl overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50/50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-800 tracking-widest">
            <tr>
              <th className="px-8 py-6 text-left">Document Name</th>
              <th className="px-8 py-6 text-left">Category</th>
              <th className="px-8 py-6 text-center">Added by</th>
              <th className="px-8 py-6 text-center">Added On</th>
              <th className="px-8 py-6 text-center">Status</th>
              {isAdmin && <th className="px-8 py-6 text-right">Settings</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs.map(d => {
              const lv = localStorage.getItem(`lastDocVisit_${user.emp_id}`);
              const isN = lv && new Date(d.uploaded_at) > new Date(lv);
              return (
                <tr key={d.id} className={`group hover:bg-slate-50/50 transition-colors ${isN ? 'bg-indigo-50/30' : ''}`}>
                  <td className="px-8 py-5 text-left">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 text-[15px]">{d.title}</span>
                      <button onClick={() => { markAsSeen(); handleAction('/documents/interact', 'POST', { emp_id: user.emp_id, doc_id: d.id }); window.open(`http://localhost:5001/${d.file_path}`, '_blank'); }} className="opacity-0 group-hover:opacity-100 text-[10px] font-bold text-indigo-600 uppercase mt-1 transition-all text-left">View Document →</button>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-left"><span className="text-[11px] font-bold text-slate-500 uppercase bg-slate-100 px-2 py-1 rounded">{d.category}</span></td>
                  <td className="px-8 py-5 text-center font-semibold text-slate-600 italic">{d.uploaded_by}</td>
                  <td className="px-8 py-5 text-center text-slate-400 font-medium text-[12px]">{fmtDate(d.uploaded_at)}</td>
                  <td className="px-8 py-5 text-center">
                    <span className={`inline-flex px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${d.is_read ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {d.is_read ? '✓ Acknowledged' : '• Action Required'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-8 py-5 text-right space-x-4">
                      <button onClick={() => { const t = window.prompt("Rename:", d.title); if (t) handleAction(`/admin/documents/rename/${d.id}`, 'PUT', { newTitle: t }); }} className="text-slate-400 hover:text-slate-900 font-bold text-[10px] uppercase">Rename</button>
                      <button onClick={() => window.confirm("Delete?") && handleAction(`/admin/documents/${d.id}`, 'DELETE')} className="text-slate-400 hover:text-rose-600 font-bold text-[10px] uppercase">Remove</button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showUpload && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-white p-8 rounded-[2.5rem] w-full max-w-sm shadow-2xl border border-white/20">
            <h2 className="font-black text-slate-900 uppercase text-xs mb-6 tracking-widest text-center">New Policy Entry</h2>
            <form onSubmit={handleUpload} className="space-y-5">
              <input type="text" placeholder="Title" required className="w-full p-3 text-sm border-0 bg-slate-50 rounded-2xl outline-none" onChange={e => setUploadData({...uploadData, title: e.target.value})} />
              <select className="w-full p-3 text-sm border-0 bg-slate-50 rounded-2xl outline-none" onChange={e => setUploadData({...uploadData, category: e.target.value})}>
                {['HR', 'IT', 'Security'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="file" accept=".pdf" required className="text-[10px] font-bold text-slate-400 file:bg-slate-900 file:text-white file:border-0 file:px-4 file:py-2 file:rounded-xl file:mr-4 file:uppercase" onChange={e => setFile(e.target.files[0])} />
              <div className="flex gap-3 pt-4">
                <button type="submit" className="flex-1 bg-slate-900 text-white py-3 rounded-2xl font-bold text-[10px] uppercase hover:bg-black transition-all">Publish</button>
                <button type="button" onClick={() => setShowUpload(false)} className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-2xl font-bold text-[10px] uppercase hover:bg-slate-200">Discard</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}