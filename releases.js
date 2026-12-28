// 历史记录和统计不参与下载决策。直链始终由 main.js 重新查询并校验。
;(function () {
  const project = 'https://github.com/Voltucit/FocusMinecraft-Launcher/releases'
  const lifetime = 5 * 60 * 1000
  const dialog = $('#changelog')
  const picker = $('#log-version')
  const content = $('#log-content')
  let historyData
  let latest
  let loading = false
  let nextCheck = 0
  let selectedTag = ''
  let rendered

  async function fetchVersions() {
    const versions = []
    const seen = new Set()
    for (let page = 1; ; page++) {
      const records = await releaseSource.request('/releases?per_page=100&page=' + page)
      const previous = seen.size
      for (const record of records) {
        if (record.draft || !record.published_at || !record.tag_name || seen.has(record.tag_name)) continue
        seen.add(record.tag_name)
        versions.push({
          tag: record.tag_name, date: record.published_at.slice(0, 10),
          preview: record.prerelease, body: record.body || ''
        })
      }
      if (records.length < 100) break
      if (seen.size === previous) throw Error('重复的分页数据')
    }
    if (!versions.length) throw Error('暂无发布记录')
    return versions
  }

  // 只解释标题、列表、加粗和行内代码。发布说明中的 HTML 保留为纯文本。
  function notes(text) {
    const fragment = document.createDocumentFragment()
    let list
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim()
      if (!line) continue
      const bullet = /^[-*+] /.test(line)
      const heading = /^#{1,6} /.test(line)
      const row = document.createElement(bullet ? 'li' : heading ? 'h3' : 'p')
      if (!bullet) list = null
      if (bullet && !list) {
        list = document.createElement('ul')
        fragment.append(list)
      }
      for (const token of line.replace(/^(?:#{1,6}|[-*+]) /, '').split(/(\*\*.+?\*\*|\x60[^\x60]+\x60)/g)) {
        const bold = token.startsWith('**') && token.endsWith('**') && token.length > 4
        if (!bold && !(token.startsWith('\x60') && token.endsWith('\x60') && token.length > 2)) {
          row.append(token)
          continue
        }
        const element = document.createElement(bold ? 'strong' : 'code')
        element.textContent = bold ? token.slice(2, -2) : token.slice(1, -1)
        row.append(element)
      }
      ;(list || fragment).append(row)
    }
    return fragment
  }

  function versions() {
    const items = historyData?.versions || []
    return latest ? [latest, ...items.filter(item => item.tag !== latest.tag)] : items
  }

  const search = $('#log-search')
  const filters = $('#log-filters')
  const copy = $('#log-copy')
  const manual = $('#log-url')
  const tagLabel = entry => entry.tag + (entry.preview ? ' · 预发布' : /hotfix/i.test(entry.tag) ? ' · 热修订' : '')
  let activated = false
  let snapshotLoading = false

  function showNotes() {
    const entry = versions().find(item => item.tag === picker.value)
    copy.disabled = !entry
    filters.hidden = !entry
    manual.hidden = true
    if (!entry) {
      rendered = null
      $('#log-date').textContent = ''
      $('#log-link').href = project
      content.textContent = loading || snapshotLoading ? '正在获取更新日志…' :
        search.value ? '没有找到匹配的版本，请换一个版本号。' : '暂时无法加载更新日志，请在 GitHub 查看。'
      return
    }
    if (rendered?.tag === entry.tag && rendered.body === entry.body && rendered.date === entry.date) return
    rendered = entry
    $('#log-date').textContent = entry.date || ''
    $('#log-date').dateTime = entry.date || ''
    $('#log-link').href = project + '/tag/' + encodeURIComponent(entry.tag)
    const fragment = notes(entry.body.trim() || '该版本没有填写更新说明。')
    const categories = new Set()
    let group = ''
    for (const row of fragment.children) {
      if (row.tagName === 'H3') {
        const name = row.textContent.trim()
        group = /新增|新功能/.test(name) ? '新增' : /修复|修正/.test(name) ? '修复' : /改进|优化/.test(name) ? '优化' : ''
        if (group) categories.add(group)
      }
      row.dataset.group = group
    }
    content.replaceChildren(fragment)
    content.scrollTop = 0
    filters.replaceChildren()
    filters.hidden = !categories.size
    for (const label of ['全部', ...categories]) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.setAttribute('aria-pressed', String(label === '全部'))
      button.onclick = () => {
        for (const item of filters.children) item.setAttribute('aria-pressed', String(item === button))
        for (const row of content.children) row.hidden = label !== '全部' && row.dataset.group !== label
        content.scrollTop = 0
      }
      filters.append(button)
    }
  }

  function render() {
    const items = versions()
    const stable = items.filter(item => !item.preview)
    const source = historyData?.source ? ' · ' + historyData.source : ''
    if (historyData) {
      $('#stable-total').textContent = stable.length.toLocaleString('zh-CN')
      $('#star-total').textContent = historyData.stars?.toLocaleString('zh-CN') || '—'
      $('#published').textContent = stable[0]?.date || '—'
      $('#stats-source').textContent = '数据来自 GitHub，正式版数量不含预发布版' + source
      $('.project-data').hidden = false
    }
    if (!dialog.open) return
    const query = search.value.trim().toLowerCase()
    const found = items.filter(item => tagLabel(item).toLowerCase().includes(query))
    $('#log-source').textContent = query ? '找到 ' + found.length + ' 个版本' :
      historyData ? items.length + ' 个版本' + source : loading ? '正在获取历史版本…' : '历史记录暂不可用'
    picker.replaceChildren(...found.map(item => new Option(tagLabel(item), item.tag)))
    picker.disabled = !found.length
    const requested = found.find(item => item.tag === selectedTag)
    if (selectedTag && !requested && !query) picker.selectedIndex = -1
    else picker.value = requested?.tag || found.find(item => !item.preview)?.tag || found[0]?.tag || ''
    showNotes()
    if (selectedTag && !requested && !query && !loading && !snapshotLoading) {
      content.textContent = '当前记录中未找到分享的版本，可以切换其他版本或在 GitHub 查看。'
      $('#log-link').href = project + '/tag/' + encodeURIComponent(selectedTag)
    }
  }
  search.oninput = () => { selectedTag = ''; render() }
  picker.onchange = () => { selectedTag = picker.value; showNotes() }
  copy.onclick = () => {
    if (picker.value) copyAddress(copy, manual, '#release=' + encodeURIComponent(picker.value))
  }

  // Stars 和历史记录独立刷新。单个接口失败时不丢弃另一个接口的有效结果。
  async function refresh(force = false) {
    if (loading || document.hidden || (!force && Date.now() < nextCheck)) return
    loading = true
    nextCheck = Date.now() + lifetime
    try {
      const [list, repo] = await Promise.allSettled([fetchVersions(), releaseSource.request('')])
      const records = list.status === 'fulfilled' ? list.value : null
      const stars = repo.status === 'fulfilled' ? repo.value.stargazers_count : null
      const hasStars = Number.isSafeInteger(stars) && stars >= 0
      const complete = records && hasStars
      const backup = complete ? null : (await releaseSource.fallback()) || historyData
      if (!complete) nextCheck = Date.now() + 5 * 60 * 1000
      if (!records && !backup) return
      historyData = {
        versions: records || backup.versions,
        stars: hasStars ? stars : backup?.stars,
        source: complete ? '' : backup?.source || '部分数据暂不可用',
        checked: complete ? Date.now() : backup?.checked || 0
      }
    } finally {
      loading = false
      render()
    }
  }

  function activate() {
    if (!activated) {
      activated = true
      observer.disconnect()
      snapshotLoading = true
      releaseSource.bundledData().then(data => {
        if (!historyData && data) historyData = data
      }).finally(() => { snapshotLoading = false; render() })
      setInterval(() => refresh(), lifetime)
    }
    refresh()
    render()
  }
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) activate()
  }, { rootMargin: '480px' })
  observer.observe($('#download'))

  function openLog(tag = '') {
    showNav(false)
    selectedTag = tag
    search.value = ''
    rendered = null
    if (!dialog.open) dialog.showModal()
    activate()
    if (tag && !loading && !versions().some(item => item.tag === tag)) refresh(true)
  }
  for (const link of document.querySelectorAll('[data-log], .badge')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (!dialog.showModal || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      openLog()
    })
  }
  for (const panel of document.querySelectorAll('.site-dialog')) {
    panel.addEventListener('click', event => {
      if (event.target !== panel) return
      const r = panel.getBoundingClientRect()
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close()
    })
  }
  window.addEventListener('fml:release', ({ detail }) => {
    const changed = latest?.tag !== detail.tag
    latest = { tag: detail.tag, date: detail.date, body: detail.body, preview: false }
    if (!activated) return
    if (detail.snapshot && (!historyData || detail.snapshot.checked >= historyData.checked)) {
      historyData = detail.snapshot
    } else if (changed && !historyData?.versions.some(item => item.tag === latest.tag)) refresh(true)
    render()
  })
  window.addEventListener('online', () => { if (activated) refresh(true) })
  document.addEventListener('visibilitychange', () => { if (activated) refresh() })
  function sharedRelease() {
    if (!location.hash.startsWith('#release=')) {
      if (dialog.open) dialog.close()
      return
    }
    let tag
    try { tag = decodeURIComponent(location.hash.slice(9)) } catch { return }
    if (tag && tag.length <= 128 && !/[\u0000-\u001F]/.test(tag)) openLog(tag)
  }
  dialog.addEventListener('close', () => {
    if (location.hash.startsWith('#release=')) history.replaceState(history.state, '', location.pathname + location.search)
  })
  window.addEventListener('hashchange', sharedRelease)
  sharedRelease()
})()
