import { Link } from 'react-router-dom'

/**
 * Hiển thị 1 khoá học dạng card, dùng trong trang Home và MyCourses.
 * props:
 *   - course: { id, title, slug, description, price, thumbnail_url }
 */
function CourseCard({ course }) {
  const { slug, title, description, price, thumbnail_url } = course

  const formattedPrice = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(price)

  return (
    <Link to={`/khoa-hoc/${slug}`} className="course-card">
      <div className="course-card__thumbnail">
        {thumbnail_url ? (
          <img src={thumbnail_url} alt={title} />
        ) : (
          <div className="course-card__thumbnail-placeholder">📚</div>
        )}
      </div>

      <div className="course-card__content">
        <h3 className="course-card__title">{title}</h3>
        {description && (
          <p className="course-card__description">{description}</p>
        )}
        <div className="course-card__price">{formattedPrice}</div>
      </div>
    </Link>
  )
}

export default CourseCard
