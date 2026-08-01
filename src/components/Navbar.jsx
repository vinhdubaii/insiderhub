import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { onAuthStateChange, signOut } from '../lib/auth'

// Icon SVG inline, không cần cài thêm thư viện
const icons = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 9.5 12 3l9 6.5" />
      <path d="M5 10v10h14V10" />
    </svg>
  ),
  graduationCap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 9.5 12 5l10 4.5-10 4.5-10-4.5Z" />
      <path d="M6 12v5c0 1.5 2.5 3 6 3s6-1.5 6-3v-5" />
    </svg>
  ),
  key: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="8" cy="15" r="4" />
      <path d="m10.5 12.5 8-8" />
      <path d="m16 7 2 2" />
      <path d="m18.5 4.5 2 2" />
    </svg>
  ),
  gear: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  ),
}

function Navbar() {
  const [user, setUser] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const { data: listener } = onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function handleSignOut() {
    await signOut()
    setMenuOpen(false)
    navigate('/')
  }

  const displayName =
    user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email

  return (
    <header className="navbar">
      <Link to="/" className="navbar__logo">
        Insider EDU
      </Link>

      <nav className="navbar__links">
        <Link to="/" className="navbar__link" title="Trang chủ">
          {icons.home}
        </Link>
        <Link
          to="/khoa-hoc-cua-toi"
          className="navbar__link"
          title="Khoá học của tôi"
        >
          {icons.graduationCap}
        </Link>
        <Link to="/kich-hoat" className="navbar__link" title="Kích hoạt">
          {icons.key}
        </Link>
        <Link to="/admin" className="navbar__link" title="Admin">
          {icons.gear}
        </Link>

        {user ? (
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="navbar__user"
              onClick={() => setMenuOpen((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                fontWeight: 500,
              }}
            >
              {displayName}
            </button>
            {menuOpen && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '130%',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '6px',
                  minWidth: '140px',
                  zIndex: 100,
                }}
              >
                <button
                  type="button"
                  onClick={handleSignOut}
                  style={{
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                    padding: '8px 10px',
                    fontWeight: 500,
                  }}
                >
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/dang-nhap" className="navbar__link" style={{ display: 'inline' }}>
            Đăng nhập
          </Link>
        )}
      </nav>
    </header>
  )
}

export default Navbar
