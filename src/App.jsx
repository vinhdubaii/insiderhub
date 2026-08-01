import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Activate from './pages/Activate'
import Lesson from './pages/Lesson'
import CourseDetail from './pages/CourseDetail'
import MyCourses from './pages/MyCourses'
import AdminApp from './admin/AdminApp'

function NotFound() {
  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h2>404 — Không tìm thấy trang</h2>
      <Link to="/">Về trang chủ</Link>
    </div>
  )
}

// ============================================
// APP: định nghĩa toàn bộ route của web
// ============================================
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Trang học sinh */}
        <Route path="/" element={<Home />} />
        <Route path="/khoa-hoc/:slug" element={<CourseDetail />} />
        <Route path="/bai-hoc/:lessonId" element={<Lesson />} />
        <Route path="/kich-hoat" element={<Activate />} />
        <Route path="/dang-nhap" element={<Login />} />
        <Route path="/khoa-hoc-cua-toi" element={<MyCourses />} />

        {/* Trang admin — tách riêng nhánh /admin/*, tự routing bên trong AdminApp */}
        <Route path="/admin/*" element={<AdminApp />} />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
