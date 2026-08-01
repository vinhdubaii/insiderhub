import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession } from '../lib/auth'

function CourseDetail() {
  const { slug } = useParams()

  const [course, setCourse] = useState(null)
  const [chapters, setChapters] = useState([])
  const [hasAccess, setHasAccess] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [firstLessonId, setFirstLessonId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function loadCourse() {
      setLoading(true)
      setError(null)

      // 1. Lấy thông tin khoá học theo slug (RLS chỉ cho thấy khoá đã publish)
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .select('id, title, slug, description, price, thumbnail_url')
        .eq('slug', slug)
        .maybeSingle()

      if (courseError || !courseData) {
        setError('Không tìm thấy khoá học.')
        setLoading(false)
        return
      }

      setCourse(courseData)

      // 2. Lấy mục lục (chương + bài học) qua function
      try {
        const res = await fetch(`/api/get-lessons?course_id=${courseData.id}`)
        const data = await res.json()
        if (res.ok) {
          setChapters(data.chapters)
          // Lưu lại id bài học đầu tiên để dẫn link "Vào học"
          const sortedChapters = [...data.chapters].sort(
            (a, b) => a.order_index - b.order_index
          )
          const firstChapterWithLessons = sortedChapters.find(
            (c) => c.lessons.length > 0
          )
          if (firstChapterWithLessons) {
            const sortedLessons = [...firstChapterWithLessons.lessons].sort(
              (a, b) => a.order_index - b.order_index
            )
            setFirstLessonId(sortedLessons[0].id)
          }
        }
      } catch (err) {
        console.error('Lỗi tải mục lục:', err)
      }

      // 3. Kiểm tra đăng nhập + đã mua chưa
      const session = await getCurrentSession()
      if (session) {
        setIsLoggedIn(true)
        const { data: enrollData } = await supabase
          .from('enrollments')
          .select('id')
          .eq('course_id', courseData.id)
          .eq('user_id', session.user.id)
          .maybeSingle()

        setHasAccess(!!enrollData)
      }

      setLoading(false)
    }

    loadCourse()
  }, [slug])

  if (loading) {
    return (
      <div className="page-container">
        <p>Đang tải khoá học...</p>
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="page-container">
        <p className="error-text">{error || 'Không tìm thấy khoá học.'}</p>
        <Link to="/">Về trang chủ</Link>
      </div>
    )
  }

  const formattedPrice = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(course.price)

  const sortedChapters = [...chapters].sort(
    (a, b) => a.order_index - b.order_index
  )

  return (
    <div className="page-container course-detail">
      {course.thumbnail_url && (
        <img
          src={course.thumbnail_url}
          alt={course.title}
          className="course-detail__thumbnail"
        />
      )}

      <h1>{course.title}</h1>
      {course.description && <p>{course.description}</p>}
      <p className="course-detail__price">{formattedPrice}</p>

      {/* CTA */}
      {hasAccess ? (
        <Link
          to={firstLessonId ? `/bai-hoc/${firstLessonId}` : '#'}
          className="btn-activate-small"
        >
          Vào học
        </Link>
      ) : isLoggedIn ? (
        <Link to="/kich-hoat" className="btn-activate-small">
          Nhập mã kích hoạt
        </Link>
      ) : (
        <Link to="/dang-nhap" className="btn-activate-small">
          Đăng nhập để mua khoá học
        </Link>
      )}

      {/* Mục lục preview */}
      <div className="course-detail__curriculum">
        <h2>Nội dung khoá học</h2>
        {sortedChapters.length === 0 ? (
          <p>Chương trình học đang được cập nhật.</p>
        ) : (
          sortedChapters.map((chapter) => (
            <div key={chapter.id} className="course-detail__chapter">
              <h3>{chapter.title}</h3>
              <ul>
                {[...chapter.lessons]
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((lesson) => {
                    const isLocked = !hasAccess && !lesson.is_free_preview
                    return (
                      <li key={lesson.id}>
                        {isLocked ? (
                          <span className="course-detail__lesson-locked">
                            🔒 {lesson.title}
                          </span>
                        ) : (
                          <Link to={`/bai-hoc/${lesson.id}`}>
                            ▶ {lesson.title}
                            {lesson.is_free_preview && (
                              <span className="chapter-list__free-badge">
                                {' '}
                                Miễn phí
                              </span>
                            )}
                          </Link>
                        )}
                      </li>
                    )
                  })}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default CourseDetail
