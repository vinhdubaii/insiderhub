import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithGoogle, getCurrentUser } from '../lib/auth'

function Login() {
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  // Nếu đã đăng nhập rồi, tự động chuyển sang trang "Khoá học của tôi"
  useEffect(() => {
    async function checkSession() {
      const user = await getCurrentUser()
      if (user) {
        navigate('/khoa-hoc-cua-toi')
      } else {
        setCheckingSession(false)
      }
    }
    checkSession()
  }, [navigate])

  async function handleGoogleLogin() {
    setLoading(true)
    setError(null)
    try {
      await signInWithGoogle()
      // Không cần điều hướng thủ công ở đây —
      // signInWithGoogle sẽ redirect cả trang sang Google,
      // sau khi thành công Supabase tự đưa người dùng quay lại web
    } catch (err) {
      setError('Đăng nhập thất bại. Vui lòng thử lại.')
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="page-container">
        <p>Đang kiểm tra phiên đăng nhập...</p>
      </div>
    )
  }

  return (
    <div className="page-container login-page">
      <div className="login-box">
        <h1>Đăng nhập</h1>
        <p>Đăng nhập bằng tài khoản Google để mua và học các khoá học.</p>

        {error && <p className="error-text">{error}</p>}

        <button
          className="btn-google-login"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          {loading ? 'Đang chuyển hướng...' : 'Đăng nhập bằng Google'}
        </button>
      </div>
    </div>
  )
}

export default Login
