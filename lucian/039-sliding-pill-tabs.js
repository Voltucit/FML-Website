// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
(function () {
  var root = document.querySelector('.u039-tabs')
  if (!root) return
  var tabs = Array.prototype.slice.call(root.querySelectorAll('.u039-tab'))
  var pill = root.querySelector('.u039-pill')
  if (!pill || !tabs.length) return
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  var cur = 0

  function current() {
    var i = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true' })
    return i < 0 ? 0 : i
  }
  function movePill(animate) {
    var t = tabs[current()]
    if (!animate || rm) pill.style.transition = 'none'
    pill.style.setProperty('--x', t.offsetLeft + 'px')
    pill.style.setProperty('--w', t.offsetWidth + 'px')
    if (!animate || rm) { void pill.offsetWidth; pill.style.transition = '' }
  }
  function revealTab() {
    var t = tabs[current()], left = t.offsetLeft, right = left + t.offsetWidth
    if (left < root.scrollLeft + 8) root.scrollLeft = Math.max(0, left - 18)
    else if (right > root.scrollLeft + root.clientWidth - 8) root.scrollLeft = right - root.clientWidth + 18
  }
  function sync(animate) {
    var i = current()
    if (i !== cur) cur = i
    movePill(animate)
    revealTab()
  }
  window.addEventListener('fml:featurechange', function (e) {
    if (!e.detail || !e.detail.container || e.detail.container !== root) return
    requestAnimationFrame(function () { sync(!rm) })
  })
  root.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    var next = tabs[(current() + d + tabs.length) % tabs.length]
    next.focus()
    next.click()
  })
  window.addEventListener('resize', function () { movePill(false) })
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { movePill(false) })
  if (window.ResizeObserver) new ResizeObserver(function () { movePill(false) }).observe(root)
  sync(false)
})()
