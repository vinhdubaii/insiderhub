// functions/api/admin/save-lesson-videos.js
//
// Endpoint: POST /api/admin/save-lesson-videos
// Header: Authorization: Bearer <access_token>
// Body: { lesson_id, videos: [{ label, url }] }
//
// Thay toàn bộ danh sách video của 1 bài học: xoá hết video cũ,
// rồi chèn lại danh sách mới theo đúng thứ tự gửi lên.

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

  const { lesson_id, videos } = body

  if (!lesson_id) {
    return jsonResponse({ error: 'Thiếu lesson_id.' }, 400)
  }

  const videoList = Array.isArray(videos) ? videos : []

  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  }

  // Bước 1: xoá toàn bộ video cũ của bài học này
  const deleteRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lesson_videos?lesson_id=eq.${lesson_id}`,
    { method: 'DELETE', headers }
  )

  if (!deleteRes.ok) {
    const errText = await deleteRes.text()
    console.error('Lỗi xoá video cũ:', deleteRes.status, errText)
    return jsonResponse({ error: 'Không thể xoá danh sách video cũ.', debug: errText }, 500)
  }

  // Không có video nào để thêm mới -> dừng ở đây, coi như thành công
  if (videoList.length === 0) {
    return jsonResponse({ success: true, videos: [] })
  }

  // Bước 2: chèn lại danh sách video mới, giữ nguyên thứ tự gửi lên
  const rows = videoList
    .map((v, index) => {
      const youtubeId = parseYoutubeId(v.url)
      if (!youtubeId) return null
      return {
        lesson_id,
        youtube_video_id: youtubeId,
        label: v.label || '',
        order_index: index,
      }
    })
    .filter(Boolean)

  if (rows.length === 0) {
    return jsonResponse({ error: 'Không có link video hợp lệ để lưu.' }, 400)
  }

  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/lesson_videos`, {
    method: 'POST',
    headers,
    body: JSON.stringify(rows),
  })

  if (!insertRes.ok) {
    const errText = await insertRes.text()
    console.error('Lỗi lưu video mới:', insertRes.status, errText)
    return jsonResponse({ error: 'Không thể lưu danh sách video.', debug: errText }, 500)
  }

  const data = await insertRes.json()
  return jsonResponse({ success: true, videos: data })
}

/**
 * Tách YouTube video ID từ nhiều dạng link khác nhau:
 * - https://www.youtube.com/embed/VIDEOID
 * - https://www.youtube.com/watch?v=VIDEOID
 * - https://youtu.be/VIDEOID
 * - https://www.youtube-nocookie.com/embed/VIDEOID
 * Trả về null nếu không nhận diện được.
 */
function parseYoutubeId(input) {
  if (!input) return null
  const trimmed = input.trim()

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  const regex =
    /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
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
