import { supabase } from './supabase'

/**
 * Đăng nhập bằng Google.
 * Supabase sẽ redirect người dùng sang trang Google để chọn tài khoản,
 * sau khi thành công sẽ redirect ngược lại về `redirectTo`.
 */
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  })

  if (error) {
    console.error('Lỗi đăng nhập Google:', error.message)
    throw error
  }

  return data
}

/**
 * Đăng xuất người dùng hiện tại.
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) {
    console.error('Lỗi đăng xuất:', error.message)
    throw error
  }
}

/**
 * Lấy session hiện tại (nếu đã đăng nhập).
 * Trả về null nếu chưa đăng nhập.
 */
export async function getCurrentSession() {
  const { data, error } = await supabase.auth.getSession()
  if (error) {
    console.error('Lỗi lấy session:', error.message)
    return null
  }
  return data.session
}

/**
 * Lấy thông tin user hiện tại (nếu đã đăng nhập).
 * Trả về null nếu chưa đăng nhập.
 */
export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) {
    return null
  }
  return data.user
}

/**
 * Lắng nghe thay đổi trạng thái đăng nhập (login/logout).
 *
 * Cách dùng trong React (useEffect):
 *   useEffect(() => {
 *     const { data: listener } = onAuthStateChange((event, session) => {
 *       setUser(session?.user ?? null)
 *     })
 *     return () => listener.subscription.unsubscribe()
 *   }, [])
 */
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback)
}

/**
 * Kiểm tra user hiện tại có phải admin không.
 * Query bảng admin_users — nếu có bản ghi thì đúng là admin.
 */
export async function isAdmin() {
  const user = await getCurrentUser()
  if (!user) return false

  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error) {
    console.error('Lỗi kiểm tra quyền admin:', error.message)
    return false
  }

  return data !== null
}
