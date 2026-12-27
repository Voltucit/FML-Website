// Lucian UX/UI Prompt #002 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#002
(function () {
  var root = document.querySelector('.u002.hero-download')
  if (!root) return
  var btn = root.querySelector('.u002-btn')
  var mag = root.querySelector('.u002-mag')
  var txt = root.querySelector('.u002-txt')
  var orb = root.querySelector('.u002-orb')
  var live = root.querySelector('.u002-live')
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)')

  root.addEventListener('pointermove', function (e) {
    if (rm.matches) return
    var r = btn.getBoundingClientRect()
    var dx = e.clientX - (r.left + r.width / 2)
    var dy = e.clientY - (r.top + r.height / 2)
    var p = Math.max(0, 1 - Math.hypot(dx, dy) / 240)
    mag.style.translate = (dx * 0.12 * p).toFixed(1) + 'px ' + (dy * 0.22 * p).toFixed(1) + 'px'
    txt.style.translate = (dx * 0.05 * p).toFixed(1) + 'px ' + (dy * 0.08 * p).toFixed(1) + 'px'
    orb.style.translate = (dx * 0.1 * p).toFixed(1) + 'px ' + (dy * 0.14 * p).toFixed(1) + 'px'
  })
  root.addEventListener('pointerleave', function () {
    mag.style.translate = txt.style.translate = orb.style.translate = '0px 0px'
  })

  // 等待实际版本请求结束，失败、超时和成功都由同一状态复位。
  new MutationObserver(function () {
    var busy = btn.getAttribute('aria-busy') === 'true'
    root.dataset.state = busy ? 'go' : 'idle'
    live.textContent = busy ? '正在检查 Windows 正式版' : ''
  }).observe(btn, { attributes: true, attributeFilter: ['aria-busy'] })
})()
