// functions/api/get-lessons.js
//
// Endpoint: GET /api/get-lessons?course_id=<course_id>
//
// Trả về cấu trúc CHƯƠNG lồng BÀI HỌC cho sidebar (cây thư mục).
// Chỉ trả metadata an toàn (title, order_index, is_free_preview) —
// KHÔNG bao giờ trả youtube_video_id/document_folder_id ở đây,
// những trường đó chỉ lấy qua /api/get-lesson (số ít) sau khi verify quyền.
//
// Response:
// {
//   chapters: [
//     {
//       id, title, order_index,
//       lessons: [{ id, title, order_index, is_free_preview }]
//     }
//   ]
// }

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

  // Query chapters của khoá học này
  const chaptersRes = await fetch(
    `${SUPABASE_URL}/rest/v1/chapters?course_id=eq.${encodeURIComponent(
      courseId
    )}&select=id,title,order_index&order=order_index.asc`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!chaptersRes.ok) {
    const errText = await chaptersRes.text()
    console.error('Lỗi query chapters:', chaptersRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi tải danh sách chương.' }, 500)
  }

  const chapters = await chaptersRes.json()

  if (chapters.length === 0) {
    return jsonResponse({ chapters: [] })
  }

  // Query tất cả lessons thuộc các chapter này trong 1 lần gọi
  const chapterIds = chapters.map((c) => c.id).join(',')
  const lessonsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/lessons?chapter_id=in.(${chapterIds})&select=id,title,order_index,is_free_preview,chapter_id&order=order_index.asc`,
    {
      headers: {
        apikey: SUPABASE_SECRET_KEY,
      },
    }
  )

  if (!lessonsRes.ok) {
    const errText = await lessonsRes.text()
    console.error('Lỗi query lessons:', lessonsRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi tải danh sách bài học.' }, 500)
  }

  const lessons = await lessonsRes.json()

  // Gộp lessons vào đúng chapter tương ứng
  const chaptersWithLessons = chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    order_index: chapter.order_index,
    lessons: lessons
      .filter((l) => l.chapter_id === chapter.id)
      .map((l) => ({
        id: l.id,
        title: l.title,
        order_index: l.order_index,
        is_free_preview: l.is_free_preview,
      })),
  }))

  return jsonResponse({ chapters: chaptersWithLessons })
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
