// Lucian UX/UI Prompt #044 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#044
(function () {
  var roots = Array.prototype.slice.call(document.querySelectorAll('.u044'))
  roots.forEach(function (root) {
    var items = Array.prototype.slice.call(root.querySelectorAll('.u044-it'))
    var qs = items.map(function (it) { return it.querySelector('.u044-q') })
    var uid = 'u044-' + Math.random().toString(36).slice(2, 7)
    items.forEach(function (it, i) {
      var q = qs[i], body = it.querySelector('.u044-body')
      q.id = uid + '-q' + i
      body.id = uid + '-a' + i
      q.setAttribute('aria-controls', body.id)
      body.setAttribute('aria-labelledby', q.id)
    })
    function set(it, open) {
      it.classList.toggle('open', open)
      it.querySelector('.u044-q').setAttribute('aria-expanded', String(open))
      var link = it.querySelector('.u044-a a')
      if (link) link.tabIndex = open ? 0 : -1
    }
    items.forEach(function (it, i) {
      set(it, it.classList.contains('open'))
      qs[i].addEventListener('click', function () {
        var willOpen = !it.classList.contains('open')
        items.forEach(function (o) { if (o !== it) set(o, false) })
        set(it, willOpen)
      })
      qs[i].addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? qs.length - 1 : -2
        if (n === -2) return
        e.preventDefault()
        qs[(n + qs.length) % qs.length].focus()
      })
    })
  })
})()
