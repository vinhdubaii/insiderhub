/**
 * Tải YouTube IFrame Player API (chỉ 1 lần cho toàn bộ app).
 * Trả về Promise resolve khi window.YT sẵn sàng dùng được.
 */
let apiPromise = null

export function loadYoutubeApi() {
  if (apiPromise) return apiPromise

  apiPromise = new Promise((resolve) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT)
      return
    }

    const existingScript = document.getElementById('youtube-iframe-api')
    if (!existingScript) {
      const tag = document.createElement('script')
      tag.id = 'youtube-iframe-api'
      tag.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(tag)
    }

    // YouTube API gọi hàm global này khi tải xong
    const previousCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (previousCallback) previousCallback()
      resolve(window.YT)
    }
  })

  return apiPromise
}
