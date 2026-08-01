/**
 * Tách YouTube video ID từ nhiều dạng link khác nhau:
 * - https://www.youtube.com/embed/VIDEOID
 * - https://www.youtube.com/watch?v=VIDEOID
 * - https://youtu.be/VIDEOID
 * - https://www.youtube-nocookie.com/embed/VIDEOID
 * Trả về null nếu không nhận diện được.
 */
export function parseYoutubeId(input) {
  if (!input) return null
  const trimmed = input.trim()

  // Nếu người dùng lỡ dán thẳng ID (11 ký tự, không có domain) thì chấp nhận luôn
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  const regex =
    /(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  const match = trimmed.match(regex)
  return match ? match[1] : null
}

/**
 * Tách Google Drive folder ID từ link dạng:
 * - https://drive.google.com/drive/folders/FOLDERID
 * - https://drive.google.com/drive/u/0/folders/FOLDERID
 * Trả về null nếu không nhận diện được.
 */
export function parseDriveFolderId(input) {
  if (!input) return null
  const trimmed = input.trim()

  // Nếu lỡ dán thẳng ID (không có domain) thì chấp nhận luôn
  // (ID Drive thường dài hơn 20 ký tự, không có dấu "/")
  if (!trimmed.includes('/') && trimmed.length > 15) {
    return trimmed
  }

  const regex = /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/
  const match = trimmed.match(regex)
  return match ? match[1] : null
}
