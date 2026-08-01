// functions/api/admin/revoke-code.js
//
// Endpoint: POST /api/admin/revoke-code
// Header: Authorization: Bearer <access_token>
// Body: { code_id }
//
// Xoá 1 mã kích hoạt CHƯA DÙNG (lỡ tạo nhầm, gửi nhầm...).
// Không cho xoá mã đã dùng, vì sẽ làm mất dấu vết ai đã kích hoạt khoá nào.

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

  const { code_id } = body
  if (!code_id) {
    return jsonResponse({ error: 'Thiếu code_id.' }, 400)
  }

  const headers = { apikey: SUPABASE_SECRET_KEY }

  // Kiểm tra mã chưa dùng trước khi xoá
  const checkRes = await fetch(
    `${SUPABASE_URL}/rest/v1/activation_codes?id=eq.${code_id}&select=is_used`,
    { headers }
  )
  const checkRows = await checkRes.json()

  if (checkRows.length === 0) {
    return jsonResponse({ error: 'Không tìm thấy mã.' }, 404)
  }

  if (checkRows[0].is_used) {
    return jsonResponse({ error: 'Không thể huỷ mã đã được sử dụng.' }, 400)
  }

  const deleteRes = await fetch(
    `${SUPABASE_URL}/rest/v1/activation_codes?id=eq.${code_id}`,
    { method: 'DELETE', headers: { ...headers, Prefer: 'return=minimal' } }
  )

  if (!deleteRes.ok) {
    const errText = await deleteRes.text()
    console.error('Lỗi huỷ mã:', deleteRes.status, errText)
    return jsonResponse({ error: 'Không thể huỷ mã.' }, 500)
  }

  return jsonResponse({ success: true })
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
