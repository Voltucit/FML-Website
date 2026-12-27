// 版本设置和已添加的资源只保存在当前页面。
const games = [
  { name: '林间生存', version: '1.21.1', loader: 'Fabric', ram: 4, java: 1, dir: 0 },
  { name: '机械工坊', version: '1.21.1', loader: 'NeoForge', ram: 8, java: 1, dir: 0 },
  { name: '原版冒险', version: '1.20.1', loader: '原版', ram: 3, java: 2, dir: 1 }
]
const instances = $('#instances')
const installForm = $('#install-game')
const memory = $('#game-memory')
let currentGame = 0

function addInstance(game, index) {
  const item = document.createElement('button')
  item.setAttribute('aria-pressed', 'false')
  item.innerHTML = '<img loading="lazy" decoding="async" alt=""><span><b></b><small></small></span>'
  const scene = ['forest', 'stars', 'rain'][index % 3]
  item.dataset.scene = './assets/live/' + scene + '.jpg'
  item.querySelector('img').src = './assets/thumbs/' + scene + '.webp'
  item.querySelector('b').textContent = game.name
  item.querySelector('small').textContent = game.version + ' · ' + game.loader
  item.onclick = () => selectGame(index)
  instances.append(item)
}

function selectGame(index) {
  if (index >= 0) currentGame = index
  choose(instances, index)
  const game = games[index]
  const installing = !game
  installForm.hidden = !installing
  $('#game-options').hidden = installing
  $('#new-game').textContent = installing ? '取消安装' : '＋ 安装游戏'
  $('.game-banner small').textContent = installing ? '原版游戏' : '当前版本'
  $('#game-title').textContent = game?.name || '安装游戏'
  $('#game-summary').textContent = installing ? '网页演示，不会下载游戏文件' : 'Minecraft ' + game.version + '  /  ' + game.loader
  $('.game-banner').style.backgroundImage = 'linear-gradient(90deg,#1b102deb,#1b102d35),url("' + (instances.children[index] || instances.firstChild).dataset.scene + '")'
  if (installing) return
  $('#game-java').selectedIndex = game.java
  $('#game-dir').selectedIndex = game.dir
  memory.value = game.ram
  $('#game-options output').value = game.ram + ' GB'
  $('#game-status').textContent = '每个版本的 Java、内存和目录单独保存，切回来仍然保留。'
  showMod()
  showSceneInfo()
}
$('#game-options').oninput = () => {
  const game = games[currentGame]
  game.java = $('#game-java').selectedIndex
  game.dir = $('#game-dir').selectedIndex
  game.ram = memory.valueAsNumber
  $('#game-options output').value = game.ram + ' GB'
  $('#game-status').textContent = '已在本页保存「' + game.name + '」的启动设置。'
}
$('#new-game').onclick = () => selectGame(installForm.hidden ? -1 : currentGame)
installForm.onsubmit = event => {
  event.preventDefault()
  const game = { name: $('#game-name').value.trim(), version: $('#game-version').value, loader: $('#game-loader').value, ram: 4, java: 0, dir: 0 }
  addInstance(game, games.length)
  games.push(game)
  selectGame(games.length - 1)
  $('#game-status').textContent = '已添加示例版本。可以继续为它选择模组和资源包。'
  installForm.reset()
}

const mods = [
  ['fabric', 'Fabric API', 'modmuss50', 'Fabric', '前置与库', '为许多 Fabric 模组提供通用接口。', '织物'],
  ['sodium', 'Sodium', 'jellysquid3', 'Fabric NeoForge Quilt', '性能优化', '优化方块和地形渲染，减少画面卡顿。', '钠 帧率'],
  ['iris', 'Iris Shaders', 'coderbot', 'Fabric NeoForge Quilt', '光影支持', '为游戏添加光影包加载功能，可搭配 Sodium 使用。', '虹膜'],
  ['culling', 'Entity Culling', 'tr7zw', 'Fabric Forge NeoForge Quilt', '性能优化', '跳过被墙体遮挡的实体，减少不必要的渲染。', '实体渲染机制优化'],
  ['cloth', 'Cloth Config API', 'shedaniel', 'Fabric Forge NeoForge Quilt', '前置与库', '让模组可以在游戏内提供图形化设置菜单。', '布料配置']
]
const scenes = [
  ['reimagined', 'Complementary Reimagined', 'EminGTR', '', '光影包', '保留方块轮廓，看看湖面倒影、彩虹和末地的光。'],
  ['bsl', 'BSL Shaders', 'CaptTatsu', '', '光影包', '从草原到山谷，比较自然光、树影和夕阳的层次。'],
  ['fresh', 'Fresh Animations', 'FreshLX', '', '资源包', '为蜜蜂、熊猫和驯服的狼等生物增加动作细节。'],
  ['leaves', "Motschen’s Better Leaves", 'Motschen', '', '资源包', '为树叶补充立体细节，让林间小径和树冠更茂密。']
]
const installed = new Set()
function resourceInfo(panel, resource) {
  const [id, name, author, loaders, type, description] = resource
  const filter = loaders && $('#mod-loader').value
  panel.querySelector('small').textContent = 'Modrinth  ·  ' + author
  panel.querySelector('h3').textContent = name
  panel.querySelector('p').textContent = description
  const target = panel.querySelector('select')
  const action = panel.querySelector('button')
  const status = panel.querySelector('[role=status]')
  target.replaceChildren()
  games.forEach((game, i) => {
    if ((filter && filter !== game.loader) || (loaders && !loaders.split(' ').includes(game.loader))) return
    target.add(new Option(game.name + ' · ' + game.version + ' ' + game.loader, i))
    if (i === currentGame) target.value = i
  })
  function updateAction() {
    action.disabled = !target.options.length
    if (action.disabled) {
      action.textContent = '暂无匹配的游戏'
      status.textContent = '在版本管理里添加对应加载器的示例游戏，或切回「全部加载器」。'
      return
    }
    const added = installed.has(id + ':' + target.value)
    action.textContent = added ? '从示例中移除' : '模拟下载'
    status.textContent = added ? '已添加到「' + games[target.value].name + '」的 ' + (loaders ? 'mods' : type === '光影包' ? 'shaderpacks' : 'resourcepacks') + ' 目录。' :
      type === '光影包' ? '使用时需搭配 Iris 或 OptiFine。' : '仅演示安装流程，不下载文件。'
  }
  target.onchange = updateAction
  action.onclick = () => {
    const key = id + ':' + target.value
    if (installed.has(key)) installed.delete(key)
    else installed.add(key)
    updateAction()
  }
  updateAction()
}

const modList = $('#mod-list')
let modIndex = 1
function showMod() {
  const query = $('#mod-search').value.trim().toLowerCase()
  const loader = $('#mod-loader').value
  const buttons = [...modList.children]
  buttons.forEach((button, i) => {
    button.hidden = !mods[i].join(' ').toLowerCase().includes(query) || (loader && !mods[i][3].split(' ').includes(loader))
  })
  if (buttons[modIndex].hidden) modIndex = Math.max(0, buttons.findIndex(button => !button.hidden))
  const empty = buttons[modIndex].hidden
  $('#no-mod').hidden = !empty
  $('#mod-info').hidden = empty
  if (empty) return
  choose(modList, modIndex)
  $('#mod-info img').src = buttons[modIndex].querySelector('img').src
  resourceInfo($('#mod-info'), mods[modIndex])
}
mods.forEach(([id, name, author, loaders, type], i) => {
  const button = document.createElement('button')
  button.innerHTML = `<img loading="lazy" decoding="async" src="./assets/library/${id}.webp" alt=""><span><b>${name}</b><small>${type} · ${loaders.replaceAll(' ', ' / ')}</small></span>`
  button.setAttribute('aria-pressed', 'false')
  button.onclick = () => { modIndex = i; showMod() }
  modList.append(button)
})
$('#mod-search').oninput = $('#mod-loader').onchange = showMod
$('#no-mod button').onclick = () => {
  $('#mod-search').value = $('#mod-loader').value = ''
  showMod()
}

let sceneIndex = 0
let photo = 0
function showPhoto(page) {
  photo = (page + 3) % 3
  $('#scene-shot').src = './assets/library/' + scenes[sceneIndex][0] + (photo + 1) + '.webp?v=hd'
  $('#scene-shot').alt = scenes[sceneIndex][1] + ' 实景预览 ' + (photo + 1)
  $('#scene-page').textContent = (photo + 1) + ' / 3'
}
function showSceneInfo() {
  resourceInfo($('#scene-info'), scenes[sceneIndex])
}
function showScene(index) {
  sceneIndex = index
  const packs = index >= 2
  choose($('#resource-types'), Number(packs))
  choose($('#scene-list'), index)
  for (const [i, button] of [...$('#scene-list').children].entries()) button.hidden = (i >= 2) !== packs
  showPhoto(0)
  showSceneInfo()
}
scenes.forEach(([id, name], i) => {
  const button = document.createElement('button')
  button.innerHTML = `<img loading="lazy" decoding="async" src="./assets/library/${id}.webp" alt="">${name}`
  button.setAttribute('aria-pressed', 'false')
  button.onclick = () => showScene(i)
  $('#scene-list').append(button)
})
$('#resource-types button').onclick = () => showScene(0)
$('#resource-types button:last-child').onclick = () => showScene(2)
$('.gallery-photo button').onclick = () => showPhoto(photo - 1)
$('.gallery-photo button:last-of-type').onclick = () => showPhoto(photo + 1)
games.forEach(addInstance)
selectGame(0)
showScene(0)
