const project = 'Voltucit/FocusMinecraft-Launcher'
const releases = 'https://github.com/' + project + '/releases/'

// 正式版与热修订的标签、附件名可能不同，以发布页给出的 URL 为准。
async function connectRelease() {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 6500)
  try {
    const response = await fetch('https://api.github.com/repos/' + project + '/releases/latest', {
      signal: controller.signal,
      credentials: 'omit'
    })
    if (!response.ok) return
    const release = await response.json()
    if (release.draft || release.prerelease) return
    const zip = release.assets.find(asset =>
      /^FMLauncher-[\w.+-]+-win-x64\.zip$/.test(asset.name) &&
      asset.browser_download_url.startsWith(releases + 'download/')
    )
    if (!zip) return
    for (const link of document.querySelectorAll('[data-download]')) {
      link.href = zip.browser_download_url
    }
    const info = document.querySelector('#release')
    info.firstChild.textContent = release.tag_name + '  /  Windows x64  /  ' + (zip.size / 1048576).toFixed(1) + ' MB '
    if (release.html_url?.startsWith(releases + 'tag/')) info.href = release.html_url
  } catch {
    // 断网、超时或请求受限时，保留 HTML 中的正式版发布页链接。
  } finally {
    clearTimeout(timeout)
  }
}

const choices = document.querySelectorAll('.choices button')
const shot = document.querySelector('#shot')
for (const item of choices) {
  item.addEventListener('click', () => {
    if (item.getAttribute('aria-pressed') === 'true') return
    for (const button of choices) button.setAttribute('aria-pressed', String(button === item))
    shot.src = './assets/' + item.dataset.image + '.jpg'
    shot.alt = 'FMLauncher ' + item.querySelector('strong').textContent
    document.querySelector('#zoom').href = shot.src
    document.querySelector('figcaption').textContent = item.querySelector('span').textContent
  })
}
connectRelease()
