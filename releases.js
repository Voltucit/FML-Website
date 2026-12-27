// 历史记录和统计不参与下载决策。直链始终由 main.js 重新查询并校验。
;(function () {
  const api = 'https://api.github.com/repos/Voltucit/FocusMinecraft-Launcher'
  const project = 'https://github.com/Voltucit/FocusMinecraft-Launcher/releases'
  const key = 'fml-release-history-v1'
  const lifetime = 15 * 60 * 1000
  const dialog = $('#changelog')
  const picker = $('#log-version')
  const content = $('#log-content')
  let historyData
  let latest
  let loading = false
  let nextCheck = 0
  let selectedTag = ''
  let rendered

  async function request(url) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetch(url, { credentials: 'omit', signal: controller.signal, cache: 'no-cache' })
      if (!response.ok) throw Error('HTTP ' + response.status)
      return await response.json()
    } finally {
      clearTimeout(timeout)
    }
  }

  async function fetchVersions() {
    const versions = []
    const seen = new Set()
    let downloads = 0
    for (let page = 1; ; page++) {
      const records = await request(api + '/releases?per_page=100&page=' + page)
      const previous = seen.size
      for (const record of records) {
        if (record.draft || !record.tag_name || seen.has(record.tag_name)) continue
        seen.add(record.tag_name)
        versions.push({
          tag: record.tag_name, date: record.published_at.slice(0, 10),
          preview: record.prerelease, body: record.body || ''
        })
        for (const asset of record.assets) {
          if (asset.state === 'uploaded' && /^FMLauncher-.+-win-x64\.zip$/i.test(asset.name)) {
            downloads += asset.download_count
          }
        }
      }
      if (records.length < 100) break
      if (seen.size === previous) throw Error('重复的分页数据')
    }
    if (!versions.length) throw Error('暂无发布记录')
    return { versions, downloads }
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

  function showNotes() {
    const entry = versions().find(item => item.tag === picker.value)
    if (!entry || (rendered?.tag === entry.tag && rendered.body === entry.body && rendered.date === entry.date)) return
    rendered = entry
    $('#log-date').textContent = entry.date || ''
    $('#log-date').dateTime = entry.date || ''
    $('#log-link').href = project + '/tag/' + encodeURIComponent(entry.tag)
    content.replaceChildren(notes(entry.body.trim() || '该版本没有填写更新说明。'))
    content.scrollTop = 0
  }

  function render() {
    const items = versions()
    const stable = items.find(item => !item.preview)
    const cached = historyData && (historyData.snapshot || Date.now() - historyData.checked >= lifetime)
    const source = cached ? ' · 缓存于 ' + new Date(historyData.checked).toLocaleDateString('zh-CN') : ''
    if (historyData && stable) {
      $('#zip-total').textContent = historyData.downloads.toLocaleString('zh-CN')
      $('#star-total').textContent = historyData.stars.toLocaleString('zh-CN')
      $('#published').textContent = stable.date
      $('#stats-source').textContent = 'GitHub · 仅统计 Windows x64 ZIP 下载次数' + source
      $('.project-data').hidden = false
    }
    if (!dialog.open) return
    $('#log-source').textContent = historyData ? items.length + ' 个版本' + source : loading ? '正在获取历史版本…' : '历史记录暂不可用'
    if (!items.length) {
      content.textContent = loading ? '正在获取更新日志…' : '暂时无法加载更新日志，请在 GitHub 查看。'
      return
    }
    picker.replaceChildren(...items.map(item => new Option(item.tag + (item.preview ? ' · 预发布' : ''), item.tag)))
    picker.disabled = false
    picker.value = items.find(item => item.tag === selectedTag)?.tag || stable?.tag || items[0].tag
    showNotes()
  }

  async function refresh(force = false) {
    if (loading || document.hidden || (!force && Date.now() < nextCheck)) return
    loading = true
    nextCheck = Date.now() + lifetime
    try {
      const [details, repo] = await Promise.all([fetchVersions(), request(api)])
      if (!Number.isSafeInteger(repo.stargazers_count)) throw Error('缺少 Stars 数据')
      historyData = { ...details, checked: Date.now(), stars: repo.stargazers_count }
      try { localStorage.setItem(key, JSON.stringify(historyData)) } catch {}
    } catch {
      // 不用残缺的分页结果覆盖上一次完整统计。
      nextCheck = Date.now() + 5 * 60 * 1000
    } finally {
      loading = false
      render()
    }
  }

  function valid(data) {
    return data && Number.isFinite(data.checked) && Number.isSafeInteger(data.stars) &&
      Number.isSafeInteger(data.downloads) && Array.isArray(data.versions) && data.versions.length &&
      data.versions.every(v => v && typeof v.tag === 'string' && typeof v.body === 'string' && typeof v.date === 'string')
  }

  picker.onchange = () => {
    selectedTag = picker.value
    showNotes()
  }
  for (const link of document.querySelectorAll('[data-log], .badge')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', event => {
      if (!dialog.showModal || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      showNav(false)
      selectedTag = ''
      content.scrollTop = 0
      dialog.showModal()
      refresh()
      render()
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
    if (changed && !historyData?.versions.some(item => item.tag === latest.tag)) refresh(true)
    render()
  })
  window.addEventListener('online', () => refresh(true))
  document.addEventListener('visibilitychange', () => refresh())
  setInterval(() => refresh(), lifetime)
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (valid(saved)) {
      historyData = saved
      nextCheck = Math.min(Date.now(), saved.checked) + lifetime
      render()
    }
  } catch {}
  if (!historyData) {
    request('./assets/releases.json').then(data => {
      // 站内快照始终标明缓存日期，即便刚刚发布。
      if (!historyData && valid(data)) {
        historyData = { ...data, snapshot: true }
        render()
      }
    }).catch(() => {})
  }
  refresh()
})()
