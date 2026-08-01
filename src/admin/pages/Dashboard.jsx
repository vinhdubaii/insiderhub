import { useEffect, useState } from 'react'
import { getCurrentSession } from '../../lib/auth'

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadStats() {
      setLoading(true)
      setError(null)

      const session = await getCurrentSession()
      if (!session) {
        setError('Chưa đăng nhập.')
        setLoading(false)
        return
      }

      try {
        const res = await fetch('/api/admin/dashboard-stats', {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
        const data = await res.json()

        if (!res.ok) {
          setError(data.error || 'Lỗi khi tải thống kê.')
        } else {
          setStats(data)
        }
      } catch (err) {
        console.error('Lỗi tải dashboard:', err)
        setError('Có lỗi xảy ra, vui lòng thử lại.')
      }

      setLoading(false)
    }

    loadStats()
  }, [])

  if (loading) return <p>Đang tải thống kê...</p>
  if (error) return <p className="error-text">{error}</p>

  return (
    <div>
      <h1>Dashboard</h1>
      <div className="admin-dashboard__stats">
        <div className="admin-dashboard__stat-card">
          <div className="admin-dashboard__stat-number">
            {stats.courseCount}
          </div>
          <div>Khoá học</div>
        </div>
        <div className="admin-dashboard__stat-card">
          <div className="admin-dashboard__stat-number">
            {stats.enrollmentCount}
          </div>
          <div>Lượt kích hoạt</div>
        </div>
        <div className="admin-dashboard__stat-card">
          <div className="admin-dashboard__stat-number">
            {stats.unusedCodeCount}
          </div>
          <div>Mã chưa dùng</div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
