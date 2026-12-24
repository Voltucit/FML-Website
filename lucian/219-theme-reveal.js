// Lucian UX/UI Prompt #219 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#219
// Compatibility entry for pages cached before the toggle moved into main.js.
(function () {
  if (window.__fmlThemeToggleReady) return
  var btn = document.getElementById('theme')
  var root = document.documentElement
  if (!btn) return
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  var meta = document.querySelector('meta[name="theme-color"]')

  function themeKey() {
    return document.body.classList.contains('launcher') ? 'fml-studio-theme' :
      document.querySelector('.catalog') ? 'fml-product-theme' : 'fml-theme'
  }
  function labels() {
    var dark = root.dataset.theme === 'dark'
    btn.title = dark ? '切换浅色模式' : '切换深色模式'
    btn.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式')
    btn.setAttribute('aria-pressed', String(dark))
    if (meta) meta.content = dark ? '#120d1d' : '#f8f3f8'
  }
  function applyTheme() {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    labels()
    try { localStorage.setItem(themeKey(), root.dataset.theme) } catch (e) {}
  }
  btn.addEventListener('click', function () {
    var r = btn.getBoundingClientRect()
    var x = r.left + r.width / 2
    var y = r.top + r.height / 2
    var radius = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 24
    root.style.setProperty('--fml-reveal-x', x.toFixed(1) + 'px')
    root.style.setProperty('--fml-reveal-y', y.toFixed(1) + 'px')
    root.style.setProperty('--fml-reveal-r', radius + 'px')
    var applied = false
    function commit() {
      if (applied) return
      applied = true
      applyTheme()
    }
    if (!document.startViewTransition || reduced.matches) { commit(); return }
    try {
      var transition = document.startViewTransition(commit)
      if (transition && transition.finished && transition.finished.catch) transition.finished.catch(function () {})
    } catch (e) {
      commit()
    }
    setTimeout(commit, 160)
  })
  labels()
  window.__fmlThemeToggleReady = true
})()
