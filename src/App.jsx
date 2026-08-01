import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Activate from './pages/Activate'
import Lesson from './pages/Lesson'
import CourseDetail from './pages/CourseDetail'
import MyCourses from './pages/MyCourses'
import AdminApp from './admin/AdminApp'

function NotFound() {
  return (
    <div className="page-container">
      <h2>404 — Không tìm thấy trang</h2>
      <Link to="/">Về trang chủ</Link>
    </div>
  )
}

// Layout dùng cho toàn bộ trang học sinh: có Navbar ở trên cùng.
// Trang Admin KHÔNG dùng layout này vì đã có sidebar riêng.
function StudentLayout({ children }) {
  return (
    <>
      <Navbar />
      {children}
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Trang học sinh — đều bọc trong StudentLayout để có Navbar */}
        <Route path="/" element={<StudentLayout><Home /></StudentLayout>} />
        <Route
          path="/khoa-hoc/:slug"
          element={<StudentLayout><CourseDetail /></StudentLayout>}
        />
        <Route
          path="/bai-hoc/:lessonId"
          element={<StudentLayout><Lesson /></StudentLayout>}
        />
        <Route
          path="/kich-hoat"
          element={<StudentLayout><Activate /></StudentLayout>}
        />
        <Route
          path="/dang-nhap"
          element={<StudentLayout><Login /></StudentLayout>}
        />
        <Route
          path="/khoa-hoc-cua-toi"
          element={<StudentLayout><MyCourses /></StudentLayout>}
        />

        {/* Trang admin — có sidebar riêng, không dùng Navbar */}
        <Route path="/admin/*" element={<AdminApp />} />

        {/* 404 */}
        <Route
          path="*"
          element={<StudentLayout><NotFound /></StudentLayout>}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
