import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import CourseCard from '../components/CourseCard'

function Home() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function fetchCourses() {
      setLoading(true)
      setError(null)

      // RLS đã giới hạn: chỉ trả về khoá học có is_published = true
      const { data, error } = await supabase
        .from('courses')
        .select('id, title, slug, description, price, thumbnail_url')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Lỗi tải danh sách khoá học:', error.message)
        setError('Không tải được danh sách khoá học. Vui lòng thử lại sau.')
      } else {
        setCourses(data)
      }

      setLoading(false)
    }

    fetchCourses()
  }, [])

  if (loading) {
    return (
      <div className="page-container">
        <p>Đang tải danh sách khoá học...</p>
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
      <h1>Khoá học</h1>

      {courses.length === 0 ? (
        <p>Hiện chưa có khoá học nào được đăng.</p>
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

export default Home
