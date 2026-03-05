import { useState, useEffect, useCallback } from 'react';

export default function Documents({ user }) {
  const [docs, setDocs] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  
  // Admin Form State
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HR');

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  // Memoized fetch function to prevent infinite loops and satisfy ESLint
  const fetchDocs = useCallback(async () => {
    if (!user?.emp_id) return;
    try {
      const res = await fetch(`http://localhost:5001/api/documents/employee/${user.emp_id}`);
      const data = await res.json();
      setDocs(data.documents || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) { 
      console.error("Fetch error:", err); 
    }
  }, [user?.emp_id]);

  useEffect(() => { 
    fetchDocs(); 
  }, [fetchDocs]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title) return alert("Please select a file and enter a title.");

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('category', category);
    formData.append('uploaded_by', user.name);

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5001/api/documents/upload', { 
        method: 'POST', 
        body: formData 
      });
      if (res.ok) { 
        setTitle(''); 
        setFile(null); 
        fetchDocs(); 
        alert("Policy uploaded successfully!");
      }
    } catch (err) { 
      console.error("Upload failed", err); 
    } finally { 
      setLoading(false); 
    }
  };

  const handleInteraction = async (docId, filePath) => {
    // Open PDF in a new window
    window.open(`http://localhost:5001/${filePath}`, '_blank');
    
    // Mark as read in the database
    try {
      await fetch('http://localhost:5001/api/documents/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emp_id: user.emp_id, doc_id: docId })
      });
      fetchDocs(); // Refresh the list to remove the notification bubble
    } catch (err) {
      console.error("Interaction tracking failed", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this policy?")) return;
    try {
      const res = await fetch(`http://localhost:5001/api/documents/${id}`, { method: 'DELETE' });
      if (res.ok) fetchDocs();
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  return (
    <div className="space-y-8 text-left animate-in fade-in duration-500">
      {/* ADMIN UPLOAD SECTION */}
      {isAdmin && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">
            Upload New Company Policy
          </h3>
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Document Title</label>
              <input 
                type="text" 
                placeholder="Title" 
                value={title} 
                onChange={e => setTitle(e.target.value)} 
                className="w-full p-3 bg-slate-50 border rounded-xl text-sm outline-none focus:border-slate-800" 
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Category</label>
              <select 
                value={category} 
                onChange={e => setCategory(e.target.value)} 
                className="w-full p-3 bg-slate-50 border rounded-xl text-sm outline-none"
              >
                <option value="HR">HR</option>
                <option value="IT">IT</option>
                <option value="Security">Security</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">PDF File</label>
              <input 
                type="file" 
                accept="application/pdf"
                onChange={e => setFile(e.target.files[0])} 
                className="text-xs text-slate-500 w-full" 
              />
            </div>
            <button 
              className="bg-slate-800 text-white font-bold py-3.5 rounded-xl text-[10px] uppercase hover:bg-black transition-all"
            >
              {loading ? "Uploading..." : "Publish Policy"}
            </button>
          </form>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex justify-between items-center">
        <h2 className="text-sm font-bold uppercase tracking-widest border-r-4 border-slate-800 pr-4 inline-block">
          Official Documents
        </h2>
        {unreadCount > 0 && (
          <span className="bg-rose-500 text-white text-[10px] font-black px-3 py-1 rounded-full animate-bounce">
            {unreadCount} UNREAD
          </span>
        )}
      </div>

      {/* DOCUMENT GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {docs.length === 0 ? (
          <div className="col-span-full py-10 text-center text-slate-400 text-xs italic">
            No policies have been uploaded yet.
          </div>
        ) : (
          docs.map(doc => (
            <div 
              key={doc.id} 
              className={`p-6 bg-white rounded-2xl border transition-all ${!doc.is_read ? 'border-l-4 border-l-rose-500 shadow-md' : 'border-slate-200'}`}
            >
              <div className="flex justify-between items-start mb-4">
                <span className={`text-[9px] font-bold uppercase px-2 py-1 rounded ${
                  doc.category === 'IT' ? 'bg-blue-50 text-blue-600' :
                  doc.category === 'Security' ? 'bg-amber-50 text-amber-600' :
                  'bg-emerald-50 text-emerald-600'
                }`}>
                  {doc.category}
                </span>
                {!doc.is_read && <span className="w-2 h-2 bg-rose-500 rounded-full"></span>}
              </div>
              
              <h4 className="font-bold text-slate-800 text-sm">{doc.title}</h4>
              <p className="text-[10px] text-slate-400 mt-1 uppercase">Published by {doc.uploaded_by}</p>
              
              <div className="mt-6 flex gap-2">
                <button 
                  onClick={() => handleInteraction(doc.id, doc.file_path)} 
                  className="flex-1 bg-slate-800 text-white text-[10px] font-bold py-2.5 rounded-lg uppercase hover:bg-black transition-colors"
                >
                  View PDF
                </button>
                {isAdmin && (
                  <button 
                    onClick={() => handleDelete(doc.id)} 
                    className="p-2 border border-slate-200 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors"
                    title="Delete Policy"
                  >
                    🗑️
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}