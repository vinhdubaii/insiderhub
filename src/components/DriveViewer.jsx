/**
 * Nhúng file tài liệu Google Drive ở chế độ preview (không cho tải trực tiếp qua UI).
 * props:
 *   - fileId: string (chỉ cần ID file Drive, không phải link đầy đủ)
 *   - title: string (dùng cho accessibility, không bắt buộc)
 */
function DriveViewer({ fileId, title = 'Tài liệu bài giảng' }) {
  if (!fileId) {
    return (
      <div className="drive-viewer drive-viewer--empty">
        <p>Chưa có tài liệu cho bài học này.</p>
      </div>
    )
  }

  const previewUrl = `https://drive.google.com/file/d/${fileId}/preview`

  return (
    <div className="drive-viewer">
      <div className="drive-viewer__frame-wrapper">
        <iframe src={previewUrl} title={title} allow="autoplay" />
      </div>
    </div>
  )
}

export default DriveViewer
