// functions/api/admin/get-lesson-admin.js
//
// Endpoint: GET /api/admin/get-lesson-admin?id=<lesson_id>
// Header: Authorization: Bearer <access_token>
//
// Lấy đầy đủ dữ liệu 1 bài học để admin sửa (không áp dụng logic
// free-preview/đã mua như get-lesson.js dành cho học sinh).
// Trả về link đầy đủ (không chỉ ID) để admin dễ đọc/sửa lại trên form.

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
  const lessonId = url.searchParams.get('id')

  if (!lessonId) {
    return jsonResponse({ error: 'Thiếu tham số id.' }, 400)
  }

  const lessonRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lessons?id=eq.${lessonId}&select=id,title,chapter_id,order_index,is_free_preview,document_folder_id`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  if (!lessonRes.ok) {
    return jsonResponse({ error: 'Lỗi khi tải bài học.' }, 500)
  }

  const lessonRows = await lessonRes.json()
  if (lessonRows.length === 0) {
    return jsonResponse({ error: 'Không tìm thấy bài học.' }, 404)
  }

  const lesson = lessonRows[0]

  const videosRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lesson_videos?lesson_id=eq.${lessonId}&select=id,youtube_video_id,label,order_index&order=order_index.asc`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  const videos = videosRes.ok ? await videosRes.json() : []

  return jsonResponse({
    lesson: {
      id: lesson.id,
      title: lesson.title,
      chapter_id: lesson.chapter_id,
      order_index: lesson.order_index,
      is_free_preview: lesson.is_free_preview,
      document_folder_url: lesson.document_folder_id
        ? `https://drive.google.com/drive/folders/${lesson.document_folder_id}`
        : '',
    },
    videos: videos.map((v) => ({
      label: v.label,
      url: `https://youtu.be/${v.youtube_video_id}`,
    })),
  })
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
