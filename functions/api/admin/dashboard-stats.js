// functions/api/admin/dashboard-stats.js
//
// Endpoint: GET /api/admin/dashboard-stats
// Header: Authorization: Bearer <access_token>
//
// Trả về thống kê tổng quan cho Dashboard admin.
// Bắt buộc verify user là admin (có bản ghi trong admin_users) trước khi trả số liệu,
// vì đây là dữ liệu tổng hợp của TOÀN BỘ hệ thống (không phải của riêng user đó).

export async function onRequestGet(context) {
  const { request, env } = context

  const SUPABASE_URL = env.SUPABASE_URL
  const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY

  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    return jsonResponse({ error: 'Server chưa cấu hình đúng.' }, 500)
  }

  const adminCheck = await verifyAdmin(request, SUPABASE_URL, SUPABASE_SECRET_KEY)
  if (!adminCheck.ok) {
    return jsonResponse({ error: adminCheck.error }, adminCheck.status)
  }

  const headers = { apikey: SUPABASE_SECRET_KEY, Prefer: 'count=exact' }

  const [coursesRes, enrollmentsRes, codesRes] = await Promise.all([
    fetch(`${SUPABASE_URL}/rest/v1/courses?select=id`, { headers }),
    fetch(`${SUPABASE_URL}/rest/v1/enrollments?select=id`, { headers }),
    fetch(
      `${SUPABASE_URL}/rest/v1/activation_codes?select=id&is_used=eq.false`,
      { headers }
    ),
  ])

  const getCount = (res) => {
    const contentRange = res.headers.get('content-range') // vd "0-9/25"
    if (!contentRange) return 0
    const total = contentRange.split('/')[1]
    return total ? parseInt(total, 10) : 0
  }

  return jsonResponse({
    courseCount: getCount(coursesRes),
    enrollmentCount: getCount(enrollmentsRes),
    unusedCodeCount: getCount(codesRes),
  })
}

// Hàm dùng chung: verify JWT + kiểm tra có trong bảng admin_users không
async function verifyAdmin(request, SUPABASE_URL, SUPABASE_SECRET_KEY) {
  const authHeader = request.headers.get('Authorization') || ''
  const accessToken = authHeader.replace('Bearer ', '').trim()

  if (!accessToken) {
    return { ok: false, error: 'Chưa đăng nhập.', status: 401 }
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: SUPABASE_SECRET_KEY,
    },
  })

  if (!userRes.ok) {
    return { ok: false, error: 'Phiên đăng nhập không hợp lệ.', status: 401 }
  }

  const user = await userRes.json()
  if (!user.id) {
    return { ok: false, error: 'Không xác định được người dùng.', status: 401 }
  }

  const adminRes = await fetch(
    `${SUPABASE_URL}/rest/v1/admin_users?user_id=eq.${user.id}&select=user_id`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  if (!adminRes.ok) {
    return { ok: false, error: 'Lỗi khi kiểm tra quyền admin.', status: 500 }
  }

  const rows = await adminRes.json()
  if (rows.length === 0) {
    return { ok: false, error: 'Bạn không có quyền admin.', status: 403 }
  }

  return { ok: true, userId: user.id }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
