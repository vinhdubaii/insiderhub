import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

const emptyLessonForm = {
  id: null,
  title: '',
  order_index: 0,
  is_free_preview: false,
  document_folder_url: '',
}

function Lessons() {
  const [courses, setCourses] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [chapters, setChapters] = useState([])
  const [selectedChapterId, setSelectedChapterId] = useState('')
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)

  const [lessonForm, setLessonForm] = useState(emptyLessonForm)
  const [videoRows, setVideoRows] = useState([]) // [{ label, url }]
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  // Tải danh sách khoá học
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
        if (data.courses.length > 0) setSelectedCourseId(data.courses[0].id)
      }
    }
    loadCourses()
  }, [])

  // Tải chương + bài học khi đổi khoá học
  useEffect(() => {
    if (!selectedCourseId) return
    async function loadChapters() {
      setLoading(true)
      const res = await fetch(`/api/get-lessons?course_id=${selectedCourseId}`)
      const data = await res.json()
      if (res.ok) {
        setChapters(data.chapters)
        if (data.chapters.length > 0) {
          setSelectedChapterId(data.chapters[0].id)
        } else {
          setSelectedChapterId('')
          setLessons([])
        }
      }
      setLoading(false)
    }
    loadChapters()
  }, [selectedCourseId])

  // Cập nhật danh sách bài học khi đổi chương (lấy từ chapters đã tải)
  useEffect(() => {
    const chapter = chapters.find((c) => c.id === selectedChapterId)
    setLessons(chapter ? chapter.lessons : [])
  }, [selectedChapterId, chapters])

  function reloadChapters() {
    if (selectedCourseId) {
      fetch(`/api/get-lessons?course_id=${selectedCourseId}`)
        .then((res) => res.json())
        .then((data) => setChapters(data.chapters))
    }
  }

  function handleNewLesson() {
    setLessonForm(emptyLessonForm)
    setVideoRows([])
    setMessage(null)
  }

  async function handleEditLesson(lesson) {
    setMessage(null)
    const session = await getCurrentSession()
    if (!session) return

    const res = await fetch(`/api/admin/get-lesson-admin?id=${lesson.id}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    const data = await res.json()

    if (res.ok) {
      setLessonForm({
        id: data.lesson.id,
        title: data.lesson.title,
        order_index: data.lesson.order_index,
        is_free_preview: data.lesson.is_free_preview,
        document_folder_url: data.lesson.document_folder_url,
      })
      setVideoRows(data.videos)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  function addVideoRow() {
    setVideoRows((prev) => [...prev, { label: '', url: '' }])
  }

  function updateVideoRow(index, field, value) {
    setVideoRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    )
  }

  function removeVideoRow(index) {
    setVideoRows((prev) => prev.filter((_, i) => i !== index))
  }

  function moveVideoRow(index, direction) {
    setVideoRows((prev) => {
      const newRows = [...prev]
      const targetIndex = index + direction
      if (targetIndex < 0 || targetIndex >= newRows.length) return prev
      ;[newRows[index], newRows[targetIndex]] = [
        newRows[targetIndex],
        newRows[index],
      ]
      return newRows
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!selectedChapterId) {
      setMessage({ type: 'error', text: 'Vui lòng chọn chương trước.' })
      return
    }

    setSaving(true)
    setMessage(null)

    const session = await getCurrentSession()
    if (!session) {
      setMessage({ type: 'error', text: 'Phiên đăng nhập hết hạn.' })
      setSaving(false)
      return
    }

    try {
      // Bước 1: lưu thông tin bài học
      const lessonRes = await fetch('/api/admin/save-lesson', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          ...lessonForm,
          chapter_id: selectedChapterId,
        }),
      })
      const lessonData = await lessonRes.json()

      if (!lessonRes.ok) {
        setMessage({ type: 'error', text: lessonData.error || 'Lưu bài học thất bại.' })
        setSaving(false)
        return
      }

      const savedLessonId = lessonData.lesson.id

      // Bước 2: lưu danh sách video (thay toàn bộ)
      const videosRes = await fetch('/api/admin/save-lesson-videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ lesson_id: savedLessonId, videos: videoRows }),
      })
      const videosData = await videosRes.json()

      if (!videosRes.ok) {
        setMessage({ type: 'error', text: videosData.error || 'Lưu video thất bại.' })
        setSaving(false)
        return
      }

      setMessage({ type: 'success', text: 'Đã lưu bài học!' })
      setLessonForm(emptyLessonForm)
      setVideoRows([])
      reloadChapters()
    } catch (err) {
      console.error('Lỗi lưu bài học:', err)
      setMessage({ type: 'error', text: 'Có lỗi xảy ra.' })
    }

    setSaving(false)
  }

  return (
    <div>
      <h1>Quản lý bài học</h1>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px' }}>
        <label>
          Khoá học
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

        <label>
          Chương
          <select
            value={selectedChapterId}
            onChange={(e) => setSelectedChapterId(e.target.value)}
          >
            {chapters.length === 0 && <option value="">-- Chưa có chương --</option>}
            {[...chapters]
              .sort((a, b) => a.order_index - b.order_index)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
          </select>
        </label>
      </div>

      <form onSubmit={handleSubmit} className="admin-form">
        <h2>{lessonForm.id ? 'Sửa bài học' : 'Tạo bài học mới'}</h2>

        <label>
          Tiêu đề bài học
          <input
            type="text"
            value={lessonForm.title}
            onChange={(e) =>
              setLessonForm((prev) => ({ ...prev, title: e.target.value }))
            }
            required
          />
        </label>

        <label>
          Thứ tự
          <input
            type="number"
            value={lessonForm.order_index}
            onChange={(e) =>
              setLessonForm((prev) => ({
                ...prev,
                order_index: Number(e.target.value),
              }))
            }
          />
        </label>

        <label className="admin-form__checkbox">
          <input
            type="checkbox"
            checked={lessonForm.is_free_preview}
            onChange={(e) =>
              setLessonForm((prev) => ({
                ...prev,
                is_free_preview: e.target.checked,
              }))
            }
          />
          Bài học miễn phí (ai cũng xem được, không cần mua)
        </label>

        <label>
          Link thư mục tài liệu Drive (dán nguyên link, để trống nếu không có)
          <input
            type="text"
            placeholder="https://drive.google.com/drive/folders/..."
            value={lessonForm.document_folder_url}
            onChange={(e) =>
              setLessonForm((prev) => ({
                ...prev,
                document_folder_url: e.target.value,
              }))
            }
          />
        </label>

        <h3>Danh sách video</h3>
        {videoRows.map((row, index) => (
          <div key={index} className="admin-video-row">
            <input
              type="text"
              placeholder="Nhãn (VD: Video lý thuyết)"
              value={row.label}
              onChange={(e) => updateVideoRow(index, 'label', e.target.value)}
            />
            <input
              type="text"
              placeholder="Dán link YouTube (embed/watch/youtu.be đều được)"
              value={row.url}
              onChange={(e) => updateVideoRow(index, 'url', e.target.value)}
            />
            <button
              type="button"
              onClick={() => moveVideoRow(index, -1)}
              disabled={index === 0}
              title="Đưa lên"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => moveVideoRow(index, 1)}
              disabled={index === videoRows.length - 1}
              title="Đưa xuống"
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => removeVideoRow(index)}
              title="Xoá video này"
            >
              🗑
            </button>
          </div>
        ))}
        <button type="button" onClick={addVideoRow}>
          + Thêm video
        </button>

        {message && (
          <p className={message.type === 'success' ? 'success-text' : 'error-text'}>
            {message.text}
          </p>
        )}

        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
          <button type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : lessonForm.id ? 'Cập nhật' : 'Tạo mới'}
          </button>
          {lessonForm.id && (
            <button type="button" onClick={handleNewLesson}>
              Huỷ, tạo mới
            </button>
          )}
        </div>
      </form>

      <h2>Danh sách bài học trong chương</h2>
      {loading ? (
        <p>Đang tải...</p>
      ) : lessons.length === 0 ? (
        <p>Chưa có bài học nào trong chương này.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Thứ tự</th>
              <th>Tiêu đề</th>
              <th>Free preview</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[...lessons]
              .sort((a, b) => a.order_index - b.order_index)
              .map((lesson) => (
                <tr key={lesson.id}>
                  <td>{lesson.order_index}</td>
                  <td>{lesson.title}</td>
                  <td>{lesson.is_free_preview ? 'Có' : 'Không'}</td>
                  <td>
                    <button type="button" onClick={() => handleEditLesson(lesson)}>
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

export default Lessons
