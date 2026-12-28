const film = $('#film')
const downloadWall = $('.download-wall')
if (downloadWall) {
  let inView = false
  let animate = !reduced.matches && !navigator.connection?.saveData
  const toggle = $('#wall-playback')
  function syncDownloadWall() {
    if (inView && pageVisible() && animate) {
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
      wallRequested = false
      syncWallpaper()
      syncDownloadWall()
    }
  })
  function syncMedia() {
    syncPlayback()
    syncWallpaper()
    syncDownloadWall()
  }
  document.addEventListener('visibilitychange', syncMedia)
  const observeDialog = new MutationObserver(syncMedia)
  document.querySelectorAll('dialog').forEach(el => observeDialog.observe(el, { attributes: true, attributeFilter: ['open'] }))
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

// 分享明确选中的预览参数，不写入本机文件、账号、搜索词、房间名或邀请信息。
function setupFeatureLinks() {
  const copy = $('#copy-demo')
  const fallback = $('#demo-url')
  const selected = group => [...group.querySelectorAll('button')].findIndex(b => b.getAttribute('aria-pressed') === 'true')
  const actual = (list, name) => list.findIndex(item => item[0] === name)
  function buildLink() {
    const demo = cards[active].dataset.example
    if (demo === 'home') {
      return '#skin=' + Number($('.desktop').classList.contains('blue')) + widgets.map(el => Number(el.checked)).join('')
    }
    const state = new URLSearchParams({ demo })
    const put = (key, value) => state.set(key, String(value))
    if (demo === 'skin') {
      put('layout', packButtons[packIndex].dataset.pack)
      put('step', packStep)
    } else if (demo === 'wallpaper') {
      const wall = library.querySelector('[aria-pressed=true]')
      if (wall) {
        put('wall', wall.dataset.video)
        put('motion', Number(wallRequested))
      }
    } else if (demo === 'room') {
      put('step', selected(roomStepsBar))
      if (capacity.validity.valid) put('limit', capacity.value)
      put('joined', joined)
    } else if (demo === 'player') {
      put('look', outfits[worn][0])
      put('cape', selected($('#capes')))
      put('angle', turn.getAttribute('aria-valuenow'))
      put('walk', Number(model.classList.contains('walking')))
    } else if (demo === 'versions') {
      const game = games[currentGame]
      put('game', currentGame < 3 ? currentGame : 'custom')
      put('version', game.version)
      put('loader', game.loader)
      put('ram', game.ram)
      put('java', game.java)
      put('dir', game.dir)
    } else if (demo === 'mods') {
      put('mod', mods[modIndex][0])
      put('loader', $('#mod-loader').value)
    } else if (demo === 'shader') {
      put('scene', scenes[sceneIndex][0])
      put('photo', photo)
    }
    return '#' + state
  }
  function openDemo() {
    if (!location.hash.startsWith('#demo=')) return
    const args = new URLSearchParams(location.hash.slice(1))
    const demo = args.get('demo')
    const card = cards.find(item => item.dataset.example === demo)
    if (!card) return
    function integer(key, max, initial = 0, min = 0) {
      const value = Number(args.get(key))
      return args.has(key) && Number.isInteger(value) && value >= min && value <= max ? value : initial
    }
    const option = (id, key) => [...$(id).options].find(item => item.value === args.get(key))?.value
    card.click()
    if (demo === 'skin') {
      const index = packButtons.findIndex(b => b.dataset.pack === args.get('layout'))
      if (index >= 0) showPack(index, integer('step', 3))
    } else if (demo === 'wallpaper') {
      const wall = [...library.querySelectorAll('button')].find(b => b.dataset.video === args.get('wall'))
      if (wall) {
        wallRequested = args.get('motion') !== '0' && !reduced.matches && !navigator.connection?.saveData
        wall.click()
      }
    } else if (demo === 'player' && args.has('look')) {
      wear(Math.max(0, actual(outfits, args.get('look'))))
      $('#capes').children[integer('cape', 3, 3)].click()
      rotate(integer('angle', 359, 332))
      if (model.classList.contains('walking') !== (args.get('walk') === '1' && !reduced.matches)) $('#walk').click()
    } else if (demo === 'room' && args.has('step')) {
      capacity.value = integer('limit', 128, 8, 2)
      roomPage(0)
      const next = integer('step', 3)
      joined = integer('joined', Math.min(next === 3 ? guests.length : guests.length - 1, capacity.valueAsNumber - 1))
      roomPage(next)
    } else if (demo === 'versions' && args.has('game')) {
      let index = integer('game', 2)
      const version = option('#game-version', 'version')
      const loader = option('#game-loader', 'loader')
      if (args.get('game') === 'custom' && version && loader) {
        index = games.findIndex((g, i) => i >= 3 && g.name === '分享的版本' && g.version === version && g.loader === loader)
        if (index < 0) {
          index = games.length
          games.push({ name: '分享的版本', version, loader, ram: 4, java: 0, dir: 0 })
          addInstance(games[index], index)
        }
      }
      const game = games[index]
      game.java = integer('java', 2, game.java)
      game.dir = integer('dir', 1, game.dir)
      const ram = Number(args.get('ram'))
      if (ram >= 1 && ram <= 12 && Number.isInteger(ram * 2)) game.ram = ram
      selectGame(index)
    } else if (demo === 'mods' && args.has('mod')) {
      $('#mod-search').value = ''
      $('#mod-loader').value = option('#mod-loader', 'loader') || ''
      modIndex = Math.max(0, actual(mods, args.get('mod')))
      showMod()
    } else if (demo === 'shader' && args.has('scene')) {
      showScene(Math.max(0, actual(scenes, args.get('scene'))))
      showPhoto(integer('photo', 2))
    }
    workspace.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  copy.onclick = () => {
    if (cards[active].dataset.example === 'wallpaper' && localUrl) {
      wallStatus.textContent = '链接只打开壁纸演示，本机文件不会分享。'
    }
    copyAddress(copy, fallback, buildLink())
  }
  for (const link of document.querySelectorAll('[data-demo-link]')) link.hash = 'demo=' + link.dataset.demoLink
  window.addEventListener('fml:featurechange', ({ detail }) => {
    fallback.hidden = true
    clearTimeout(copyTimers.get(copy))
    copy.querySelector('span').textContent = '分享当前预览'
    if (location.hash.startsWith('#demo=') && new URLSearchParams(location.hash.slice(1)).get('demo') !== detail.card.dataset.example) {
      history.replaceState(history.state, '', '#demo=' + detail.card.dataset.example)
    }
  })
  window.addEventListener('hashchange', openDemo)
  openDemo()
}
setupFeatureLinks()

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
