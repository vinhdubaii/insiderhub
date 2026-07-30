import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { getCurrentSession } from '../lib/auth'

function Activate() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null) // { type: 'success' | 'error', text: string }
  const [checkingAuth, setCheckingAuth] = useState(true)
  const navigate = useNavigate()

  // Bắt buộc phải đăng nhập mới nhập mã được
  useEffect(() => {
    async function checkAuth() {
      const session = await getCurrentSession()
      if (!session) {
        navigate('/dang-nhap')
      } else {
        setCheckingAuth(false)
      }
    }
    checkAuth()
  }, [navigate])

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const trimmedCode = code.trim()
    if (!trimmedCode) {
      setMessage({ type: 'error', text: 'Vui lòng nhập mã kích hoạt.' })
      setLoading(false)
      return
    }

    // Lấy access token hiện tại để gửi kèm request
    const session = await getCurrentSession()
    if (!session) {
      navigate('/dang-nhap')
      return
    }

    try {
      const res = await fetch('/api/activate-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ code: trimmedCode }),
      })

      const data = await res.json()

      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Kích hoạt thất bại.' })
      } else {
        setMessage({ type: 'success', text: data.message })
        setCode('')
        // Sau 1.5s tự chuyển sang trang khoá học của tôi
        setTimeout(() => {
          navigate('/khoa-hoc-cua-toi')
        }, 1500)
      }
    } catch (err) {
      console.error('Lỗi kích hoạt:', err)
      setMessage({
        type: 'error',
        text: 'Có lỗi xảy ra, vui lòng thử lại sau.',
      })
    } finally {
      setLoading(false)
    }
  }

  if (checkingAuth) {
    return (
      <div className="page-container">
        <p>Đang kiểm tra đăng nhập...</p>
      </div>
    )
  }

  return (
    <div className="page-container activate-page">
      <div className="activate-box">
        <h1>Nhập mã kích hoạt</h1>
        <p>Nhập mã bạn nhận được sau khi thanh toán để mở khoá khoá học.</p>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="VD: HSA-XXXX-XXXX"
            disabled={loading}
            className="activate-input"
          />

          <button type="submit" disabled={loading} className="btn-activate">
            {loading ? 'Đang xử lý...' : 'Kích hoạt'}
          </button>
        </form>

        {message && (
          <p
            className={
              message.type === 'success' ? 'success-text' : 'error-text'
            }
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  )
}

export default Activate
