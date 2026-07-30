// functions/api/get-lesson.js
//
// Endpoint: GET /api/get-lesson?id=<lesson_id>
// Header: Authorization: Bearer <access_token> (tuỳ chọn - free preview không cần)
//
// Luồng xử lý:
// 1. Query lesson theo id, lấy course_id + is_free_preview
// 2. Nếu is_free_preview = true -> trả về video_id/drive_id luôn
// 3. Nếu không -> verify JWT, kiểm tra enrollments -> có thì trả, không thì chặn (403)
//
// LƯU Ý: course_id luôn được trả về (kể cả khi bị chặn 403), để frontend biết
// dẫn link "kích hoạt" đúng khoá học và gọi được /api/get-lessons cho sidebar.
//
// Secret key mới chỉ gửi qua header "apikey", KHÔNG dùng Authorization: Bearer.

export async function onRequestGet(context) {
  const { request, env } = context

  const SUPABASE_URL = env.SUPABASE_URL
  const SUPABASE_SECRET_KEY = env.SUPABASE_SECRET_KEY

  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
    return jsonResponse(
      { error: 'Server chưa cấu hình đúng biến môi trường.' },
      500
    )
  }

  const url = new URL(request.url)
  const lessonId = url.searchParams.get('id')

  if (!lessonId) {
    return jsonResponse({ error: 'Thiếu tham số id bài học.' }, 400)
  }

  const lessonRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lessons?id=eq.${encodeURIComponent(
      lessonId
    )}&select=id,course_id,title,youtube_video_id,drive_file_id,is_free_preview`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!lessonRes.ok) {
    const errText = await lessonRes.text()
    console.error('Lỗi query lesson:', lessonRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi tải bài học.' }, 500)
  }

  const lessonRows = await lessonRes.json()

  if (lessonRows.length === 0) {
    return jsonResponse({ error: 'Không tìm thấy bài học.' }, 404)
  }

  const lesson = lessonRows[0]

  // ---- Free preview: trả về luôn, không cần check gì thêm ----
  if (lesson.is_free_preview) {
    return jsonResponse({
      id: lesson.id,
      course_id: lesson.course_id,
      title: lesson.title,
      youtube_video_id: lesson.youtube_video_id,
      drive_file_id: lesson.drive_file_id,
      has_access: true,
    })
  }

  // ---- Không free -> bắt buộc đăng nhập + đã mua khoá ----
  const authHeader = request.headers.get('Authorization') || ''
  const accessToken = authHeader.replace('Bearer ', '').trim()

  if (!accessToken) {
    return jsonResponse(
      {
        error: 'Vui lòng đăng nhập để xem bài học này.',
        course_id: lesson.course_id,
        has_access: false,
      },
      401
    )
  }

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: SUPABASE_SECRET_KEY,
    },
  })

  if (!userRes.ok) {
    return jsonResponse(
      {
        error: 'Phiên đăng nhập không hợp lệ.',
        course_id: lesson.course_id,
        has_access: false,
      },
      401
    )
  }

  const user = await userRes.json()
  const userId = user.id

  if (!userId) {
    return jsonResponse(
      {
        error: 'Không xác định được người dùng.',
        course_id: lesson.course_id,
        has_access: false,
      },
      401
    )
  }

  const enrollRes = await fetch(
    `${SUPABASE_URL}/rest/v1/enrollments?user_id=eq.${userId}&course_id=eq.${lesson.course_id}&select=id`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!enrollRes.ok) {
    const errText = await enrollRes.text()
    console.error('Lỗi query enrollments:', enrollRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi kiểm tra quyền truy cập.' }, 500)
  }

  const enrollRows = await enrollRes.json()

  if (enrollRows.length === 0) {
    return jsonResponse(
      {
        error: 'Bạn chưa mua khoá học này. Vui lòng kích hoạt để xem.',
        course_id: lesson.course_id,
        has_access: false,
      },
      403
    )
  }

  return jsonResponse({
    id: lesson.id,
    course_id: lesson.course_id,
    title: lesson.title,
    youtube_video_id: lesson.youtube_video_id,
    drive_file_id: lesson.drive_file_id,
    has_access: true,
  })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
