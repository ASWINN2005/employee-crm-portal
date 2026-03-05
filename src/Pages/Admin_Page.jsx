// import { useState, useEffect, useCallback } from 'react';
// import { useNavigate } from 'react-router-dom';
// import Navbar from '../Components/Navbar';
// import ChatSystem  from '../Components/ChatSystem';
// import EmployeeProgress from '../Components/EmployeeProgress';
// import Documents from '../Components/Documents';

// export default function AdminPage() {
  
//   const navigate = useNavigate();

//   const [admin] = useState(() => {
//     const saved = localStorage.getItem('user');
//     return saved ? JSON.parse(saved) : null;
//   });

//   const [employees, setEmployees] = useState([]);
//   const [pending, setPending] = useState([]);
//   const [history, setHistory] = useState([]);
//   const [activeTab, setActiveTab] = useState('directory');
//   const [unreadDocs, setUnreadDocs] = useState(0);

//   // inside AdminPage component
// const [notifications, setNotifications] = useState([]);

// const fetchNotifications = useCallback(async () => {
//   if (!admin?.emp_id) return;
//   try {
//     const res = await fetch(`http://localhost:5001/api/notifications/${admin.emp_id}`);
//     if (res.ok) {
//       const data = await res.json();
//       setNotifications(data);
//     }
//   } catch (err) { 
//     console.error("Notify error:", err); 
//   }
// }, [admin]);

// useEffect(() => {
//   // Use a local variable to prevent setting state on unmounted component
//   let isMounted = true;

//   const loadData = async () => {
//     await fetchNotifications();
//   };

//   loadData();

//   const nInterval = setInterval(() => {
//     if (isMounted) fetchNotifications();
//   }, 30000);

//   return () => {
//     isMounted = false;
//     clearInterval(nInterval);
//   };
// }, [fetchNotifications]);

// const fetchData = useCallback(async () => {
//   if (!admin) return;
//   try {
//     const [empRes, pendRes, histRes, docRes] = await Promise.all([
//       fetch('http://localhost:5001/api/admin/employees'),
//       fetch('http://localhost:5001/api/admin/leaves/pending'),
//       fetch('http://localhost:5001/api/admin/leaves/history'),
//       fetch(`http://localhost:5001/api/documents/employee/${admin.emp_id}`) // Fetch docs
//     ]);
    
//     setEmployees(await empRes.json());
//     setPending(await pendRes.json());
//     setHistory(await histRes.json());
    
//     const docData = await docRes.json();
//     setUnreadDocs(docData.unreadCount || 0); // Set the count
//   } catch (err) { console.error("Error loading data:", err); }
// }, [admin]);

//   useEffect(() => {
//     const init = async () => {
//       if (!admin || admin.role !== 'admin') {
//         navigate('/');
//       } else {
//         await fetchData();
//         const interval = setInterval(() => {fetchData();}, 2000);
//         return () => clearInterval(interval);
//       }
//     };
//     init();
//   }, [admin, navigate, fetchData]);

//   const handleAction = async (req, action) => {
//     const days = Math.ceil((new Date(req.end_date) - new Date(req.start_date)) / 86400000) + 1;
//     try {
//       const res = await fetch('http://localhost:5001/api/admin/leaves/process', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ requestId: req.id, action, empId: req.emp_id, days, adminName: admin.name })
//       });
//       if (res.ok) await fetchData();
//     } catch (err) { console.error("Action failed:", err); }
//   };

//   if (!admin || admin.role !== 'admin') return null;

//   return (
//     <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
//       <Navbar role="Admin" name={admin.name} notifications={notifications}  />
//       <div className="flex flex-1">
//         <aside className="w-64 bg-white border-r border-slate-200 p-6 space-y-2">
//           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-4 text-left">Menu</p>
//           <button onClick={() => setActiveTab('directory')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'directory' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Employee Details</button>
//           <button onClick={() => setActiveTab('pending')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'pending' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Pending Requests ({pending.length})</button>
//           <button onClick={() => setActiveTab('history')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'history' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Leave History</button>
//           <button onClick={() => setActiveTab('chat')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'chat' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Messages</button>
//           <button onClick={() => setActiveTab('progress')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'progress' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Employee Progress</button>
//           <button onClick={() => setActiveTab('documents')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg flex justify-between items-center transition-all ${activeTab === 'documents' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
//             <span>Documents</span>{unreadDocs > 0 && (<span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[9px] text-white ring-2 ring-white animate-pulse">{unreadDocs}</span>)}</button>
//         </aside>

//         <main className="flex-1 p-8">
//           <header className="mb-8 text-left">
//             <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">{
//             activeTab === 'directory' ? 'Employee Details' : 
//             activeTab === 'pending'   ? 'Pending Approvals' : 
//             activeTab === 'chat'      ? 'Messages' : 
//             activeTab === 'history'   ? 'Leave History' : 
//             activeTab === 'documents' ? 'Policy Management' : 'Employee Progress History'}
//             </h1>
//           <p className="text-[10px] text-black mt-1 uppercase font-bold tracking-widest">Admin Session: {admin.name}</p>
//           </header>

//           {activeTab === 'directory' && (
//             <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
//               <table className="w-full text-left text-sm">
//                 <thead className="bg-slate-50 border-b border-slate-200 text-[15px] uppercase font-bold text-black ">
//                   <tr><th className="px-6 py-5">Name</th><th className="px-6 py-5">Emp ID</th><th className="px-6 py-5 text-center">Total Working Hours</th><th className="px-6 py-5 text-center text-black">Leaves Taken</th><th className="px-6 py-5 text-center text-black">Balance</th></tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100">
//                   {employees.map(e => {
//                     const totalHrs = parseFloat(e.total_hours) || 0;
//                     const h = Math.floor(totalHrs);
//                     const m = Math.round((totalHrs - h) * 60);
//                     return (
//                       <tr key={e.emp_id} className="hover:bg-slate-50/50">
//                         <td className="px-6 py-4 font-bold text-slate-800 text-left">{e.name}<div className="text-[10px] font-normal text-slate-400">{e.email}</div></td>
//                         <td className="px-6 py-4 font-mono text-slate-500 text-xs text-left">#{e.emp_id}</td>
//                         <td className="px-6 py-4 text-center font-bold text-slate-700">{h}h {m}m</td>
//                         <td className="px-6 py-4 text-center font-bold text-black">{e.total_leaves}</td>
//                         <td className="px-6 py-4 text-center font-bold text-black"><span className=" ">{e.leave_balance} </span></td>
//                       </tr>
//                     );
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {activeTab === 'pending' && (
//             <div className="grid gap-4 text-left">
//               {pending.length === 0 ? <div className="text-center py-20 text-slate-300 font-bold uppercase text-[10px]">No Pending Requests</div> : pending.map(req => (
//                 <div key={req.id} className="bg-white p-6 rounded-2xl border border-slate-200 flex justify-between items-center shadow-sm">
//                   <div>
//                     <p className="text-[10px] font-bold text-slate-400 uppercase">From: {req.name}</p>
//                     <h4 className="font-bold text-slate-800">{new Date(req.start_date).toLocaleDateString()} to {new Date(req.end_date).toLocaleDateString()}</h4>
//                     <p className="text-xs italic text-slate-500 mt-1">"{req.reason}"</p>
//                   </div>
//                   <div className="flex gap-2">
//                     <button onClick={() => handleAction(req, 'approved')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-emerald-700">Approve</button>
//                     <button onClick={() => handleAction(req, 'rejected')} className="bg-white text-rose-600 border border-rose-200 px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-rose-50">Reject</button>
//                   </div>
//                 </div>
//               ))}
//             </div>
//           )}

//           {activeTab === 'history' && (
//             <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
//               <table className="w-full text-left text-sm">
//                 <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-400">
//                   <tr><th className="px-6 py-5">Employee</th><th className="px-6 py-5">Status</th><th className="px-6 py-5">By Admin</th><th className="px-6 py-5">Dates</th></tr>
//                 </thead>
//                 <tbody className="divide-y divide-slate-100 text-left">
//                   {history.map(h => (
//                     <tr key={h.id} className="hover:bg-slate-50/50">
//                       <td className="px-6 py-4 font-bold text-slate-700">{h.name}</td>
//                       <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${h.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{h.status}</span></td>
//                       <td className="px-6 py-4 text-xs italic text-slate-500">{h.processed_by || 'System'}</td>
//                       <td className="px-6 py-4 text-[11px] font-mono text-slate-400">{new Date(h.start_date).toLocaleDateString()} - {new Date(h.end_date).toLocaleDateString()}</td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}
//           {activeTab === 'chat' && (<ChatSystem currentUser={admin} />)}
//           {activeTab === 'progress' && <EmployeeProgress />}
//           {activeTab === 'documents' && <Documents user={admin} />}
//         </main>
//       </div>
//     </div>
//   );
// }

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import ChatSystem from '../Components/ChatSystem';
import EmployeeProgress from '../Components/EmployeeProgress';
import Documents from '../Components/Documents';

export default function AdminPage() {
  const navigate = useNavigate();

  const [admin] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [employees, setEmployees] = useState([]);
  const [pending, setPending] = useState([]);
  const [history, setHistory] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeTab, setActiveTab] = useState('directory');

  const fetchNotifications = useCallback(async () => {
    if (!admin?.emp_id) return;
    try {
      const res = await fetch(`http://localhost:5001/api/notifications/${admin.emp_id}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) { console.error("Notify error:", err); }
  }, [admin]);

  const fetchData = useCallback(async () => {
    if (!admin) return;
    try {
      const [empRes, pendRes, histRes] = await Promise.all([
        fetch('http://localhost:5001/api/admin/employees'),
        fetch('http://localhost:5001/api/admin/leaves/pending'),
        fetch('http://localhost:5001/api/admin/leaves/history')
      ]);

      setEmployees(await empRes.json());
      setPending(await pendRes.json());
      setHistory(await histRes.json());
      await fetchNotifications();
    } catch (err) { console.error("Error loading admin data:", err); }
  }, [admin, fetchNotifications]);


  useEffect(() => {
    if (!admin || admin.role !== 'admin') {
      navigate('/');
      return;
    }

    const initializePage = async () => {
      await fetchData();
    };
    initializePage();
    const mainInterval = setInterval(() => {
      fetchData();
    }, 5000); 

    return () => clearInterval(mainInterval);
  }, [admin, navigate, fetchData]);

  const handleAction = async (req, action) => {
    const days = Math.ceil((new Date(req.end_date) - new Date(req.start_date)) / 86400000) + 1;
    try {
      const res = await fetch('http://localhost:5001/api/admin/leaves/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: req.id, action, empId: req.emp_id, days, adminName: admin.name })
      });
      if (res.ok) await fetchData();
    } catch (err) { console.error("Action failed:", err); }
  };

  if (!admin || admin.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <Navbar role="Admin" name={admin.name} notifications={notifications} empId={admin.emp_id} onNotificationUpdate={fetchData} setActiveTab={setActiveTab}/>
      <div className="flex flex-1">
        <aside className="w-64 bg-white border-r border-slate-200 p-6 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-4 text-left">Menu</p>

          <button onClick={() => setActiveTab('directory')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'directory' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Employee Details</button>

          <button onClick={() => setActiveTab('pending')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg flex justify-between items-center ${activeTab === 'pending' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
            <span>Pending Requests</span>
            {pending.length > 0 && <span className="bg-rose-500 text-white text-[9px] px-1.5 py-0.5 rounded-full">{pending.length}</span>}
          </button>

          <button onClick={() => setActiveTab('history')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'history' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Leave History</button>

          <button onClick={() => setActiveTab('chat')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'chat' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Messages</button>

          <button onClick={() => setActiveTab('progress')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg ${activeTab === 'progress' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>Employee Progress</button>

          <button onClick={() => setActiveTab('documents')} className={`w-full text-left px-4 py-3 text-[11px] font-bold uppercase rounded-lg flex justify-between items-center transition-all ${activeTab === 'documents' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
            <span>Documents</span>
            {notifications.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white text-[9px]">
                {notifications.length}
              </span>
            )}
          </button>
        </aside>

        <main className="flex-1 p-8">
          <header className="mb-8 text-left">
            <h1 className="text-2xl font-bold text-slate-800 uppercase tracking-tight">
              {activeTab === 'directory' ? 'Employee Details' :
                activeTab === 'pending' ? 'Pending Approvals' :
                activeTab === 'chat' ? 'Messages' :
                activeTab === 'history' ? 'Leave History' :
                activeTab === 'documents' ? 'Policy Management' : 'Employee Progress History'}
            </h1>
            <p className="text-[10px] text-black mt-1 uppercase font-bold tracking-widest">Admin Session: {admin.name}</p>
          </header>

          {activeTab === 'directory' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[15px] uppercase font-bold text-black">
                  <tr>
                    <th className="px-6 py-5">Name</th>
                    <th className="px-6 py-5">Emp ID</th>
                    <th className="px-6 py-5 text-center">Total Working Hours</th>
                    <th className="px-6 py-5 text-center text-black">Leaves Taken</th>
                    <th className="px-6 py-5 text-center text-black">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((e) => {
                    const totalHrs = parseFloat(e.total_hours) || 0;
                    const h = Math.floor(totalHrs);
                    const m = Math.round((totalHrs - h) * 60);
                    return (
                      <tr key={e.emp_id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-4 font-bold text-slate-800 text-left">
                          {e.name}
                          <div className="text-[10px] font-normal text-slate-400">{e.email}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-500 text-xs text-left">#{e.emp_id}</td>
                        <td className="px-6 py-4 text-center font-bold text-slate-700">{h}h {m}m</td>
                        <td className="px-6 py-4 text-center font-bold text-black">{e.total_leaves}</td>
                        <td className="px-6 py-4 text-center font-bold text-black">{e.leave_balance}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'pending' && (
            <div className="grid gap-4 text-left">
              {pending.length === 0 ? (
                <div className="text-center py-20 text-slate-300 font-bold uppercase text-[10px]">No Pending Requests</div>
              ) : (
                pending.map((req) => (
                  <div key={req.id} className="bg-white p-6 rounded-2xl border border-slate-200 flex justify-between items-center shadow-sm">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">From: {req.name}</p>
                      <h4 className="font-bold text-slate-800">{new Date(req.start_date).toLocaleDateString()} to {new Date(req.end_date).toLocaleDateString()}</h4>
                      <p className="text-xs italic text-slate-500 mt-1">"{req.reason}"</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleAction(req, 'approved')} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-emerald-700">Approve</button>
                      <button onClick={() => handleAction(req, 'rejected')} className="bg-white text-rose-600 border border-rose-200 px-4 py-2 rounded-lg text-[10px] font-bold uppercase hover:bg-rose-50">Reject</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase font-bold text-slate-400">
                  <tr><th className="px-6 py-5">Employee</th><th className="px-6 py-5">Status</th><th className="px-6 py-5">By Admin</th><th className="px-6 py-5">Dates</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-left">
                  {history.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 font-bold text-slate-700">{h.name}</td>
                      <td className="px-6 py-4"><span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${h.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{h.status}</span></td>
                      <td className="px-6 py-4 text-xs italic text-slate-500">{h.processed_by || 'System'}</td>
                      <td className="px-6 py-4 text-[11px] font-mono text-slate-400">{new Date(h.start_date).toLocaleDateString()} - {new Date(h.end_date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'chat' && <ChatSystem currentUser={admin} />}
          {activeTab === 'progress' && <EmployeeProgress />}
          {activeTab === 'documents' && <Documents user={admin} />}
        </main>
      </div>
    </div>
  );
}