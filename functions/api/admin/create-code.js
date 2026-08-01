// functions/api/admin/create-code.js
//
// Endpoint: POST /api/admin/create-code
// Header: Authorization: Bearer <access_token>
// Body: { course_id, quantity? } (quantity mặc định 1, tối đa 50/lần)
//
// Tự sinh mã ngẫu nhiên dạng XXXX-XXXX (chữ hoa + số, bỏ ký tự dễ nhầm
// như 0/O, 1/I), insert vào activation_codes, trả về danh sách mã vừa tạo.

const SAFE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // bỏ 0,O,1,I

function generateCode() {
  function randomPart(length) {
    let result = ''
    for (let i = 0; i < length; i++) {
      result += SAFE_CHARS[Math.floor(Math.random() * SAFE_CHARS.length)]
    }
    return result
  }
  return `${randomPart(4)}-${randomPart(4)}`
}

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

  const { course_id, quantity } = body
  const qty = Math.min(Math.max(parseInt(quantity) || 1, 1), 50)

  if (!course_id) {
    return jsonResponse({ error: 'Thiếu course_id.' }, 400)
  }

  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }

  const createdCodes = []

  // Tạo từng mã, thử lại nếu trùng (rất hiếm, nhưng để an toàn)
  for (let i = 0; i < qty; i++) {
    let inserted = false
    let attempts = 0

    while (!inserted && attempts < 5) {
      attempts++
      const code = generateCode()

      const res = await fetch(`${SUPABASE_URL}/rest/v1/activation_codes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ code, course_id, is_used: false }),
      })

      if (res.ok) {
        const data = await res.json()
        createdCodes.push(data[0])
        inserted = true
      } else if (res.status === 409) {
        // Trùng mã (unique constraint) -> thử lại với mã khác
        continue
      } else {
        const errText = await res.text()
        console.error('Lỗi tạo mã:', res.status, errText)
        return jsonResponse({ error: 'Không thể tạo mã kích hoạt.' }, 500)
      }
    }
  }

  return jsonResponse({ success: true, codes: createdCodes })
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
