// functions/api/get-lesson.js
//
// Endpoint: GET /api/get-lesson?id=<lesson_id>
// Header: Authorization: Bearer <access_token> (tuỳ chọn - free preview không cần)
//
// Luồng xử lý:
// 1. Query lesson theo id (KHÔNG dùng cú pháp join lồng của PostgREST,
//    query lessons trước, sau đó query chapters riêng để lấy course_id
//    -> tránh phụ thuộc cú pháp embed có thể lỗi tuỳ phiên bản)
// 2. Nếu is_free_preview = true -> query kèm lesson_videos, trả về luôn
// 3. Nếu không -> verify JWT, kiểm tra enrollments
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

  // ---- Bước 1: Query lesson (không join) ----
  const lessonRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lessons?id=eq.${encodeURIComponent(
      lessonId
    )}&select=id,title,document_folder_id,is_free_preview,chapter_id`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!lessonRes.ok) {
    const errText = await lessonRes.text()
    console.error('Lỗi query lesson:', lessonRes.status, errText)
    return jsonResponse(
      { error: 'Lỗi khi tải bài học.', debug: errText },
      500
    )
  }

  const lessonRows = await lessonRes.json()

  if (lessonRows.length === 0) {
    return jsonResponse({ error: 'Không tìm thấy bài học.' }, 404)
  }

  const lesson = lessonRows[0]

  // ---- Bước 2: Query chapter riêng để lấy course_id ----
  let courseId = null
  if (lesson.chapter_id) {
    const chapterRes = await fetch(
      `${SUPABASE_URL}/rest/v1/chapters?id=eq.${encodeURIComponent(
        lesson.chapter_id
      )}&select=course_id`,
      {
        headers: {
          apikey: SUPABASE_SECRET_KEY,
        },
      }
    )
    if (chapterRes.ok) {
      const chapterRows = await chapterRes.json()
      if (chapterRows.length > 0) {
        courseId = chapterRows[0].course_id
      }
    } else {
      const errText = await chapterRes.text()
      console.error('Lỗi query chapter:', chapterRes.status, errText)
    }
  }

  // Hàm phụ: query danh sách video con của bài học này
  async function fetchVideos() {
    const videosRes = await fetch(
      `${SUPABASE_URL}/rest/v1/lesson_videos?lesson_id=eq.${encodeURIComponent(
        lessonId
      )}&select=id,youtube_video_id,label,order_index&order=order_index.asc`,
      {
        headers: {
          apikey: SUPABASE_SECRET_KEY,
        },
      }
    )
    if (!videosRes.ok) return []
    return await videosRes.json()
  }

  // ---- Free preview: trả về luôn, không cần check gì thêm ----
  if (lesson.is_free_preview) {
    const videos = await fetchVideos()
    return jsonResponse({
      id: lesson.id,
      course_id: courseId,
      title: lesson.title,
      document_folder_id: lesson.document_folder_id,
      videos,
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
        course_id: courseId,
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
        course_id: courseId,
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
        course_id: courseId,
        has_access: false,
      },
      401
    )
  }

  const enrollRes = await fetch(
    `${SUPABASE_URL}/rest/v1/enrollments?user_id=eq.${userId}&course_id=eq.${courseId}&select=id`,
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
        course_id: courseId,
        has_access: false,
      },
      403
    )
  }

  const videos = await fetchVideos()

  return jsonResponse({
    id: lesson.id,
    course_id: courseId,
    title: lesson.title,
    document_folder_id: lesson.document_folder_id,
    videos,
    has_access: true,
  })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
