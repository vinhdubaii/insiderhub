// functions/api/admin/save-lesson.js
//
// Endpoint: POST /api/admin/save-lesson
// Header: Authorization: Bearer <access_token>
// Body: { id?, chapter_id, title, order_index, is_free_preview, document_folder_url }
//
// document_folder_url: link Drive folder đầy đủ do admin dán vào (hoặc rỗng).
// Server tự tách ra folder ID, không lưu nguyên URL.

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

  const { id, chapter_id, title, order_index, is_free_preview, document_folder_url } = body

  if (!chapter_id || !title) {
    return jsonResponse({ error: 'Thiếu chapter_id hoặc tiêu đề.' }, 400)
  }

  const documentFolderId = parseDriveFolderId(document_folder_url)

  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }

  // Bảng lessons yêu cầu course_id (NOT NULL) -> tra từ chapter_id
  const chapterRes = await fetch(
    `${SUPABASE_URL}/rest/v1/chapters?id=eq.${chapter_id}&select=course_id`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  if (!chapterRes.ok) {
    return jsonResponse({ error: 'Không thể xác định khoá học của chương này.' }, 500)
  }

  const chapterRows = await chapterRes.json()
  if (chapterRows.length === 0) {
    return jsonResponse({ error: 'Chương không tồn tại.' }, 400)
  }

  const course_id = chapterRows[0].course_id

  const payload = {
    course_id,
    chapter_id,
    title,
    order_index: order_index ?? 0,
    is_free_preview: !!is_free_preview,
    document_folder_id: documentFolderId,
  }

  let res
  if (id) {
    res = await fetch(`${SUPABASE_URL}/rest/v1/lessons?id=eq.${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(payload),
    })
  } else {
    res = await fetch(`${SUPABASE_URL}/rest/v1/lessons`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    })
  }

  if (!res.ok) {
    const errText = await res.text()
    console.error('Lỗi lưu bài học:', res.status, errText)
    return jsonResponse({ error: 'Không thể lưu bài học.', debug: errText }, 500)
  }

  const data = await res.json()
  return jsonResponse({ success: true, lesson: data[0] })
}

function parseDriveFolderId(input) {
  if (!input) return null
  const trimmed = input.trim()
  if (!trimmed) return null
  if (!trimmed.includes('/') && trimmed.length > 15) return trimmed
  const regex = /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/
  const match = trimmed.match(regex)
  return match ? match[1] : null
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
