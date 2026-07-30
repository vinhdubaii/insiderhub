/**
 * Nhúng video YouTube (Unlisted) qua iframe embed chuẩn.
 * props:
 *   - videoId: string (chỉ cần ID, không phải link đầy đủ)
 *   - title: string (dùng cho accessibility, không bắt buộc)
 */
function VideoPlayer({ videoId, title = 'Video bài giảng' }) {
  if (!videoId) {
    return (
      <div className="video-player video-player--empty">
        <p>Chưa có video cho bài học này.</p>
      </div>
    )
  }

  // rel=0: không hiện video liên quan từ kênh khác sau khi xem xong
  // modestbranding=1: giảm bớt logo YouTube nổi bật trên player
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`

  return (
    <div className="video-player">
      <div className="video-player__frame-wrapper">
        <iframe
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          frameBorder="0"
        />
      </div>
    </div>
  )
}

export default VideoPlayer
