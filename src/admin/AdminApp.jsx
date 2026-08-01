import { Routes, Route, Link } from 'react-router-dom'
import AdminGuard from './components/AdminGuard'
import Dashboard from './pages/Dashboard'
import Courses from './pages/Courses'

/**
 * Layout + routing cho toàn bộ nhánh /admin/*.
 * Mọi route con đều nằm trong AdminGuard -> tự động bị chặn nếu không có quyền.
 */
function AdminApp() {
  return (
    <AdminGuard>
      <div className="admin-layout">
        <aside className="admin-layout__sidebar">
          <h2>⚙ Admin</h2>
          <nav>
            <Link to="/admin">Dashboard</Link>
            <Link to="/admin/courses">Khoá học</Link>
            {/* Các mục sau sẽ thêm khi build xong trang tương ứng:
                <Link to="/admin/lessons">Bài học</Link>
                <Link to="/admin/codes">Mã kích hoạt</Link>
                <Link to="/admin/students">Học sinh</Link>
            */}
            <Link to="/">← Về trang chủ</Link>
          </nav>
        </aside>

        <main className="admin-layout__content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/courses" element={<Courses />} />
          </Routes>
        </main>
      </div>
    </AdminGuard>
  )
}

export default AdminApp
