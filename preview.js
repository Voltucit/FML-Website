const film = $('#film')
const downloadWall = $('.download-wall')
if (downloadWall) {
  let inView = false
  let animate = !reduced.matches && !navigator.connection?.saveData
  const toggle = $('#wall-playback')
  function syncDownloadWall() {
    if (inView && !document.hidden && animate) {
      downloadWall.play().catch(() => {})
    } else downloadWall.pause()
  }
  toggle.onclick = () => {
    animate = downloadWall.paused
    syncDownloadWall()
  }
  downloadWall.onplay = () => setButton(toggle, 'pause', '暂停下载区背景')
  downloadWall.onpause = () => setButton(toggle, 'play', '播放下载区背景')
  downloadWall.querySelector('source:last-child').onerror = () => { toggle.hidden = true }
  const poster = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    downloadWall.poster = downloadWall.dataset.poster
    poster.disconnect()
  }, { rootMargin: '480px' })
  poster.observe(downloadWall)
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    syncDownloadWall()
  }).observe($('#download'))
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      animate = false
      wallpaper.pause()
      syncDownloadWall()
    }
  })
  document.addEventListener('visibilitychange', syncDownloadWall)
}
const picker = $('#pick-feature')
if (picker) {
  for (const card of cards) picker.add(new Option(card.querySelector('.category').textContent))
  picker.selectedIndex = active
  picker.onchange = () => selectCard(picker.selectedIndex)
}
if (film) {
  for (const button of document.querySelectorAll('[data-open]')) {
    button.onclick = () => {
      showNav(false)
      const panel = $('#' + button.dataset.open)
      panel.showModal()
      if (panel.contains(player)) {
        requested = true
        syncPlayback()
      }
    }
  }
  if (film.contains(player)) film.onclose = () => video.pause()
  const time = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' })
  function updateClock() { $('#clock').textContent = time.format(new Date()) }
  updateClock()
  setInterval(updateClock, 10000)
}

for (const feature of cards) {
  feature.addEventListener('click', event => {
    if (feature.href && !event.defaultPrevented) return
    if (document.body.classList.contains('launcher')) window.scrollTo(0, 0)
    else if (feature.closest('.extras')) $('#experience').scrollIntoView()
  })
}

// 只分享演示入口，不把访客在本机选取的文件、房间或账号写入链接。
function setupFeatureLinks() {
  const copy = $('#copy-demo')
  const fallback = $('#demo-url')
  const caption = copy.querySelector('span')
  const hashFor = card => '#demo=' + card.dataset.example
  let reset
  function clearFeedback() {
    clearTimeout(reset)
    caption.textContent = '分享演示'
    fallback.hidden = true
  }
  copy.onclick = async () => {
    clearFeedback()
    const url = new URL(location.href)
    url.search = ''
    const selected = cards[active]
    url.hash = hashFor(selected)
    try {
      await navigator.clipboard.writeText(url.href)
      if (selected !== cards[active]) return
      caption.textContent = '已复制链接'
      reset = setTimeout(clearFeedback, 2400)
    } catch {
      if (selected !== cards[active]) return
      fallback.hidden = false
      fallback.value = url.href
      fallback.select()
      caption.textContent = '手动复制'
    }
  }
  for (const link of document.querySelectorAll('[data-demo-link]')) {
    link.hash = 'demo=' + link.dataset.demoLink
  }
  window.addEventListener('fml:featurechange', ({ detail }) => {
    clearFeedback()
    if (location.hash.startsWith('#demo=') && location.hash !== hashFor(detail.card)) {
      history.replaceState(history.state, '', hashFor(detail.card))
    }
  })
  function openDemo() {
    const card = cards.find(item => hashFor(item) === location.hash)
    if (!card) return
    card.click()
    workspace.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  window.addEventListener('hashchange', openDemo)
  openDemo()
}
setupFeatureLinks()

// 窄屏按需展开说明。宽屏和禁用脚本时保留完整内容。
function setupManual() {
  const compact = matchMedia('(max-width: 720px)')
  for (const article of document.querySelectorAll('.manual-card')) {
    const heading = article.querySelector('h3')
    const title = heading.textContent
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = title
    button.setAttribute('aria-expanded', 'false')
    button.onclick = () => button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'))
    function sync() {
      if (compact.matches) heading.replaceChildren(button)
      else heading.textContent = title
    }
    compact.addEventListener('change', sync)
    sync()
  }
}
setupManual()

function setupParallax() {
  const opening = $('.opening')
  const enabled = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  let frame
  const reset = () => {
    cancelAnimationFrame(frame)
    opening.style.removeProperty('--drift-x')
    opening.style.removeProperty('--drift-y')
  }
  opening.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType === 'touch') return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const bounds = opening.getBoundingClientRect()
      opening.style.setProperty('--drift-x', (12 * ((event.clientX - bounds.left) / bounds.width - .5)).toFixed(1) + 'px')
      opening.style.setProperty('--drift-y', (12 * ((event.clientY - bounds.top) / bounds.height - .5)).toFixed(1) + 'px')
    })
  })
  opening.addEventListener('pointerleave', reset)
  enabled.addEventListener('change', reset)
}
setupParallax()
