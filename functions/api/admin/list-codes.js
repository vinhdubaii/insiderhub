// functions/api/admin/list-codes.js
//
// Endpoint: GET /api/admin/list-codes?course_id=<course_id>
// Header: Authorization: Bearer <access_token>
//
// Liệt kê mã kích hoạt theo khoá học, mới nhất trước.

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

  const url = new URL(request.url)
  const courseId = url.searchParams.get('course_id')

  if (!courseId) {
    return jsonResponse({ error: 'Thiếu course_id.' }, 400)
  }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/activation_codes?course_id=eq.${courseId}&select=id,code,is_used,used_at,created_at&order=created_at.desc`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  if (!res.ok) {
    const errText = await res.text()
    console.error('Lỗi list codes:', res.status, errText)
    return jsonResponse({ error: 'Không thể tải danh sách mã.' }, 500)
  }

  const codes = await res.json()
  return jsonResponse({ codes })
}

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
