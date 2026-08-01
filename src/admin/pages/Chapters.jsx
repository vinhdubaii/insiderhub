import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

const emptyForm = { id: null, title: '', order_index: 0 }

function Chapters() {
  const [courses, setCourses] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [chapters, setChapters] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  // Tải danh sách khoá học để chọn
  useEffect(() => {
    async function loadCourses() {
      const session = await getCurrentSession()
      if (!session) return
      const res = await fetch('/api/admin/list-courses', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (res.ok) {
        setCourses(data.courses)
        if (data.courses.length > 0) {
          setSelectedCourseId(data.courses[0].id)
        } else {
          setLoading(false)
        }
      }
    }
    loadCourses()
  }, [])

  async function loadChapters(courseId) {
    setLoading(true)
    const res = await fetch(`/api/get-lessons?course_id=${courseId}`)
    const data = await res.json()
    if (res.ok) {
      setChapters(data.chapters)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (selectedCourseId) {
      loadChapters(selectedCourseId)
    }
  }, [selectedCourseId])

  function handleEdit(chapter) {
    setForm({ id: chapter.id, title: chapter.title, order_index: chapter.order_index })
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
      const res = await fetch('/api/admin/save-chapter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ ...form, course_id: selectedCourseId }),
      })
      const data = await res.json()

      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Lưu thất bại.' })
      } else {
        setMessage({ type: 'success', text: 'Đã lưu chương!' })
        setForm(emptyForm)
        loadChapters(selectedCourseId)
      }
    } catch (err) {
      console.error('Lỗi lưu chương:', err)
      setMessage({ type: 'error', text: 'Có lỗi xảy ra.' })
    }

    setSaving(false)
  }

  return (
    <div>
      <h1>Quản lý chương</h1>

      <label>
        Chọn khoá học
        <select
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} {c.is_published ? '' : '(Nháp)'}
            </option>
          ))}
        </select>
      </label>

      {selectedCourseId && (
        <>
          <form onSubmit={handleSubmit} className="admin-form">
            <h2>{form.id ? 'Sửa chương' : 'Tạo chương mới'}</h2>

            <label>
              Tên chương
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
              />
            </label>

            <label>
              Thứ tự
              <input
                type="number"
                value={form.order_index}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    order_index: Number(e.target.value),
                  }))
                }
              />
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

          <h2>Danh sách chương</h2>
          {loading ? (
            <p>Đang tải...</p>
          ) : chapters.length === 0 ? (
            <p>Chưa có chương nào cho khoá học này.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Thứ tự</th>
                  <th>Tên chương</th>
                  <th>Số bài học</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {[...chapters]
                  .sort((a, b) => a.order_index - b.order_index)
                  .map((chapter) => (
                    <tr key={chapter.id}>
                      <td>{chapter.order_index}</td>
                      <td>{chapter.title}</td>
                      <td>{chapter.lessons.length}</td>
                      <td>
                        <button type="button" onClick={() => handleEdit(chapter)}>
                          Sửa
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}

export default Chapters
