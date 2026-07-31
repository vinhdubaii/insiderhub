/**
 * Nhúng đúng 1 video YouTube (Unlisted) tại 1 thời điểm.
 * Không dùng playlist -> không hiện UI danh sách của YouTube,
 * danh sách video con do web tự vẽ (xem VideoList.jsx).
 *
 * props:
 *   - videoId: string
 *   - title: string (accessibility)
 */
function VideoPlayer({ videoId, title = 'Video bài giảng' }) {
  if (!videoId) {
    return (
      <div className="video-player video-player--empty">
        <p>Chưa có video cho bài học này.</p>
      </div>
    )
  }

  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`

  return (
    <div className="video-player">
      <div className="video-player__frame-wrapper">
        <iframe
          key={videoId}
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
