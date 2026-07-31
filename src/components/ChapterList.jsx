import { useState } from 'react'
import { Link } from 'react-router-dom'

/**
 * Sidebar cây thư mục: Chương (thu gọn/mở rộng) -> Bài học.
 * Bài học đã khoá (chưa mua, không phải free preview) hiện icon khoá, không click được.
 *
 * props:
 *   - chapters: [{ id, title, order_index, lessons: [{ id, title, order_index, is_free_preview }] }]
 *   - currentLessonId: string
 *   - hasAccess: boolean (user đã mua khoá học này chưa)
 */
function ChapterList({ chapters, currentLessonId, hasAccess }) {
  // Mặc định mở chương chứa bài đang xem, các chương khác thu gọn
  const [openChapters, setOpenChapters] = useState(() => {
    const initial = {}
    chapters.forEach((chapter) => {
      const containsCurrent = chapter.lessons.some(
        (l) => l.id === currentLessonId
      )
      initial[chapter.id] = containsCurrent
    })
    return initial
  })

  function toggleChapter(chapterId) {
    setOpenChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }))
  }

  const sortedChapters = [...chapters].sort(
    (a, b) => a.order_index - b.order_index
  )

  return (
    <aside className="chapter-list">
      {sortedChapters.map((chapter) => {
        const isOpen = openChapters[chapter.id]
        const sortedLessons = [...chapter.lessons].sort(
          (a, b) => a.order_index - b.order_index
        )

        return (
          <div key={chapter.id} className="chapter-list__chapter">
            <button
              type="button"
              className="chapter-list__chapter-header"
              onClick={() => toggleChapter(chapter.id)}
            >
              <span className="chapter-list__toggle-icon">
                {isOpen ? '▼' : '▶'}
              </span>
              <span>{chapter.title}</span>
            </button>

            {isOpen && (
              <ul className="chapter-list__lessons">
                {sortedLessons.map((lesson) => {
                  const isLocked = !hasAccess && !lesson.is_free_preview
                  const isActive = lesson.id === currentLessonId

                  if (isLocked) {
                    return (
                      <li
                        key={lesson.id}
                        className="chapter-list__lesson chapter-list__lesson--locked"
                        title="Cần mua khoá học để xem bài này"
                      >
                        <span className="chapter-list__lock-icon">🔒</span>
                        <span>{lesson.title}</span>
                      </li>
                    )
                  }

                  return (
                    <li key={lesson.id}>
                      <Link
                        to={`/bai-hoc/${lesson.id}`}
                        className={
                          isActive
                            ? 'chapter-list__lesson chapter-list__lesson--active'
                            : 'chapter-list__lesson'
                        }
                      >
                        <span className="chapter-list__play-icon">
                          {isActive ? '●' : '○'}
                        </span>
                        <span>{lesson.title}</span>
                        {lesson.is_free_preview && (
                          <span className="chapter-list__free-badge">
                            Miễn phí
                          </span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}

      {!hasAccess && (
        <div className="chapter-list__cta">
          <Link to="/kich-hoat" className="btn-activate-small">
            Nhập mã kích hoạt để mở khoá
          </Link>
        </div>
      )}
    </aside>
  )
}

export default ChapterList
