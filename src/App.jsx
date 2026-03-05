import { Routes, Route, Navigate } from 'react-router-dom';
import Login from "./Pages/Login";
import AdminPage from "./Pages/Admin_Page";
import EmployeePage from "./Pages/Employee_page";

const ProtectedRoute = ({ children, allowedRole }) => {
const user = JSON.parse(localStorage.getItem('user'));

  if (!user) return <Navigate to="/" replace />;
  if (user.role !== allowedRole) return <Navigate to="/" replace />;

  return children;
};

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><AdminPage /></ProtectedRoute>} />
      <Route path="/employee" element={<ProtectedRoute allowedRole="employee"><EmployeePage /></ProtectedRoute>} />
    </Routes>
  );
}