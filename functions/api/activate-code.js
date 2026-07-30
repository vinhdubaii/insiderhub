// functions/api/activate-code.js
//
// Endpoint: POST /api/activate-code
// Body: { code: string }
// Header: Authorization: Bearer <access_token của user đang đăng nhập>
//
// Luồng xử lý:
// 1. Verify JWT từ header Authorization -> lấy user_id
// 2. Query activation_codes tìm mã tương ứng, is_used = false
// 3. Nếu hợp lệ: insert enrollments + set is_used = true
// 4. Trả kết quả JSON về client

export async function onRequestPost(context) {
  const { request, env } = context

  const SUPABASE_URL = env.SUPABASE_URL
  const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY

  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    return jsonResponse(
      { error: 'Server chưa cấu hình đúng biến môi trường.' },
      500
    )
  }

  // ---- Bước 1: Lấy JWT từ header, verify user ----
  const authHeader = request.headers.get('Authorization') || ''
  const accessToken = authHeader.replace('Bearer ', '').trim()

  if (!accessToken) {
    return jsonResponse({ error: 'Chưa đăng nhập.' }, 401)
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: SUPABASE_SECRET_KEY,
    },
  })

  if (!userRes.ok) {
    return jsonResponse({ error: 'Phiên đăng nhập không hợp lệ.' }, 401)
  }

  const user = await userRes.json()
  const userId = user.id

  if (!userId) {
    return jsonResponse({ error: 'Không xác định được người dùng.' }, 401)
  }

  // ---- Bước 2: Đọc body, lấy mã kích hoạt ----
  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400)
  }

  const code = (body.code || '').trim()

  if (!code) {
    return jsonResponse({ error: 'Vui lòng nhập mã kích hoạt.' }, 400)
  }

  // ---- Bước 3: Query activation_codes bằng service key (bypass RLS) ----
  const codeRes = await fetch(
    `${SUPABASE_URL}/rest/v1/activation_codes?code=eq.${encodeURIComponent(
      code
    )}&select=id,course_id,is_used`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      },
    }
  )

  if (!codeRes.ok) {
    return jsonResponse({ error: 'Lỗi khi kiểm tra mã kích hoạt.' }, 500)
  }

  const codeRows = await codeRes.json()

  if (codeRows.length === 0) {
    return jsonResponse({ error: 'Mã kích hoạt không tồn tại.' }, 404)
  }

  const activationCode = codeRows[0]

  if (activationCode.is_used) {
    return jsonResponse({ error: 'Mã kích hoạt đã được sử dụng.' }, 409)
  }

  // ---- Bước 4: Kiểm tra user đã mua khoá này chưa (tránh trùng) ----
  const existingRes = await fetch(
    `${SUPABASE_URL}/rest/v1/enrollments?user_id=eq.${userId}&course_id=eq.${activationCode.course_id}&select=id`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      },
    }
  )

  const existingRows = await existingRes.json()

  if (existingRows.length > 0) {
    return jsonResponse(
      { error: 'Bạn đã sở hữu khoá học này rồi.' },
      409
    )
  }

  // ---- Bước 5: Insert enrollment ----
  const enrollRes = await fetch(`${SUPABASE_URL}/rest/v1/enrollments`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({
      user_id: userId,
      course_id: activationCode.course_id,
    }),
  })

  if (!enrollRes.ok) {
    const errText = await enrollRes.text()
    console.error('Lỗi insert enrollment:', errText)
    return jsonResponse({ error: 'Không thể kích hoạt khoá học.' }, 500)
  }

  // ---- Bước 6: Đánh dấu mã đã dùng ----
  const updateCodeRes = await fetch(
    `${SUPABASE_URL}/rest/v1/activation_codes?id=eq.${activationCode.id}`,
    {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_SECRET_KEY,
        Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        is_used: true,
        used_by: userId,
        used_at: new Date().toISOString(),
      }),
    }
  )

  if (!updateCodeRes.ok) {
    // Enrollment đã tạo thành công, chỉ lỗi ở bước đánh dấu mã —
    // không rollback vì user đã có quyền truy cập khoá học rồi,
    // chỉ log lỗi để sau này kiểm tra thủ công
    console.error('Lỗi đánh dấu mã đã dùng, nhưng enrollment đã tạo thành công.')
  }

  return jsonResponse({
    success: true,
    message: 'Kích hoạt khoá học thành công!',
    course_id: activationCode.course_id,
  })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
