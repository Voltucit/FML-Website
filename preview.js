const film = $('#film')
const downloadWall = $('.download-wall')
if (downloadWall) {
  let inView = false
  function syncDownloadWall() {
    if (inView && !document.hidden && !reduced.matches && !navigator.connection?.saveData) {
      downloadWall.play().catch(() => {})
    } else downloadWall.pause()
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    syncDownloadWall()
  }).observe($('#download'))
  reduced.addEventListener('change', syncDownloadWall)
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
