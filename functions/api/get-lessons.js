// functions/api/get-lessons.js
//
// Endpoint: GET /api/get-lessons?course_id=<course_id>
//
// Trả về danh sách TÊN bài học của 1 khoá học (dùng cho sidebar/curriculum),
// KHÔNG bao giờ trả về youtube_video_id hoặc drive_file_id ở đây —
// những trường đó chỉ lấy qua /api/get-lesson (số ít) sau khi verify quyền sở hữu.
//
// Không cần đăng nhập để gọi endpoint này, vì đây chỉ là metadata công khai
// (tên bài học, thứ tự, có phải free preview hay không) — giống việc xem
// mục lục khoá học trước khi mua, không phải nội dung nhạy cảm.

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
  const courseId = url.searchParams.get('course_id')

  if (!courseId) {
    return jsonResponse({ error: 'Thiếu tham số course_id.' }, 400)
  }

  // Chỉ select đúng các cột an toàn — KHÔNG bao giờ thêm
  // youtube_video_id hoặc drive_file_id vào select này.
  const lessonsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lessons?course_id=eq.${encodeURIComponent(
      courseId
    )}&select=id,title,order_index,is_free_preview&order=order_index.asc`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!lessonsRes.ok) {
    const errText = await lessonsRes.text()
    console.error('Lỗi query lessons list:', lessonsRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi tải danh sách bài học.' }, 500)
  }

  const lessons = await lessonsRes.json()

  return jsonResponse({ lessons })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
