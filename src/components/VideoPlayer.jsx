import { useEffect, useRef, useState } from 'react'
import { loadYoutubeApi } from '../lib/loadYoutubeApi'

// Icon SVG inline cho control bar
const icons = {
  play: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M8 5v14l11-7Z" />
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  ),
  volumeOn: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 9v6h4l5 5V4L8 9H4Zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4Z" />
    </svg>
  ),
  volumeOff: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 9v6h4l5 5V4L8 9H4Zm14.5 3 2.5-2.5-1-1L18 10l-2-2-1 1 2 2-2 2 1 1 2-2 2 2 1-1-2-2Z" />
    </svg>
  ),
  fullscreen: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 9V4h5v2H6v3H4Zm11-5h5v5h-2V6h-3V4ZM4 15h2v3h3v2H4v-5Zm13 3v-3h2v5h-5v-2h3Z" />
    </svg>
  ),
  fullscreenExit: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M9 4h-2v3H4v2h5V4Zm6 0v5h5V7h-3V4h-2ZM4 15v2h3v3h2v-5H4Zm11 5h2v-3h3v-2h-5v5Z" />
    </svg>
  ),
  skipBack: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M8 5 3 9l5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M3 9h9a6 6 0 1 1-5.2 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="10.5" y="16.5" fontSize="6.5" stroke="none" fill="currentColor">
        5
      </text>
    </svg>
  ),
  skipForward: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M16 5l5 4-5 4" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M21 9h-9a6 6 0 1 0 5.2 9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="6" y="16.5" fontSize="6.5" stroke="none" fill="currentColor">
        5
      </text>
    </svg>
  ),
}

function formatTime(seconds) {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

/**
 * Custom video player nhúng YouTube qua IFrame Player API.
 * Ẩn hoàn toàn control bar gốc của YouTube, tự vẽ control riêng.
 * Lưu ý: YouTube bắt buộc giữ 1 logo nhỏ góc dưới phải khi dừng
 * (yêu cầu điều khoản dịch vụ, không thể ẩn hợp lệ).
 *
 * props:
 *   - videoId: string
 *   - title: string (accessibility)
 */
function VideoPlayer({ videoId, title = 'Video bài giảng' }) {
  const containerRef = useRef(null)
  const playerRef = useRef(null)
  const intervalRef = useRef(null)
  // Ref riêng gắn vào phần tử ngoài cùng (.video-player), ổn định trong DOM.
  // Không dùng containerRef cho việc này vì YouTube IFrame API sẽ THAY THẾ
  // hẳn div đó bằng 1 <iframe> mới -> containerRef.current sau đó trỏ tới
  // node cũ đã bị gỡ khỏi trang, .parentElement trả về null.
  const playerWrapperRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const [ready, setReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(100)
  const volumeTrackRef = useRef(null)

  // Khởi tạo player 1 lần khi component mount
  useEffect(() => {
    let cancelled = false

    loadYoutubeApi().then((YT) => {
      if (cancelled || !containerRef.current) return

      playerRef.current = new YT.Player(containerRef.current, {
        videoId,
        playerVars: {
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            setReady(true)
            setDuration(e.target.getDuration())
          },
          onStateChange: (e) => {
            setIsPlaying(e.data === YT.PlayerState.PLAYING)
            if (e.data === YT.PlayerState.PLAYING) {
              setDuration(e.target.getDuration())
            }
          },
        },
      })
    })

    return () => {
      cancelled = true
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (playerRef.current && playerRef.current.destroy) {
        playerRef.current.destroy()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Đổi video khi videoId thay đổi (không tạo lại player, chỉ load video mới)
  useEffect(() => {
    if (ready && playerRef.current && playerRef.current.loadVideoById) {
      playerRef.current.loadVideoById(videoId)
      setCurrentTime(0)
    }
  }, [videoId, ready])

  // Cập nhật thời gian hiện tại mỗi 250ms khi đang phát
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        if (playerRef.current && playerRef.current.getCurrentTime) {
          setCurrentTime(playerRef.current.getCurrentTime())
        }
      }, 250)
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isPlaying])

  function togglePlay() {
    if (!playerRef.current) return
    if (isPlaying) {
      playerRef.current.pauseVideo()
    } else {
      playerRef.current.playVideo()
    }
  }

  function toggleMute() {
    if (!playerRef.current) return
    if (muted) {
      playerRef.current.unMute()
      setMuted(false)
    } else {
      playerRef.current.mute()
      setMuted(true)
    }
  }

  // Áp giá trị âm lượng mới (0-100) vào player + state
  function applyVolume(value) {
    const clamped = Math.min(100, Math.max(0, value))
    setVolume(clamped)
    if (playerRef.current) {
      playerRef.current.setVolume(clamped)
      if (clamped === 0) {
        setMuted(true)
      } else if (muted) {
        playerRef.current.unMute()
        setMuted(false)
      }
    }
  }

  // Tính % âm lượng theo vị trí X trên track ngang (trái = 0%, phải = 100%)
  function volumeFromClientX(clientX) {
    const track = volumeTrackRef.current
    if (!track) return 0
    const rect = track.getBoundingClientRect()
    const ratio = (clientX - rect.left) / rect.width
    return Math.round(Math.min(1, Math.max(0, ratio)) * 100)
  }

  // Custom kéo bằng div thuần (mousemove/touchmove ở cấp document),
  // KHÔNG dùng input[type=range] vì input gốc gây nhiều lỗi vặt khi
  // style lại và khó style fill đồng bộ UI.
  function handleVolumeDragStart(e) {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    applyVolume(volumeFromClientX(clientX))

    function handleMove(moveEvent) {
      const x = moveEvent.touches
        ? moveEvent.touches[0].clientX
        : moveEvent.clientX
      applyVolume(volumeFromClientX(x))
    }
    function handleEnd() {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('touchmove', handleMove)
      document.removeEventListener('touchend', handleEnd)
    }

    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
  }

  // Tua nhanh 5 giây, không vượt quá 0 hoặc thời lượng video
  function skipTime(delta) {
    if (!playerRef.current || !duration) return
    const newTime = Math.min(duration, Math.max(0, currentTime + delta))
    playerRef.current.seekTo(newTime, true)
    setCurrentTime(newTime)
  }

  function handleSeek(e) {
    if (!playerRef.current || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    const seekTime = ratio * duration
    playerRef.current.seekTo(seekTime, true)
    setCurrentTime(seekTime)
  }

  // Theo dõi trạng thái fullscreen thật (kể cả khi người dùng thoát
  // bằng phím Esc thay vì bấm lại nút) để icon/nút luôn đúng trạng thái.
  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  function toggleFullscreen() {
    const wrapper = playerWrapperRef.current
    if (!wrapper) return

    if (!document.fullscreenElement) {
      const request =
        wrapper.requestFullscreen ||
        wrapper.webkitRequestFullscreen || // Safari cũ
        wrapper.msRequestFullscreen // IE/Edge cũ
      request?.call(wrapper).catch((err) => {
        console.error('Không thể vào chế độ toàn màn hình:', err)
      })
    } else {
      const exit =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.msExitFullscreen
      exit?.call(document)
    }
  }

  if (!videoId) {
    return (
      <div className="video-player video-player--empty">
        <p>Chưa có video cho bài học này.</p>
      </div>
    )
  }

  const progressPercent = duration ? (currentTime / duration) * 100 : 0

  return (
    <div
      className={`video-player${isFullscreen ? ' video-player--fullscreen' : ''}`}
      ref={playerWrapperRef}
    >
      <div className="video-player__frame-wrapper" title={title}>
        <div ref={containerRef} />

        {/* Overlay chặn click trực tiếp vào iframe YouTube,
            đảm bảo mọi tương tác đi qua control bar tự vẽ */}
        <div
          className="video-player__click-overlay"
          onClick={togglePlay}
        />
      </div>

      {/* Hàng 1: seek bar full-width, tách riêng để control bar bên dưới
          có đủ chỗ ngang cho các nút + thanh volume dài, đỡ chật trên mobile */}
      <div className="video-player__seek-row" onClick={handleSeek}>
        <div
          className="video-player__seekbar-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="video-player__controls">
        <button type="button" onClick={togglePlay} className="video-player__btn">
          {isPlaying ? icons.pause : icons.play}
        </button>

        <button
          type="button"
          onClick={() => skipTime(-5)}
          className="video-player__btn"
          aria-label="Lùi 5 giây"
        >
          {icons.skipBack}
        </button>

        <button
          type="button"
          onClick={() => skipTime(5)}
          className="video-player__btn"
          aria-label="Tiến 5 giây"
        >
          {icons.skipForward}
        </button>

        <span className="video-player__time">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <div className="video-player__spacer" />

        <button type="button" onClick={toggleMute} className="video-player__btn">
          {muted || volume === 0 ? icons.volumeOff : icons.volumeOn}
        </button>

        <div
          className="video-player__volume-track"
          ref={volumeTrackRef}
          onMouseDown={handleVolumeDragStart}
          onTouchStart={handleVolumeDragStart}
        >
          <div
            className="video-player__volume-fill"
            style={{ width: `${muted ? 0 : volume}%` }}
          />
          <div
            className="video-player__volume-thumb"
            style={{ left: `${muted ? 0 : volume}%` }}
          />
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="video-player__btn"
          aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        >
          {isFullscreen ? icons.fullscreenExit : icons.fullscreen}
        </button>
      </div>
    </div>
  )
}

export default VideoPlayer
