const $ = selector => document.querySelector(selector)

// 下载与演示区独立初始化，页面长时间打开也能跟上最新正式版。
function watchRelease() {
  const project = 'Voltucit/FocusMinecraft-Launcher'
  const releases = 'https://github.com/' + project + '/releases/'
  const latest = releases + 'latest'
  const downloads = document.querySelectorAll('[data-download]')
  const logs = document.querySelectorAll('.badge, #release, [data-log]')
  const interval = 5 * 60 * 1000
  let inFlight = null
  let lastCheck = 0
  let retryAt = 0
  let timer
  let downloading = false

  // 只接受该标签下已上传的 Windows x64 包。热修订标签中的 + 在文件名里是 -。
  function parseRelease(release) {
    const tag = release.tag_name
    if (!tag || release.draft || release.prerelease ||
        !release.html_url?.startsWith(releases + 'tag/') ||
        decodeURIComponent(release.html_url) !== releases + 'tag/' + tag) return null

    const file = 'FMLauncher-' + tag.replace(/^v/, '').replaceAll('+', '-') + '-win-x64.zip'
    const zip = release.assets?.find(asset =>
      asset.name === file && asset.state === 'uploaded' &&
      asset.browser_download_url?.startsWith(releases + 'download/') &&
      decodeURIComponent(asset.browser_download_url) === releases + 'download/' + tag + '/' + file
    )
    const first = release.body?.trim().split('\n')[0].replace(/\*\*/g, '').trim()
    const summary = first && !first.startsWith('#') ? first.split('。')[0].slice(0, 80) : '正式版已发布'
    return {
      tag, zip, page: release.html_url,
      date: release.published_at?.slice(0, 10), body: release.body || '',
      note: [release.published_at?.slice(0, 10), summary].filter(Boolean).join(' · ')
    }
  }

  function render(release) {
    // 失败时撤下之前的直链，防止在新版本发布后继续下载旧包。
    const url = release?.zip?.browser_download_url || latest
    for (const link of downloads) link.href = url
    for (const link of logs) {
      link.href = release?.page || latest
      link.title = release ? '查看 ' + release.tag + ' 更新日志' : '查看最新正式版'
    }
    $('.badge').textContent = release ? release.tag + ' 正式版' : '正式版'
    const size = release?.zip?.size
    $('#release').firstChild.textContent = (release?.tag || 'GitHub Releases') +
      (size ? ' · ' + (size / 1048576).toFixed(1) + ' MB' : '') + ' '
    if ($('#release-note')) $('#release-note').textContent = release?.note || ''
    if (release) window.dispatchEvent(new CustomEvent('fml:release', { detail: release }))
    return url
  }

  async function fetchLatest() {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 6500)
    try {
      const response = await fetch('https://api.github.com/repos/' + project + '/releases/latest', {
        signal: controller.signal, credentials: 'omit', cache: 'no-store'
      })
      if (response.status === 403 || response.status === 429) {
        const delay = Number(response.headers.get('Retry-After')) * 1000
        const reset = Number(response.headers.get('X-RateLimit-Reset')) * 1000
        retryAt = Math.max(Date.now() + (delay || 60000), reset || 0)
      }
      if (!response.ok) return null
      return parseRelease(await response.json())
    } catch {
      return null
    } finally {
      clearTimeout(timeout)
    }
  }

  // 定时器、重新激活和点击共用同一请求。限流期间直接使用 GitHub 最新发布页。
  function refresh() {
    if (inFlight) return inFlight
    if (Date.now() < retryAt) return Promise.resolve(latest)
    clearTimeout(timer)
    inFlight = fetchLatest().then(render).finally(() => {
      inFlight = null
      lastCheck = Date.now()
      timer = setTimeout(resume, Math.max(interval, retryAt - lastCheck))
    })
    return inFlight
  }

  function resume() {
    if (!document.hidden && Date.now() - lastCheck >= 60000) refresh()
  }
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('focus', resume)
  window.addEventListener('pageshow', event => { if (event.persisted) resume() })
  window.addEventListener('online', refresh)

  for (const link of downloads) {
    link.addEventListener('click', async event => {
      // 保留浏览器在新标签页打开、复制链接等原生行为。
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (downloading) return
      downloading = true
      link.setAttribute('aria-busy', 'true')
      // 按钮前可能有图标，仅在请求较慢时临时改动文字。
      const label = link.querySelector('.js-download-label') ||
        [...link.childNodes].reverse().find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim()) ||
        link.lastChild
      const original = label.textContent
      const hint = link.classList.contains('u002-btn') ? null : setTimeout(() => { label.textContent = '正在检查版本…' }, 300)
      try {
        const url = await refresh()
        location.assign(url)
        const guide = $('#install-tips')
        if (url !== latest && guide?.showModal && !document.querySelector('dialog[open]')) {
          $('#zip-name').textContent = decodeURIComponent(url.split('/').pop())
          $('#manual-download').href = $('#release').href
          guide.showModal()
        }
      } finally {
        clearTimeout(hint)
        label.textContent = original
        link.removeAttribute('aria-busy')
        downloading = false
      }
    })
  }
  // 等其他 defer 脚本注册好版本监听，首次请求也能同步到站内日志。
  if (document.readyState === 'complete') refresh()
  else document.addEventListener('DOMContentLoaded', refresh, { once: true })
}

watchRelease()

function setButton(button, icon, label) {
  button.querySelector('use').setAttribute('href', '#' + icon)
  button.title = label
  button.setAttribute('aria-label', label)
}

// Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219
// Keep theme switching in main.js: older cached HTML does not know about the new lucian/ scripts.
function initThemeToggle() {
  const button = $('#theme')
  const root = document.documentElement
  if (!button) return
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const meta = $('meta[name="theme-color"]')
  const isDark = () => root.dataset.theme === 'dark'

  function sync() {
    const dark = isDark()
    button.title = dark ? '切换浅色模式' : '切换深色模式'
    button.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式')
    button.setAttribute('aria-pressed', String(dark))
    if (meta) meta.content = dark ? '#120d1d' : '#f8f3f8'
  }

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    if (!root.hasAttribute('data-system-theme')) return
    root.dataset.theme = event.matches ? 'dark' : 'light'
    sync()
  })

  function apply() {
    delete root.dataset.systemTheme
    root.dataset.theme = isDark() ? 'light' : 'dark'
    sync()
    const key = document.body.classList.contains('launcher') ? 'fml-studio-theme' :
      document.querySelector('.catalog') ? 'fml-product-theme' : 'fml-theme'
    try { localStorage.setItem(key, root.dataset.theme) } catch {}
  }

  button.addEventListener('click', () => {
    const rect = button.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    root.style.setProperty('--fml-reveal-x', x.toFixed(1) + 'px')
    root.style.setProperty('--fml-reveal-y', y.toFixed(1) + 'px')
    root.style.setProperty('--fml-reveal-r', (
      Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 24
    ) + 'px')

    let applied = false
    function commit() {
      if (applied) return
      applied = true
      apply()
    }
    if (!document.startViewTransition || motion.matches) { commit(); return }
    try {
      const transition = document.startViewTransition(commit)
      if (transition && transition.finished && transition.finished.catch) transition.finished.catch(() => {})
    } catch {
      commit()
    }
    // A partial or stalled View Transition implementation must never leave the button dead.
    setTimeout(commit, 160)
  })

  sync()
  window.__fmlThemeToggleReady = true
}
initThemeToggle()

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
const workspace = $('.workspace')
const viewer = workspace || $('dialog')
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
video.querySelector('source:last-child').addEventListener('error', () => {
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

// 独立布局样稿使用实机片段，首页中的本机壁纸则完整循环播放。
const wallpaper = $('#wallpaper-example video')
const wallStart = wallpaper.loop ? 0 : 12.2
const wallEnd = wallpaper.loop ? Infinity : 14.75
function wallVideoURL(name) {
  const mobile = matchMedia('(max-width: 720px)').matches || navigator.connection?.saveData
  return './assets/live/' + name + (mobile ? '-mobile' : '') + '.mp4?v=20261227a'
}
function prepareWallpaper() {
  if (!wallpaper.hasAttribute('src')) {
    wallpaper.poster = wallpaper.dataset.poster
    wallpaper.src = wallVideoURL('elaina')
  }
}
function playWallpaper() {
  if (wallpaper.hidden) return
  if (wallpaper.currentTime < wallStart || wallpaper.currentTime >= wallEnd) wallpaper.currentTime = wallStart
  wallpaper.play().catch(() => {})
}
wallpaper.addEventListener('timeupdate', () => {
  if (wallpaper.currentTime >= wallEnd) wallpaper.currentTime = wallStart
})
function updateMotion() {
  $('#motion use').setAttribute('href', wallpaper.paused ? '#play' : '#pause')
  $('#motion span').textContent = wallpaper.paused ? '播放动态壁纸' : '切换静态模式'
}
wallpaper.addEventListener('play', updateMotion)
wallpaper.addEventListener('pause', updateMotion)
$('#motion').onclick = () => wallpaper.paused ? playWallpaper() : wallpaper.pause()

const roomSteps = [
  ['创建房间', '小舟准备开一个 4 人房间。'],
  ['分享邀请', '房间已创建，复制邀请信息给阿橙。'],
  ['模拟好友加入', '阿橙收到「湖畔小镇」的邀请，在「加入房间」中粘贴邀请信息。'],
  ['重新演示', '阿橙已加入。现在可以和好友在游戏中连入同一个世界。']
]
let step = 0
function showRoom(index) {
  step = index
  $('#members').textContent = step === 0 ? '人数上限 4 人' : step === 3 ? '2 / 4 人' : '1 / 4 人'
  $('#invite').hidden = step !== 1 && step !== 2
  $('#friend').hidden = step !== 3
  $('#room-action').textContent = roomSteps[step][0]
  $('#room-status').textContent = roomSteps[step][1]
}
if ($('#room-action')) $('#room-action').onclick = () => showRoom((step + 1) % roomSteps.length)

function choose(group, index) {
  group.querySelectorAll('[aria-pressed]').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index))
  })
}

// 预览只分享皮肤和三个组件的选择，不包含账号或本机路径。
const widgets = [...document.querySelectorAll('#widgets input')]
const skinCard = $('.skins')
const localPreview = location.protocol === 'file:'
function showHome(blue) {
  $('.desktop').classList.toggle('blue', blue)
  choose($('#presets'), Number(blue))
  for (const widget of widgets) $('#' + widget.value).hidden = !widget.checked
  $('#share-status').textContent = localPreview ? '本地预览地址仅适用于同一份网页。' : '链接仅分享网页预览。'
  $('#share-link').hidden = true
}
$('#widgets').onchange = () => showHome($('.desktop').classList.contains('blue'))
$('#presets button:first-of-type').onclick = () => showHome(false)
$('#presets button:nth-of-type(2)').onclick = () => showHome(true)
$('#to-skin').onclick = () => {
  if ($('#skin-example')) $('#presets').hidden = !$('#presets').hidden
  else selectCard(cards.indexOf(skinCard))
  $('#presets button').focus()
}
$('#share').onclick = async () => {
  const skin = Number($('.desktop').classList.contains('blue'))
  const choices = widgets.map(widget => Number(widget.checked)).join('')
  const link = (localPreview ? location.pathname.split('/').pop() : location.origin + location.pathname) + '#skin=' + skin + choices
  try {
    await navigator.clipboard.writeText(link)
    $('#share-status').textContent = localPreview ? '已复制相对地址，需在同一网页目录打开。' : '预览链接已复制，可以分享给朋友了。'
  } catch {
    $('#share-status').textContent = '请手动复制预览地址。'
    const input = $('#share-link')
    input.hidden = false
    input.value = link
    input.select()
  }
}

// 每个部件由六个面组成，手脚绕肩部和髋部摆动。
for (const avatar of document.querySelectorAll('.avatar')) {
  for (const part of ['head', 'body', 'arm left', 'arm right', 'leg left', 'leg right', 'cape']) {
    const block = document.createElement('span')
    block.className = part
    block.innerHTML = '<i></i>'.repeat(6)
    avatar.append(block)
  }
}
const turn = $('#turn')
const model = $('#turn .avatar')
let angle = -30
function rotate(value) {
  angle = Math.round(value)
  model.style.setProperty('--angle', angle + 'deg')
  turn.setAttribute('aria-valuenow', (angle % 360 + 360) % 360)
}
let startX
turn.onpointerdown = event => {
  turn.setPointerCapture(event.pointerId)
  startX = event.clientX - angle
}
turn.onpointermove = event => {
  if (turn.hasPointerCapture(event.pointerId)) rotate(event.clientX - startX)
}
turn.onkeydown = event => {
  if (event.key === 'Home') rotate(-30)
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') rotate(angle - 15)
  else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') rotate(angle + 15)
  else return
  event.preventDefault()
  event.stopPropagation()
}
$('#reset-view').onclick = () => rotate(-30)
document.querySelectorAll('#outfits button').forEach((button, index) => {
  button.onclick = () => {
    choose($('#outfits'), index)
    model.classList.toggle('maple', index === 1)
    rotate(-30)
  }
})
document.querySelectorAll('#capes button').forEach((button, index) => {
  button.onclick = () => {
    choose($('#capes'), index)
    $('#turn .cape').hidden = index === 0
    model.classList.toggle('flame', index === 2)
    model.classList.toggle('amethyst', index === 3)
    rotate(150)
  }
})
$('#walk').onclick = () => {
  const walking = model.classList.toggle('walking')
  $('#walk').setAttribute('aria-pressed', walking)
  $('#walk').textContent = walking ? '停止行走' : '行走预览'
}

const cards = [...document.querySelectorAll('.card, .feature')]
let active = 0
function selectCard(index) {
  active = (index + cards.length) % cards.length
  const card = cards[active]
  const title = card.querySelector('.category').textContent
  $('#viewer-title').textContent = title
  $('#viewer-text').textContent = card.querySelector('.description').textContent
  const example = card.dataset.example
  if (workspace) {
    for (const item of cards) {
      const selected = item === card
      if (item.closest('[role="tablist"]')) {
        item.setAttribute('aria-selected', String(selected))
        item.removeAttribute('aria-pressed')
        item.tabIndex = selected ? 0 : -1
      } else item.setAttribute('aria-pressed', String(selected))
    }
    $('#summary').textContent = card.dataset.summary
    const picker = $('#pick-feature')
    if (picker) picker.selectedIndex = active
    window.dispatchEvent(new CustomEvent('fml:featurechange', {
      detail: { card, container: card.closest('.u039-tabs') }
    }))
  }
  for (const panel of document.querySelectorAll('.example')) panel.hidden = panel.id !== example + '-example'
  $('.picture').hidden = !!example
  $('#original').hidden = !example || !card.href
  if (!example) {
    $('.picture').href = $('.picture img').src = card.href
    $('.picture img').alt = 'FMLauncher ' + title + '实机截图'
  } else if (card.href) $('#original').href = card.href
  $('#widgets').hidden = card === skinCard
  $('#presets').hidden = card !== skinCard || example === 'skin'
  if (example === 'room' && $('#room-action')) showRoom(0)
  if (example === 'wallpaper') prepareWallpaper()
  if (example === 'wallpaper' && !reduced.matches && !navigator.connection?.saveData) playWallpaper()
  else wallpaper.pause()
  if (!workspace) viewer.scrollTop = 0
}
cards.forEach((card, index) => {
  card.addEventListener('click', event => {
    if ((!workspace && !viewer.showModal) || (card.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey))) return
    event.preventDefault()
    selectCard(index)
    if (workspace) return
    viewer.showModal()
    syncPlayback()
  })
})
if (workspace) {
  selectCard(0)
} else {
  $('#previous').addEventListener('click', () => selectCard(active - 1))
  $('#next-slide').addEventListener('click', () => selectCard(active + 1))
  $('#close-viewer').addEventListener('click', () => viewer.close())
  viewer.addEventListener('close', () => {
    wallpaper.pause()
    syncPlayback()
  })
  viewer.addEventListener('keydown', event => {
    if (event.target === $('#share-link')) return
    if (event.key === 'ArrowLeft') selectCard(active - 1)
    if (event.key === 'ArrowRight') selectCard(active + 1)
  })
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return
    const rect = viewer.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) viewer.close()
  })
}

function openSharedHome() {
  const match = /^#skin=([01])([01]{3})$/.exec(location.hash)
  if (!match) return
  widgets.forEach((widget, i) => { widget.checked = match[2][i] === '1' })
  showHome(match[1] === '1')
  if ($('#skin-example')) {
    cards[0].click()
    $('#presets').hidden = false
  } else skinCard.click()
  workspace?.scrollIntoView()
}
showHome(false)
openSharedHome()
window.addEventListener('hashchange', openSharedHome)

// 功能说明卡片里的“打开演示”会先切到对应标签，再回到互动区。
document.querySelectorAll('[data-demo-link]').forEach(link => {
  link.addEventListener('click', event => {
    const card = cards.find(item => item.dataset.example === link.dataset.demoLink)
    if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    card.click()
    workspace.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' })
  })
})
