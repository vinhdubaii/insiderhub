import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCurrentSession, isAdmin } from '../../lib/auth'

/**
 * Bọc quanh toàn bộ nhánh /admin/*.
 * Chặn nếu chưa đăng nhập, hoặc đăng nhập rồi nhưng không có quyền admin
 * (không có bản ghi trong bảng admin_users).
 */
function AdminGuard({ children }) {
  const [status, setStatus] = useState('checking') // 'checking' | 'allowed' | 'denied'

  useEffect(() => {
    async function check() {
      const session = await getCurrentSession()
      if (!session) {
        setStatus('denied')
        return
      }
      const adminStatus = await isAdmin()
      setStatus(adminStatus ? 'allowed' : 'denied')
    }
    check()
  }, [])

  if (status === 'checking') {
    return (
      <div className="page-container">
        <p>Đang kiểm tra quyền truy cập...</p>
      </div>
    )
  }

  if (status === 'denied') {
    return (
      <div className="page-container">
        <h2>Không có quyền truy cập</h2>
        <p>Bạn cần đăng nhập bằng tài khoản quản trị để vào khu vực này.</p>
        <Link to="/dang-nhap" className="btn-activate-small">
          Đăng nhập
        </Link>
      </div>
    )
  }

  return children
}

export default AdminGuard
