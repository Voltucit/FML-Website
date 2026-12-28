import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const project = 'Voltucit/FocusMinecraft-Launcher'
const releases = 'https://github.com/' + project + '/releases/'

// 仅发布公开数据，不保存请求头、上传者信息或任何临时重定向地址。
export function compile(records, latest, stars, checked = Date.now()) {
  const tag = latest.tag_name
  if (!Number.isSafeInteger(stars) || stars < 0 || !/^v[\w.+-]+$/i.test(tag) ||
      latest.draft !== false || latest.prerelease !== false || !latest.published_at ||
      decodeURIComponent(latest.html_url) !== releases + 'tag/' + tag) throw Error('Invalid release metadata')
  const versions = []
  const seen = new Set()
  for (const item of records) {
    if (item.draft || !item.published_at || !item.tag_name || seen.has(item.tag_name)) continue
    seen.add(item.tag_name)
    versions.push({ tag: item.tag_name, date: item.published_at.slice(0, 10), preview: item.prerelease, body: item.body || '' })
  }
  if (!versions.some(item => item.tag === tag && item.preview === false)) throw Error('Release list not yet synchronized')
  const file = 'FMLauncher-' + tag.slice(1).replaceAll('+', '-') + '-win-x64.zip'
  const assets = latest.assets.filter(asset => asset.name === file && asset.state === 'uploaded' &&
      asset.size > 0 && decodeURIComponent(asset.browser_download_url) === releases + 'download/' + tag + '/' + file)
    .map(({ name, size, state, browser_download_url }) => ({ name, size, state, browser_download_url }))
  return {
    checked, stars, versions,
    latest: { tag_name: tag, html_url: latest.html_url, published_at: latest.published_at, draft: false, prerelease: false, assets }
  }
}

async function request(endpoint) {
  const response = await fetch('https://api.github.com/repos/' + project + endpoint, {
    redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }
  })
  if (!response.ok) throw Error(endpoint + ' returned HTTP ' + response.status)
  return response.json()
}

async function sync() {
  if (!process.env.GITHUB_TOKEN) throw Error('Requires GitHub Actions token')
  const records = []
  const [repo, latest] = await Promise.all([request(''), request('/releases/latest')])
  for (let page = 1; ; page++) {
    const batch = await request('/releases?per_page=100&page=' + page)
    records.push(...batch)
    if (batch.length < 100) break
  }
  const data = compile(records, latest, repo.stargazers_count)
  writeFileSync('releases.json', JSON.stringify(data, null, 2) + '\n')
  console.log(data.latest.tag_name, data.versions.length, 'releases')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await sync()
