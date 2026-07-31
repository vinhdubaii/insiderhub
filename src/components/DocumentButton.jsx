/**
 * Nút "Tài liệu" duy nhất, bấm vào mở tab mới tới folder Google Drive.
 * Không nhúng iframe (đơn giản, không lộ UI Google Drive trong web).
 *
 * props:
 *   - folderId: string (Google Drive folder ID)
 */
function DocumentButton({ folderId }) {
  if (!folderId) return null

  const folderUrl = `https://drive.google.com/drive/folders/${folderId}`

  return (
    <a
      href={folderUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-document"
    >
      📄 Tài liệu
    </a>
  )
}

export default DocumentButton
