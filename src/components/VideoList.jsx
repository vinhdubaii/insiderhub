/**
 * Danh sách video con của 1 bài học (kiểu MegaEdu: "1. Video lý thuyết", "2. Video chữa bài"...).
 * Web tự vẽ giao diện này, không dùng UI playlist của YouTube.
 *
 * props:
 *   - videos: [{ id, youtube_video_id, label, order_index }]
 *   - activeVideoId: string (youtube_video_id đang phát)
 *   - onSelect: (youtube_video_id) => void
 */
function VideoList({ videos, activeVideoId, onSelect }) {
  if (!videos || videos.length === 0) return null

  const sorted = [...videos].sort((a, b) => a.order_index - b.order_index)

  return (
    <div className="video-list">
      <h3 className="video-list__heading">Video bài giảng</h3>
      <ul>
        {sorted.map((video, index) => {
          const isActive = video.youtube_video_id === activeVideoId
          return (
            <li key={video.id}>
              <button
                type="button"
                className={
                  isActive
                    ? 'video-list__item video-list__item--active'
                    : 'video-list__item'
                }
                onClick={() => onSelect(video.youtube_video_id)}
              >
                <span className="video-list__icon">
                  {isActive ? '❚❚' : '▶'}
                </span>
                <span className="video-list__label">
                  {index + 1}. {video.label}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default VideoList
