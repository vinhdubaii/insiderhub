import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

function Students() {
  const [email, setEmail] = useState('')
  const [students, setStudents] = useState([])
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [courses, setCourses] = useState([])
  const [assigningFor, setAssigningFor] = useState(null) // student id đang gán khoá
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [assignMessage, setAssignMessage] = useState(null)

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

  async function handleSearch(e) {
    e.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    setError(null)
    setSearched(true)

    const session = await getCurrentSession()
    if (!session) {
      setError('Phiên đăng nhập hết hạn.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch(
        `/api/admin/search-student?email=${encodeURIComponent(email.trim())}`,
        { headers: { Authorization: `Bearer ${session.access_token}` } }
      )
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Tìm kiếm thất bại.')
      } else {
        setStudents(data.students)
      }
    } catch (err) {
      console.error('Lỗi tìm học sinh:', err)
      setError('Có lỗi xảy ra.')
    }

    setLoading(false)
  }

  async function handleAssign(studentId) {
    setAssignMessage(null)
    const session = await getCurrentSession()
    if (!session) return

    const res = await fetch('/api/admin/assign-enrollment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ user_id: studentId, course_id: selectedCourseId }),
    })
    const data = await res.json()

    if (!res.ok) {
      setAssignMessage({ type: 'error', text: data.error || 'Gán thất bại.' })
    } else {
      setAssignMessage({ type: 'success', text: 'Đã gán khoá học!' })
      setAssigningFor(null)
      handleSearch({ preventDefault: () => {} }) // reload lại kết quả tìm kiếm
    }
  }

  return (
    <div>
      <h1>Tra cứu học sinh</h1>

      <form onSubmit={handleSearch} className="admin-form">
        <label>
          Tìm theo email (hoặc một phần email)
          <input
            type="text"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vd: vinhdubaii2009@gmail.com"
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? 'Đang tìm...' : 'Tìm kiếm'}
        </button>
      </form>

      {error && <p className="error-text">{error}</p>}

      {searched && !loading && !error && students.length === 0 && (
        <p>Không tìm thấy học sinh nào khớp với email này.</p>
      )}

      {students.map((student) => (
        <div key={student.id} className="admin-student-card">
          <h3>{student.name || '(chưa có tên)'}</h3>
          <p>{student.email}</p>

          <h4>Khoá học đã sở hữu</h4>
          {student.courses.length === 0 ? (
            <p>Chưa sở hữu khoá học nào.</p>
          ) : (
            <ul>
              {student.courses.map((c, i) => (
                <li key={i}>
                  {c.title} — kích hoạt lúc{' '}
                  {new Date(c.activated_at).toLocaleDateString('vi-VN')}
                </li>
              ))}
            </ul>
          )}

          {assigningFor === student.id ? (
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => handleAssign(student.id)}>
                Xác nhận gán
              </button>
              <button type="button" onClick={() => setAssigningFor(null)}>
                Huỷ
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setAssigningFor(student.id)}>
              + Gán khoá học thủ công
            </button>
          )}

          {assignMessage && assigningFor === null && (
            <p className={assignMessage.type === 'success' ? 'success-text' : 'error-text'}>
              {assignMessage.text}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}

export default Students
