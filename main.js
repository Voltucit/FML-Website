const $ = selector => document.querySelector(selector)
const project = 'Voltucit/FocusMinecraft-Launcher'
const releases = 'https://github.com/' + project + '/releases/'

// 热修订的标签和附件名并不相同。只使用主仓库返回的正式版附件。
async function connectRelease() {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 6500)
  try {
    const response = await fetch('https://api.github.com/repos/' + project + '/releases/latest', {
      signal: controller.signal,
      credentials: 'omit'
    })
    if (!response.ok) return
    const release = await response.json()
    if (release.draft || release.prerelease) return
    const zip = release.assets.find(asset =>
      /^FMLauncher-[\w.+-]+-win-x64\.zip$/.test(asset.name) &&
      asset.browser_download_url.startsWith(releases + 'download/')
    )
    if (!zip) return
    for (const link of document.querySelectorAll('[data-download]')) {
      link.href = zip.browser_download_url
    }
    const info = $('#release')
    info.firstChild.textContent = release.tag_name + ' / ' + (zip.size / 1048576).toFixed(1) + ' MB '
    const badge = $('.badge')
    const version = /^v?(\d+\.\d+\.\d+)/.exec(release.tag_name)
    if (version) badge.textContent = version[1] + ' 正式版'
    badge.title = '查看 ' + release.tag_name + ' 发布说明'
    if (release.html_url?.startsWith(releases + 'tag/')) {
      info.href = badge.href = release.html_url
    }
  } catch {
    // 保留 HTML 中的发布页，接口超时也可以下载。
  } finally {
    clearTimeout(timeout)
  }
}

function setButton(button, icon, label) {
  button.querySelector('use').setAttribute('href', '#' + icon)
  button.title = label
  button.setAttribute('aria-label', label)
}

// 初次打开使用浅色外观，选过主题后记住选择。
const root = document.documentElement
function updateTheme() {
  const dark = root.dataset.theme === 'dark'
  setButton($('#theme'), dark ? 'sun' : 'moon', dark ? '切换浅色模式' : '切换深色模式')
  $('meta[name="theme-color"]').content = dark ? '#141b2a' : '#edf4ff'
}
$('#theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  updateTheme()
  try { localStorage.setItem('fml-theme', root.dataset.theme) } catch {}
})
updateTheme()

const nav = $('#nav')
const menu = $('#menu-toggle')
function showNav(open) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  setButton(menu, open ? 'close' : 'menu', open ? '收起导航' : '展开导航')
}
menu.addEventListener('click', () => showNav(!nav.classList.contains('open')))
document.addEventListener('click', event => {
  if (nav.classList.contains('open') && !menu.contains(event.target)) showNav(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showNav(false)
    menu.focus()
  }
})
menu.addEventListener('keydown', event => {
  if (event.key === 'Tab' && !event.shiftKey && nav.classList.contains('open')) {
    event.preventDefault()
    nav.querySelector('a').focus()
  }
})
matchMedia('(max-width: 720px)').addEventListener('change', () => showNav(false))

// 需要区分手动暂停与离开视口，避免用户暂停后滚动页面又自动播放。
const video = $('video')
const player = $('.demo')
const playback = $('#playback')
const fullscreen = $('#fullscreen')
const viewer = $('dialog')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let requested = !(reduced.matches || navigator.connection?.saveData)
let visible = false
function syncPlayback() {
  if (!requested || !visible || document.hidden || viewer.open) {
    video.pause()
    return
  }
  video.play().catch(error => {
    if (error.name !== 'AbortError') requested = false
  })
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting && entry.intersectionRatio >= .12
  syncPlayback()
}, { threshold: [0,.12] }).observe(video)
document.addEventListener('visibilitychange', syncPlayback)
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    requested = false
    syncPlayback()
  }
})
playback.addEventListener('click', () => {
  requested = video.paused
  syncPlayback()
})
video.addEventListener('play', () => setButton(playback, 'pause', '暂停演示'))
video.addEventListener('pause', () => setButton(playback, 'play', '播放演示'))
$('video source').addEventListener('error', () => {
  requested = false
  $('.controls').hidden = true
})
fullscreen.hidden = !(document.fullscreenEnabled || video.webkitEnterFullscreen)
fullscreen.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await player.requestFullscreen()
    else video.webkitEnterFullscreen()
  } catch {
    window.open(video.poster, '_blank', 'noopener')
  }
})
document.addEventListener('fullscreenchange', () => {
  setButton(fullscreen, 'expand', document.fullscreenElement ? '退出全屏' : '全屏观看')
})

// 卡片本身也保留图片链接，在不支持 dialog 的浏览器中直接打开截图。
const cards = [...document.querySelectorAll('.card')]
let active = 0
function selectCard(index) {
  active = (index + cards.length) % cards.length
  const card = cards[active]
  const title = card.querySelector('.category').textContent
  $('#viewer-title').textContent = title
  $('#viewer-text').textContent = card.querySelector('.description').textContent
  $('.picture').href = $('.picture img').src = card.href
  $('.picture img').alt = 'FMLauncher ' + title + '实机截图'
}
cards.forEach((card, index) => {
  card.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    selectCard(index)
    viewer.showModal()
    syncPlayback()
  })
})
$('#previous').addEventListener('click', () => selectCard(active - 1))
$('#next-slide').addEventListener('click', () => selectCard(active + 1))
$('#close-viewer').addEventListener('click', () => viewer.close())
viewer.addEventListener('close', syncPlayback)
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') selectCard(active - 1)
  if (event.key === 'ArrowRight') selectCard(active + 1)
})
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return
  const rect = viewer.getBoundingClientRect()
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) viewer.close()
})

connectRelease()
