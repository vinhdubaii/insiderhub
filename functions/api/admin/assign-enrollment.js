// functions/api/admin/assign-enrollment.js
//
// Endpoint: POST /api/admin/assign-enrollment
// Header: Authorization: Bearer <access_token>
// Body: { user_id, course_id }
//
// Gán enrollment thủ công (không qua mã kích hoạt) -- dùng khi học sinh
// đã thanh toán nhưng quên gửi mã, hoặc cần hỗ trợ đặc biệt.

export async function onRequestPost(context) {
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

  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400)
  }

  const { user_id, course_id } = body
  if (!user_id || !course_id) {
    return jsonResponse({ error: 'Thiếu user_id hoặc course_id.' }, 400)
  }

  const headers = { apikey: SUPABASE_SECRET_KEY }

  // Kiểm tra đã có enrollment chưa, tránh trùng
  const checkRes = await fetch(
    `${SUPABASE_URL}/rest/v1/enrollments?user_id=eq.${user_id}&course_id=eq.${course_id}&select=id`,
    { headers }
  )
  const checkRows = await checkRes.json()

  if (checkRows.length > 0) {
    return jsonResponse({ error: 'Học sinh đã sở hữu khoá học này rồi.' }, 409)
  }

  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/enrollments`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ user_id, course_id }),
  })

  if (!insertRes.ok) {
    const errText = await insertRes.text()
    console.error('Lỗi gán enrollment:', insertRes.status, errText)
    return jsonResponse({ error: 'Không thể gán khoá học.' }, 500)
  }

  const data = await insertRes.json()
  return jsonResponse({ success: true, enrollment: data[0] })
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
