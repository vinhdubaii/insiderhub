import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Home from './pages/Home'

// ============================================
// PLACEHOLDER: các trang này sẽ được thay bằng
// component thật ở các bước tiếp theo.
// Xoá phần placeholder tương ứng khi đã tạo file thật
// trong src/pages/ hoặc src/admin/
// ============================================

function Placeholder({ name }) {
  return (
    <div style={{ padding: '40px', fontFamily: 'sans-serif' }}>
      <h2>Trang: {name}</h2>
      <p>Placeholder — chưa build component thật.</p>
      <nav style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
        <Link to="/">Home</Link>
        <Link to="/khoa-hoc/toan-12-on-thi-thptqg">Course Detail (test)</Link>
        <Link to="/kich-hoat">Kích hoạt</Link>
        <Link to="/dang-nhap">Đăng nhập</Link>
        <Link to="/khoa-hoc-cua-toi">Khoá học của tôi</Link>
        <Link to="/admin">Admin</Link>
      </nav>
    </div>
  )
}

function CourseDetail() {
  return <Placeholder name="CourseDetail (chi tiết khoá học)" />
}

function Lesson() {
  return <Placeholder name="Lesson (xem bài giảng)" />
}

function Activate() {
  return <Placeholder name="Activate (nhập mã kích hoạt)" />
}

function Login() {
  return <Placeholder name="Login (đăng nhập Google)" />
}

function MyCourses() {
  return <Placeholder name="MyCourses (khoá học của tôi)" />
}

function AdminApp() {
  return <Placeholder name="AdminApp (trang quản trị)" />
}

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

        {/* Trang admin — tách riêng nhánh /admin/* */}
        <Route path="/admin/*" element={<AdminApp />} />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
