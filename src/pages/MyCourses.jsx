import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession } from '../lib/auth'
import CourseCard from '../components/CourseCard'

function MyCourses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    async function loadMyCourses() {
      setLoading(true)
      setError(null)

      const session = await getCurrentSession()
      if (!session) {
        navigate('/dang-nhap')
        return
      }

      // Lấy danh sách course_id từ enrollments của user hiện tại,
      // join sang courses để lấy đầy đủ thông tin hiển thị.
      // RLS: enrollments chỉ cho xem của chính mình (đã có policy),
      // courses cho xem nếu is_published = true (đã có policy).
      const { data, error: fetchError } = await supabase
        .from('enrollments')
        .select('course_id, courses (id, title, slug, description, price, thumbnail_url)')
        .eq('user_id', session.user.id)

      if (fetchError) {
        console.error('Lỗi tải khoá học đã mua:', fetchError.message)
        setError('Không tải được danh sách khoá học. Vui lòng thử lại sau.')
      } else {
        // data là mảng enrollment, mỗi phần tử có field "courses" lồng bên trong
        const courseList = data
          .map((row) => row.courses)
          .filter((c) => c !== null)
        setCourses(courseList)
      }

      setLoading(false)
    }

    loadMyCourses()
  }, [navigate])

  if (loading) {
    return (
      <div className="page-container">
        <p>Đang tải khoá học của bạn...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="page-container">
        <p className="error-text">{error}</p>
      </div>
    )
  }

  return (
    <div className="page-container">
      <h1>Khoá học của tôi</h1>

      {courses.length === 0 ? (
        <div className="my-courses__empty">
          <p>Bạn chưa sở hữu khoá học nào.</p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <Link to="/" className="btn-activate-small">
              Xem danh sách khoá học
            </Link>
            <Link to="/kich-hoat" className="btn-activate-small">
              Nhập mã kích hoạt
            </Link>
          </div>
        </div>
      ) : (
        <div className="course-grid">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  )
}

export default MyCourses
