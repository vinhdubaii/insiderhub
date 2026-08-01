import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

function ActivationCodes() {
  const [courses, setCourses] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [codes, setCodes] = useState([])
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState(1)
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState(null)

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

  async function loadCodes() {
    if (!selectedCourseId) return
    setLoading(true)
    const session = await getCurrentSession()
    if (!session) return

    const res = await fetch(`/api/admin/list-codes?course_id=${selectedCourseId}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    const data = await res.json()
    if (res.ok) setCodes(data.codes)
    setLoading(false)
  }

  useEffect(() => {
    loadCodes()
  }, [selectedCourseId])

  async function handleGenerate() {
    setGenerating(true)
    setMessage(null)

    const session = await getCurrentSession()
    if (!session) {
      setMessage({ type: 'error', text: 'Phiên đăng nhập hết hạn.' })
      setGenerating(false)
      return
    }

    try {
      const res = await fetch('/api/admin/create-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ course_id: selectedCourseId, quantity }),
      })
      const data = await res.json()

      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Tạo mã thất bại.' })
      } else {
        setMessage({
          type: 'success',
          text: `Đã tạo ${data.codes.length} mã mới!`,
        })
        loadCodes()
      }
    } catch (err) {
      console.error('Lỗi tạo mã:', err)
      setMessage({ type: 'error', text: 'Có lỗi xảy ra.' })
    }

    setGenerating(false)
  }

  async function handleRevoke(codeId) {
    if (!confirm('Huỷ mã này? Không thể hoàn tác.')) return

    const session = await getCurrentSession()
    if (!session) return

    const res = await fetch('/api/admin/revoke-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ code_id: codeId }),
    })
    const data = await res.json()

    if (!res.ok) {
      alert(data.error || 'Không thể huỷ mã.')
    } else {
      loadCodes()
    }
  }

  function copyCode(code) {
    navigator.clipboard.writeText(code)
  }

  return (
    <div>
      <h1>Mã kích hoạt</h1>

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

      <div className="admin-form" style={{ marginTop: '16px' }}>
        <label>
          Số lượng mã cần tạo
          <input
            type="number"
            min="1"
            max="50"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </label>

        {message && (
          <p className={message.type === 'success' ? 'success-text' : 'error-text'}>
            {message.text}
          </p>
        )}

        <button type="button" onClick={handleGenerate} disabled={generating}>
          {generating ? 'Đang tạo...' : 'Tạo mã mới'}
        </button>
      </div>

      <h2>Danh sách mã</h2>
      {loading ? (
        <p>Đang tải...</p>
      ) : codes.length === 0 ? (
        <p>Chưa có mã nào cho khoá học này.</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Mã</th>
              <th>Trạng thái</th>
              <th>Ngày tạo</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {codes.map((code) => (
              <tr key={code.id}>
                <td>
                  <code>{code.code}</code>
                </td>
                <td>{code.is_used ? 'Đã dùng' : 'Chưa dùng'}</td>
                <td>{new Date(code.created_at).toLocaleDateString('vi-VN')}</td>
                <td style={{ display: 'flex', gap: '8px' }}>
                  {!code.is_used && (
                    <>
                      <button type="button" onClick={() => copyCode(code.code)}>
                        Copy
                      </button>
                      <button type="button" onClick={() => handleRevoke(code.id)}>
                        Huỷ
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default ActivationCodes
