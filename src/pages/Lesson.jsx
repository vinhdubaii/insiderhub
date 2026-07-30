import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getCurrentSession } from '../lib/auth'
import VideoPlayer from '../components/VideoPlayer'
import DriveViewer from '../components/DriveViewer'
import LessonSidebar from '../components/LessonSidebar'

function Lesson() {
  const { lessonId } = useParams()

  const [lesson, setLesson] = useState(null)
  const [lessons, setLessons] = useState([])
  const [hasAccess, setHasAccess] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [courseId, setCourseId] = useState(null)

  useEffect(() => {
    async function loadLesson() {
      setLoading(true)
      setError(null)

      const session = await getCurrentSession()
      const headers = session
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}

      try {
        const res = await fetch(`/api/get-lesson?id=${lessonId}`, { headers })
        const data = await res.json()

        // course_id luôn có trong response (kể cả lỗi 401/403),
        // dùng để tải sidebar + biết dẫn link kích hoạt đúng khoá
        if (data.course_id) {
          setCourseId(data.course_id)
        }

        if (!res.ok) {
          setError(data.error || 'Không thể tải bài học.')
          setHasAccess(false)
        } else {
          setLesson(data)
          setHasAccess(data.has_access)
        }
      } catch (err) {
        console.error('Lỗi tải bài học:', err)
        setError('Có lỗi xảy ra, vui lòng thử lại sau.')
      } finally {
        setLoading(false)
      }
    }

    loadLesson()
  }, [lessonId])

  // Tải danh sách bài học cho sidebar sau khi đã biết course_id
  useEffect(() => {
    if (!courseId) return

    async function loadLessonsList() {
      try {
        const res = await fetch(`/api/get-lessons?course_id=${courseId}`)
        const data = await res.json()
        if (res.ok) {
          setLessons(data.lessons)
        }
      } catch (err) {
        console.error('Lỗi tải danh sách bài học:', err)
      }
    }

    loadLessonsList()
  }, [courseId])

  if (loading) {
    return (
      <div className="page-container">
        <p>Đang tải bài học...</p>
      </div>
    )
  }

  return (
    <div className="lesson-page">
      {lessons.length > 0 && (
        <LessonSidebar
          lessons={lessons}
          currentLessonId={lessonId}
          hasAccess={hasAccess}
        />
      )}

      <div className="lesson-page__content">
        {error && !lesson ? (
          <div className="lesson-page__blocked">
            <p className="error-text">{error}</p>
            <Link to="/kich-hoat" className="btn-activate-small">
              Nhập mã kích hoạt
            </Link>
          </div>
        ) : (
          <>
            <h1>{lesson.title}</h1>
            <VideoPlayer videoId={lesson.youtube_video_id} title={lesson.title} />
            <DriveViewer fileId={lesson.drive_file_id} title={lesson.title} />
          </>
        )}
      </div>
    </div>
  )
}

export default Lesson
