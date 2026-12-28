;(function () {
  const box = $('#lightbox')
  const frame = $('.image-frame')
  const photo = frame.querySelector('img')
  const zoomReadout = $('#image-fit')
  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))
  let shots = []
  let index = 0
  let scale = 1
  let offsetX = 0
  let offsetY = 0
  let drag
  let onChange

  function position() {
    offsetX = clamp(offsetX, Math.max(0, (photo.clientWidth * scale - frame.clientWidth) / 2))
    offsetY = clamp(offsetY, Math.max(0, (photo.clientHeight * scale - frame.clientHeight) / 2))
    photo.style.transform = 'translate(' + offsetX + 'px,' + offsetY + 'px) scale(' + scale + ')'
    frame.classList.toggle('zoomed', scale > 1)
    zoomReadout.textContent = Math.round(scale * 100) + '%'
    $('#image-less').disabled = scale <= 1
    $('#image-more').disabled = scale >= 5
  }
  function zoom(value, x = 0, y = 0) {
    const next = Math.max(1, Math.min(value, 5))
    offsetX = x - (x - offsetX) * next / scale
    offsetY = y - (y - offsetY) * next / scale
    scale = next
    position()
  }
  function show(i) {
    index = (i + shots.length) % shots.length
    const shot = shots[index]
    $('#lightbox-title').textContent = photo.alt = shot.name
    $('#image-link').href = photo.src = shot.url
    $('#image-position').textContent = (index + 1) + ' / ' + shots.length
    $('#image-prev').disabled = $('#image-next').disabled = shots.length < 2
    zoom(1)
    onChange?.(index)
  }
  function inspect(items, start, sync) {
    if (!items.length || start < 0) return
    shots = items
    onChange = sync
    box.showModal()
    show(start)
  }
  photo.onload = position
  window.addEventListener('resize', () => { if (box.open) position() })
  $('.lightbox-head button').onclick = () => box.close()
  $('#image-prev').onclick = () => show(index - 1)
  $('#image-next').onclick = () => show(index + 1)
  $('#image-more').onclick = () => zoom(scale * 1.35)
  $('#image-less').onclick = () => zoom(scale / 1.35)
  zoomReadout.onclick = () => zoom(1)
  box.onkeydown = event => {
    const action = { ArrowLeft: 'image-prev', ArrowRight: 'image-next', '+': 'image-more', '=': 'image-more', '-': 'image-less', '0': 'image-fit' }[event.key]
    if (action && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      document.getElementById(action).click()
    }
  }
  frame.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return
    event.preventDefault()
    const rect = frame.getBoundingClientRect()
    zoom(scale * (event.deltaY < 0 ? 1.18 : 1 / 1.18),
      event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2)
  }, { passive: false })
  frame.ondblclick = () => zoom(scale === 1 ? 2 : 1)
  frame.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    frame.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: offsetX, startY: offsetY }
  }
  frame.onpointermove = event => {
    if (drag?.id !== event.pointerId || scale === 1) return
    offsetX = drag.startX + event.clientX - drag.x
    offsetY = drag.startY + event.clientY - drag.y
    position()
  }
  frame.onpointerup = event => {
    if (drag?.id !== event.pointerId) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (scale === 1 && Math.abs(dx) > Math.max(48, Math.abs(dy))) show(index + (dx < 0 ? 1 : -1))
    drag = null
  }
  frame.onpointercancel = () => { drag = null }
  box.onclick = event => { if (event.target === box) box.close() }

  // 保留原图链接的 Ctrl / Command 点击和右键菜单。
  function imageLink(link, open) {
    link.onclick = event => {
      if (!box.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      open()
    }
  }
  function zoomableImage(el, open) {
    el.setAttribute('role', 'button')
    el.tabIndex = 0
    el.title = '放大查看'
    el.onclick = open
    el.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        open()
      }
    }
  }
  const screenCards = cards.filter(card => card.href)
  imageLink($('#original'), () => inspect(screenCards.map(card => ({
    name: card.querySelector('.category').textContent, url: card.href
  })), screenCards.indexOf(cards[active])))
  imageLink($('#pack-shot'), () => {
    const prefix = ['skin-', 'export-', 'edit-', 'skin-'][packStep]
    inspect(packButtons.map(button => ({
      name: '林间 · ' + button.textContent, url: './assets/live/' + prefix + button.dataset.pack + '.jpg'
    })), packIndex)
  })
  zoomableImage($('#layout-shot'), () => {
    const steps = [...document.querySelectorAll('.layout-guide button')]
    inspect(steps.map(step => ({ name: step.textContent, url: './assets/live/' + step.dataset.shot + '.jpg' })),
      steps.findIndex(step => step.getAttribute('aria-pressed') === 'true'))
  })
  zoomableImage($('#scene-shot'), () => {
    const scene = scenes[sceneIndex]
    inspect([1, 2, 3].map(n => ({ name: scene[1], url: './assets/library/' + scene[0] + n + '.webp?v=hd' })),
      Number($('#scene-page').textContent.split('/')[0]) - 1, showPhoto)
  })

  const strip = $('#skin-strip')
  const designs = [...strip.children]
  const categories = $('.collection-filters')
  const preview = $('#skin-stage img')
  const share = $('#design-share')
  let chosen = designs[0]

  function selectDesign(button) {
    chosen = button
    const id = button.dataset.design
    const name = button.textContent.trim()
    const title = '林间 · ' + name
    choose(strip, designs.indexOf(button))
    preview.src = './assets/live/skin-' + id + '.jpg'
    preview.alt = title
    $('#skin-meta').textContent = '林间系列 · ' + button.dataset.count + ' 个组件'
    $('#design-title').textContent = name
    const source = packButtons.findIndex(item => item.dataset.pack === id)
    $('#design-description').textContent = packDescriptions[source]
    $('#design-download').href = './assets/packs/' + title + '.fmlskin'
    $('#design-download').download = title + '.fmlskin'
    $('#design-url').hidden = true
    clearTimeout(copyTimers.get(share))
    share.textContent = '复制链接'
    if (location.hash.startsWith('#gallery=') && location.hash !== '#gallery=' + id) {
      history.replaceState(history.state, '', '#gallery=' + id)
    }
  }
  function filterDesigns(filter, selected) {
    const list = [...categories.children]
    choose(categories, list.indexOf(filter))
    for (const item of designs) item.hidden = filter !== list[0] && item.dataset.kind !== filter.textContent
    selectDesign(selected || (chosen.hidden ? designs.find(item => !item.hidden) : chosen))
  }
  for (const item of categories.children) item.onclick = () => filterDesigns(item)
  for (const item of designs) item.onclick = () => selectDesign(item)
  share.onclick = () => copyAddress(share, $('#design-url'), '#gallery=' + chosen.dataset.design)
  $('#skin-stage').onclick = () => {
    const visible = designs.filter(item => !item.hidden)
    inspect(visible.map(item => ({
      name: '林间 · ' + item.textContent.trim(),
      url: './assets/live/skin-' + item.dataset.design + '.jpg'
    })), visible.indexOf(chosen), i => selectDesign(visible[i]))
  }
  function openDesign() {
    const item = designs.find(button => location.hash === '#gallery=' + button.dataset.design)
    if (!item) return
    filterDesigns(categories.firstElementChild, item)
    $('#gallery').scrollIntoView({ behavior: 'instant' })
  }
  window.addEventListener('hashchange', openDesign)
  openDesign()

  const sections = [...document.querySelectorAll('#nav a[href^="#"]')].map(link => ({ link, section: $(link.hash) }))
  let scheduled = false
  function highlight() {
    scheduled = false
    const line = Math.max(130, Math.min(innerHeight * .35, 280))
    const current = sections.filter(({ section }) => section.getBoundingClientRect().top <= line).pop()
    for (const item of sections) {
      if (item === current) item.link.setAttribute('aria-current', 'location')
      else item.link.removeAttribute('aria-current')
    }
  }
  function schedule() {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(highlight)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  new ResizeObserver(schedule).observe(document.querySelector('main'))
  highlight()

  // 光点固定在背景层，滚出首屏时暂停。
  const dust = $('.sky-dust')
  for (let i = 1; i <= 46; i++) {
    const point = document.createElement('i')
    const height = 3 + (i * i * 2.71828 + i * 27.96) % 94
    point.style.cssText = 'left:' + (i * 61.8 % 100) + '%;top:' + height +
      '%;animation-delay:-' + (i * 1.45 % 12) + 's;animation-duration:' + (7 + i % 6) + 's'
    dust.append(point)
  }
  new IntersectionObserver(([entry]) => {
    dust.classList.toggle('drifting', entry.isIntersecting)
  }).observe(dust)
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('arrived')
      reveal.unobserve(entry.target)
    }
  }, { threshold: .06 })
  document.querySelectorAll('.manual-card, .collection-body').forEach((el, i) => {
    el.style.setProperty('--delay', (i % 3) * 55 + 'ms')
    reveal.observe(el)
  })
})()
