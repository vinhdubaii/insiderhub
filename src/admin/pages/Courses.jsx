import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

const emptyForm = {
  id: null,
  title: '',
  slug: '',
  description: '',
  price: 0,
  thumbnail_url: '',
  is_published: false,
}

function Courses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [loadError, setLoadError] = useState(null)

  async function loadCourses() {
    setLoading(true)
    setLoadError(null)

    const session = await getCurrentSession()
    if (!session) {
      setLoadError('Phiên đăng nhập hết hạn.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/admin/list-courses', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()

      if (!res.ok) {
        setLoadError(data.error || 'Không tải được danh sách khoá học.')
      } else {
        setCourses(data.courses)
      }
    } catch (err) {
      console.error('Lỗi tải danh sách khoá học:', err)
      setLoadError('Có lỗi xảy ra, vui lòng thử lại.')
    }

    setLoading(false)
  }

  useEffect(() => {
    loadCourses()
  }, [])

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleEdit(course) {
    setForm({
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description || '',
      price: course.price,
      thumbnail_url: course.thumbnail_url || '',
      is_published: course.is_published,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleNew() {
    setForm(emptyForm)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    const session = await getCurrentSession()
    if (!session) {
      setMessage({ type: 'error', text: 'Phiên đăng nhập hết hạn.' })
      setSaving(false)
      return
    }

    try {
      const res = await fetch('/api/admin/save-course', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Lưu thất bại.' })
      } else {
        setMessage({ type: 'success', text: 'Đã lưu khoá học!' })
        setForm(emptyForm)
        loadCourses()
      }
    } catch (err) {
      console.error('Lỗi lưu khoá học:', err)
      setMessage({ type: 'error', text: 'Có lỗi xảy ra.' })
    }

    setSaving(false)
  }

  return (
    <div>
      <h1>Quản lý khoá học</h1>

      <form onSubmit={handleSubmit} className="admin-form">
        <h2>{form.id ? 'Sửa khoá học' : 'Tạo khoá học mới'}</h2>

        <label>
          Tiêu đề
          <input
            type="text"
            value={form.title}
            onChange={(e) => handleChange('title', e.target.value)}
            required
          />
        </label>

        <label>
          Slug (dùng trong URL, vd: toan-12-on-thi)
          <input
            type="text"
            value={form.slug}
            onChange={(e) => handleChange('slug', e.target.value)}
            required
          />
        </label>

        <label>
          Mô tả
          <textarea
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
          />
        </label>

        <label>
          Giá (VNĐ)
          <input
            type="number"
            value={form.price}
            onChange={(e) => handleChange('price', Number(e.target.value))}
          />
        </label>

        <label>
          Link ảnh thumbnail (tuỳ chọn)
          <input
            type="text"
            value={form.thumbnail_url}
            onChange={(e) => handleChange('thumbnail_url', e.target.value)}
          />
        </label>

        <label className="admin-form__checkbox">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) => handleChange('is_published', e.target.checked)}
          />
          Công khai (học sinh xem được)
        </label>

        {message && (
          <p className={message.type === 'success' ? 'success-text' : 'error-text'}>
            {message.text}
          </p>
        )}

        <div style={{ display: 'flex', gap: '12px' }}>
          <button type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : form.id ? 'Cập nhật' : 'Tạo mới'}
          </button>
          {form.id && (
            <button type="button" onClick={handleNew}>
              Huỷ, tạo mới
            </button>
          )}
        </div>
      </form>

      <h2>Danh sách khoá học</h2>
      {loading ? (
        <p>Đang tải...</p>
      ) : loadError ? (
        <p className="error-text">{loadError}</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Tiêu đề</th>
              <th>Slug</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => (
              <tr key={course.id}>
                <td>{course.title}</td>
                <td>{course.slug}</td>
                <td>{course.price.toLocaleString('vi-VN')}đ</td>
                <td>{course.is_published ? 'Công khai' : 'Nháp'}</td>
                <td>
                  <button type="button" onClick={() => handleEdit(course)}>
                    Sửa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default Courses
