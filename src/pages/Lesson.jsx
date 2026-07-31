import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getCurrentSession } from '../lib/auth'
import VideoPlayer from '../components/VideoPlayer'
import VideoList from '../components/VideoList'
import DocumentButton from '../components/DocumentButton'
import ChapterList from '../components/ChapterList'

function Lesson() {
  const { lessonId } = useParams()

  const [lesson, setLesson] = useState(null)
  const [chapters, setChapters] = useState([])
  const [hasAccess, setHasAccess] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [courseId, setCourseId] = useState(null)
  const [activeVideoId, setActiveVideoId] = useState(null)

  // Tải nội dung bài học đang xem
  useEffect(() => {
    async function loadLesson() {
      setLoading(true)
      setError(null)
      setLesson(null)

      const session = await getCurrentSession()
      const headers = session
        ? { Authorization: `Bearer ${session.access_token}` }
        : {}

      try {
        const res = await fetch(`/api/get-lesson?id=${lessonId}`, { headers })
        const data = await res.json()

        if (data.course_id) {
          setCourseId(data.course_id)
        }

        if (!res.ok) {
          setError(data.error || 'Không thể tải bài học.')
          setHasAccess(false)
        } else {
          setLesson(data)
          setHasAccess(data.has_access)
          // Mặc định phát video đầu tiên (order_index nhỏ nhất)
          if (data.videos && data.videos.length > 0) {
            const sorted = [...data.videos].sort(
              (a, b) => a.order_index - b.order_index
            )
            setActiveVideoId(sorted[0].youtube_video_id)
          }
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

  // Tải cây chương/bài học cho sidebar sau khi biết course_id
  useEffect(() => {
    if (!courseId) return

    async function loadChapters() {
      try {
        const res = await fetch(`/api/get-lessons?course_id=${courseId}`)
        const data = await res.json()
        if (res.ok) {
          setChapters(data.chapters)
        }
      } catch (err) {
        console.error('Lỗi tải mục lục:', err)
      }
    }

    loadChapters()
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
            <VideoPlayer videoId={activeVideoId} title={lesson.title} />

            <h1>{lesson.title}</h1>

            <VideoList
              videos={lesson.videos}
              activeVideoId={activeVideoId}
              onSelect={setActiveVideoId}
            />

            <DocumentButton folderId={lesson.document_folder_id} />
          </>
        )}
      </div>

      {chapters.length > 0 && (
        <ChapterList
          chapters={chapters}
          currentLessonId={lessonId}
          hasAccess={hasAccess}
        />
      )}
    </div>
  )
}

export default Lesson
