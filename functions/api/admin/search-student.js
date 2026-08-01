// functions/api/admin/search-student.js
//
// Endpoint: GET /api/admin/search-student?email=<email_hoặc_1_phần_email>
// Header: Authorization: Bearer <access_token>
//
// Tìm user theo email (dùng Supabase Auth Admin API vì bảng auth.users
// không public qua Data API thông thường), kèm danh sách khoá học đã sở hữu.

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
  const emailQuery = (url.searchParams.get('email') || '').trim().toLowerCase()

  if (!emailQuery) {
    return jsonResponse({ error: 'Thiếu email cần tìm.' }, 400)
  }

  // Auth Admin API không hỗ trợ filter email trực tiếp ở mọi phiên bản,
  // nên lấy danh sách (giới hạn 1000 user, đủ cho quy mô hiện tại)
  // rồi lọc theo email chứa chuỗi tìm kiếm.
  const usersRes = await fetch(
    `${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=1000`,
    { headers: { apikey: SUPABASE_SECRET_KEY, Authorization: `Bearer ${SUPABASE_SECRET_KEY}` } }
  )

  if (!usersRes.ok) {
    const errText = await usersRes.text()
    console.error('Lỗi tìm user:', usersRes.status, errText)
    return jsonResponse({ error: 'Lỗi khi tìm học sinh.' }, 500)
  }

  const usersData = await usersRes.json()
  const allUsers = usersData.users || []

  const matched = allUsers.filter((u) =>
    (u.email || '').toLowerCase().includes(emailQuery)
  )

  if (matched.length === 0) {
    return jsonResponse({ students: [] })
  }

  // Lấy enrollments cho từng user tìm được, kèm tên khoá học
  const userIds = matched.map((u) => u.id)
  const enrollRes = await fetch(
    `${SUPABASE_URL}/rest/v1/enrollments?user_id=in.(${userIds.join(
      ','
    )})&select=user_id,activated_at,courses(id,title)`,
    { headers: { apikey: SUPABASE_SECRET_KEY } }
  )

  const enrollments = enrollRes.ok ? await enrollRes.json() : []

  const students = matched.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.user_metadata?.full_name || u.user_metadata?.name || '',
    courses: enrollments
      .filter((e) => e.user_id === u.id)
      .map((e) => ({
        title: e.courses?.title || '(khoá học đã xoá)',
        activated_at: e.activated_at,
      })),
  }))

  return jsonResponse({ students })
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
