import { Link } from 'react-router-dom'

/**
 * Sidebar hiển thị danh sách bài học của 1 khoá học.
 * props:
 *   - lessons: [{ id, title, order_index, is_free_preview }]
 *   - currentLessonId: string (id bài học đang xem, để highlight)
 *   - hasAccess: boolean (user đã mua khoá học này chưa)
 *   - courseTitle: string (tên khoá học, hiện ở đầu sidebar)
 */
function LessonSidebar({ lessons, currentLessonId, hasAccess, courseTitle }) {
  const sortedLessons = [...lessons].sort(
    (a, b) => a.order_index - b.order_index
  )

  return (
    <aside className="lesson-sidebar">
      {courseTitle && (
        <div className="lesson-sidebar__header">
          <h3>{courseTitle}</h3>
        </div>
      )}

      <ul className="lesson-sidebar__list">
        {sortedLessons.map((lesson) => {
          const isLocked = !hasAccess && !lesson.is_free_preview
          const isActive = lesson.id === currentLessonId

          if (isLocked) {
            return (
              <li
                key={lesson.id}
                className="lesson-sidebar__item lesson-sidebar__item--locked"
                title="Cần mua khoá học để xem bài này"
              >
                <span className="lesson-sidebar__lock-icon">🔒</span>
                <span className="lesson-sidebar__title">{lesson.title}</span>
              </li>
            )
          }

          return (
            <li key={lesson.id}>
              <Link
                to={`/bai-hoc/${lesson.id}`}
                className={
                  isActive
                    ? 'lesson-sidebar__item lesson-sidebar__item--active'
                    : 'lesson-sidebar__item'
                }
              >
                <span className="lesson-sidebar__play-icon">▶</span>
                <span className="lesson-sidebar__title">{lesson.title}</span>
                {lesson.is_free_preview && (
                  <span className="lesson-sidebar__free-badge">Miễn phí</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>

      {!hasAccess && (
        <div className="lesson-sidebar__cta">
          <Link to="/kich-hoat" className="btn-activate-small">
            Nhập mã kích hoạt để mở khoá
          </Link>
        </div>
      )}
    </aside>
  )
}

export default LessonSidebar
