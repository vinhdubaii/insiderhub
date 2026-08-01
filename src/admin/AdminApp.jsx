import { Routes, Route, Link } from 'react-router-dom'
import AdminGuard from './components/AdminGuard'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'
import Chapters from './pages/Chapters'
import Lessons from './pages/Lessons'
import ActivationCodes from './pages/ActivationCodes'
import Students from './pages/Students'

function AdminApp() {
  return (
    <AdminGuard>
      <div className="admin-layout">
        <aside className="admin-layout__sidebar">
          <h2>⚙ Admin</h2>
          <nav>
            <Link to="/admin">Dashboard</Link>
            <Link to="/admin/courses">Khoá học</Link>
            <Link to="/admin/chapters">Chương</Link>
            <Link to="/admin/lessons">Bài học</Link>
            <Link to="/admin/codes">Mã kích hoạt</Link>
            <Link to="/admin/students">Học sinh</Link>
            <Link to="/">← Về trang chủ</Link>
          </nav>
        </aside>

        <main className="admin-layout__content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/chapters" element={<Chapters />} />
            <Route path="/lessons" element={<Lessons />} />
            <Route path="/codes" element={<ActivationCodes />} />
            <Route path="/students" element={<Students />} />
          </Routes>
        </main>
      </div>
    </AdminGuard>
  )
}

export default AdminApp
