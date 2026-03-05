import { useState, useEffect } from 'react';
import Navbar from '../Components/Navbar';

export default function AdminPage() {
  const [employees, setEmployees] = useState([]);
  const [activeTab, setActiveTab] = useState('employees');

  useEffect(() => {
    fetch('http://localhost:5001/api/admin/employees')
      .then(res => res.json())
      .then(data => setEmployees(data))
      .catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      <Navbar role="Admin" />
      
      <div className="flex flex-1">

        <nav className="w-64 bg-white border-r border-slate-200 p-6 space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-4">-</p>
          <button 
            onClick={() => setActiveTab('employees')}
            className={`w-full text-left px-4 py-3 text-xs font-bold uppercase tracking-widest transition-all rounded-lg ${
              activeTab === 'employees' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Employee Details
          </button>
          <button 
            onClick={() => setActiveTab('leaves')}
            className={`w-full text-left px-4 py-3 text-xs font-bold uppercase tracking-widest transition-all rounded-lg ${
              activeTab === 'leaves' ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            Leave Requests
          </button>
        </nav>

        <main className="flex-1 p-8">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-800 uppercase tracking-tight">
              {activeTab === 'employees' ? 'Employee Directory' : 'Pending Requests'}
            </h1>
          </div>

          {activeTab === 'employees' ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                    <th className="px-6 py-4 font-bold">ID</th>
                    <th className="px-6 py-4 font-bold">Name</th>
                    <th className="px-6 py-4 font-bold">Email</th>
                    <th className="px-6 py-4 font-bold text-center">Total</th>
                    <th className="px-6 py-4 font-bold text-center">Taken</th>
                    <th className="px-6 py-4 font-bold text-center">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((e) => {
                    const total = 12;
                    const taken = e.leaves_taken || 0;
                    const remaining = total - taken;

                    return (
                      <tr key={e.emp_id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-mono text-slate-400">{e.emp_id}</td>
                        <td className="px-6 py-4 font-bold text-slate-700">{e.name}</td>
                        <td className="px-6 py-4 text-slate-600">{e.email}</td>
                        <td className="px-6 py-4 text-center font-medium">12</td>
                        <td className="px-6 py-4 text-center font-medium text-slate-500">{taken}</td>
                        <td className="px-6 py-4 text-center font-bold text-slate-900 bg-slate-50/50">
                          {remaining}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-white py-20 text-center border border-slate-200 rounded-xl shadow-sm">
              <p className="text-xs font-bold text-black uppercase tracking-widest"> no leave Request Found </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}









