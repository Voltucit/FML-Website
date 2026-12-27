// 每一面分别读取 64×64 皮肤纹理的底层和外层。霜羽使用 3 像素宽的纤细手臂。
const outfits = [
  ['frost', '霜羽'], ['orbit', '星际旅人'], ['panda', '竹林熊猫'], ['bamboo', '青竹剑客'],
  ['ember', '熔岩守卫'], ['peach', '樱花信使'], ['tide', '海风船长'], ['cobalt', '蓝电机甲'],
  ['fox', '赤尾狐'], ['frostknight', '冰原骑士'], ['sunny', '向日葵'], ['maple', '秋枫']
]
const portraitGrid = $('#outfits')
const faceStrip = document.createElement('span')
faceStrip.className = 'face-strip'
faceStrip.setAttribute('aria-hidden', 'true')
$('.appearance').append(faceStrip)
const neighbors = [$('#skin-prev'), $('#skin-next')]
const quickLook = $('#quick-look')
for (const button of [...neighbors, quickLook]) {
  const copy = model.cloneNode(true)
  copy.querySelector('.cape').remove()
  button.querySelector('.mini').append(copy)
}
quickLook.onclick = () => {
  $('.appearance').click()
  $('#turn').focus({ preventScroll: true })
}
model.classList.add('amethyst')

function dress(figure, index) {
  const slim = index === 0
  const arm = slim ? 3 : 4
  figure.classList.toggle('slim', slim)
  figure.style.setProperty('--skin', 'url(./assets/skins/' + outfits[index][0] + '.png)')
  // 纹理原点、宽、厚度、外层的偏移。
  const parts = [
    ['.head', 0, 0, 8, 8, 32, 0],
    ['.body', 16, 16, 8, 4, 0, 16],
    ['.arm.left', 40, 16, arm, 4, 0, 16],
    ['.arm.right', 32, 48, arm, 4, 16, 0],
    ['.leg.left', 0, 16, 4, 4, 0, 16],
    ['.leg.right', 16, 48, 4, 4, -16, 0]
  ]
  for (const [selector, x, y, w, d, dx, dy] of parts) {
    const faces = figure.querySelector(selector).children
    const top = y + d
    const offsets = [[x+d, top], [x+2*d+w, top], [x+d+w, top], [x, top], [x+d, y], [x+d+w, y]]
    offsets.forEach(([u, v], i) => {
      faces[i].style.backgroundPosition = `${-u-dx}em ${-v-dy}em, ${-u}em ${-v}em`
    })
  }
}

let worn = 0
function wear(index) {
  worn = (index + outfits.length) % outfits.length
  dress(model, worn)
  dress(quickLook.querySelector('.avatar'), worn)
  rotate(-28)
  choose(portraitGrid, worn)
  $('#skin-name').textContent = outfits[worn][1]
  $('#skin-count').textContent = (worn + 1) + ' / ' + outfits.length
  neighbors.forEach((button, i) => {
    const next = (worn + (i ? 1 : -1) + outfits.length) % outfits.length
    button.setAttribute('aria-label', '试穿' + outfits[next][1])
    dress(button.querySelector('.avatar'), next)
    button.onclick = () => wear(next)
  })
}
outfits.forEach(([id, name], index) => {
  const button = document.createElement('button')
  button.title = name
  button.setAttribute('aria-label', name)
  button.setAttribute('aria-pressed', 'false')
  button.onclick = () => wear(index)
  const head = document.createElement('i')
  head.style.setProperty('--skin', 'url(./assets/skins/' + id + '.png)')
  button.append(head)
  portraitGrid.append(button)
  if (index < 3) faceStrip.append(head.cloneNode())
})
wear(0)

document.querySelectorAll('.layout-guide button').forEach((button, index) => {
  button.onclick = () => {
    choose($('.layout-guide'), index)
    $('#layout-shot').src = './assets/live/' + button.dataset.shot + '.jpg'
    $('#layout-shot').alt = 'FMLauncher ' + button.textContent
  }
})

// 每个预设对应启动器实际导出的文件、主页和预览编辑界面。
const packButtons = [...document.querySelectorAll('#pack-list button')]
const packDescriptions = [
  '左侧展示玩家模型，右侧放时钟、每日一言和频谱，底部切换版本。',
  '用两排面板查看 CPU、内存、网络、磁盘和显卡状态，启动栏固定在底部。',
  '把时钟放在上方，账号、版本和启动按钮集中在下方，留出大片背景。',
  '将联机入口放在右上角，左侧挑选版本，右侧查看最近游玩记录。'
]
const packDownload = $('#pack-download')
const packNext = $('#pack-next')
const packHint = $('#pack-hint')
let packIndex = 0
let packStep = 0

function showPack(index, step) {
  packIndex = index
  packStep = step
  const button = packButtons[index]
  const id = button.dataset.pack
  const name = '林间 · ' + button.textContent
  choose($('#pack-list'), index)
  choose($('#pack-steps'), step)
  const screen = $('#pack-screen')
  const dialog = $('#pack-dialog')
  screen.src = './assets/live/' + (step === 2 ? 'edit-' : 'skin-') + id + '.jpg'
  screen.alt = name + (step === 2 ? '预览编辑' : '主页')
  dialog.hidden = step !== 1
  if (step === 1) dialog.src = './assets/live/export-' + id + '.jpg'
  $('#pack-shot').href = step === 1 ? dialog.src : screen.src
  $('#pack-meta').textContent = ['主页预设', '分享者', '接收者', '应用后'][step] + '  /  ' + [7, 10, 4, 6][index] + ' 个组件'
  $('#pack-title').textContent = name
  $('#pack-detail').textContent = [
    packDescriptions[index],
    '在「导出当前主页」中填写名称，勾选主题色和壁纸编号。导出后，把皮肤包发给好友。',
    '将收到的 .fmlskin 拖进启动器，预览并调整组件。确认布局后点击右上角「完成」。',
    '主页已按这套布局排列。启动器会查找本机的「森林」壁纸，未安装时保留原背景。'
  ][step]
  packDownload.hidden = step === 0
  packDownload.href = './assets/packs/' + name + '.fmlskin'
  packDownload.download = name + '.fmlskin'
  packDownload.querySelector('span').textContent = '下载' + button.textContent + '.fmlskin'
  $('#pack-share').hidden = step > 1
  $('#pack-url').hidden = true
  packNext.textContent = ['导出当前主页', '模拟拖入启动器', '完成并查看效果', '再选一套布局'][step]
  packHint.textContent = [
    '点选缩略图，对比同一张壁纸下的四套主页。',
    '把下载链接拖到「模拟拖入启动器」上，或直接点击按钮。皮肤包不含壁纸视频。',
    '这里只演示导入过程，不会修改本机设置。',
    '下载皮肤包后，可在 FMLauncher 中实际使用。'
  ][step]
}
packButtons.forEach((button, i) => { button.onclick = () => showPack(i, 0) })
document.querySelectorAll('#pack-steps button').forEach((button, i) => {
  button.onclick = () => showPack(packIndex, i)
})
packNext.onclick = () => showPack(packIndex, (packStep + 1) % 4)
packDownload.ondragstart = event => event.dataTransfer.setData('text/fml-preview', String(packIndex))
packNext.ondragover = event => {
  if (packStep === 1) event.preventDefault()
}
packNext.ondrop = event => {
  event.preventDefault()
  if (packStep === 1 && event.dataTransfer.getData('text/fml-preview') === String(packIndex)) showPack(packIndex, 2)
}
$('#pack-share').onclick = async () => {
  const link = (localPreview ? 'index.html' : location.href.split('#')[0]) + '#pack=' + packButtons[packIndex].dataset.pack
  try {
    await navigator.clipboard.writeText(link)
    packHint.textContent = localPreview ? '已复制本机预览地址。发给好友请使用下载的皮肤包。' : '已复制分享链接，好友打开后可预览并下载皮肤包。'
  } catch {
    $('#pack-url').hidden = false
    $('#pack-url').value = link
    $('#pack-url').select()
    packHint.textContent = '请选择并复制预览链接。'
  }
}
function openPack() {
  const index = packButtons.findIndex(button => location.hash === '#pack=' + button.dataset.pack)
  if (index < 0) return
  skinCard.click()
  showPack(index, 2)
  workspace.scrollIntoView()
}
showPack(0, 0)
openPack()
window.addEventListener('hashchange', openPack)

// 本机壁纸与访客选取的文件共用同一层主页控件。
const library = $('#wall-list')
const wallStatus = $('#wall-status')
const still = $('#still')
const localFile = $('#wall-file')
let localUrl
function useWall(name, src, image = false) {
  wallpaper.pause()
  if (localUrl) URL.revokeObjectURL(localUrl)
  localUrl = src.startsWith('blob:') ? src : null
  wallpaper.hidden = $('#motion').hidden = image
  still.hidden = !image
  wallStatus.textContent = '主页预览 · ' + name
  if (image) {
    still.src = src
    return
  }
  wallpaper.src = src
  if (!reduced.matches && !navigator.connection?.saveData) playWallpaper()
}
library.querySelectorAll('button').forEach((button, i) => {
  button.onclick = () => {
    choose(library, i)
    wallpaper.poster = './assets/live/' + button.dataset.video + '.jpg'
    useWall(button.textContent, wallVideoURL(button.dataset.video))
  }
})
wallStatus.textContent = '主页预览 · ' + library.querySelector('button').textContent
$('#pick-wall').onclick = () => localFile.click()
localFile.onchange = () => {
  const file = localFile.files[0]
  if (!file) return
  const url = URL.createObjectURL(file)
  choose(library, -1)
  wallpaper.removeAttribute('poster')
  useWall(file.name, url, file.type.startsWith('image/'))
  localFile.value = ''
}
wallpaper.onerror = still.onerror = event => {
  if (!event.target.hidden) wallStatus.textContent = '无法预览，请换一张图片或一段视频'
}


// 联机演示只用本页生成的邀请，不读取系统剪贴板或启动器账号。
const roomName = $('#room-name')
const capacity = $('#room-limit')
const createRoom = $('#create-room')
const joinRoom = $('#join-room')
const invitation = $('#room-code')
const pasted = $('#join-code')
const roomNote = $('.room-note')
const roomStepsBar = $('#room-example .room-steps')
const stages = [createRoom, $('#send-invite'), joinRoom, $('#room-roster')]
const hosts = [{ name: '小舟', skin: 6 }, { name: '星野', skin: 1 }]
const guests = [
  { name: '阿橙', skin: 8, link: '直连', ping: 32 },
  { name: '竹子', skin: 2, link: '中继', ping: 68 },
  { name: '小麦', skin: 10, link: '直连', ping: 24 }
]
let host = hosts[0]
let joined = 0

function playerFace(person) {
  return 'url(./assets/skins/' + outfits[person.skin][0] + '.png)'
}

function refreshRoomTitle() {
  for (const line of document.querySelectorAll('.room-landscape,.roster-title')) {
    line.querySelector('strong').textContent = roomName.value.trim() || '未命名房间'
    line.querySelector('span').textContent = (joined + 1) + ' / ' + (capacity.value || '—') + ' 人'
  }
}

function roomCast(people) {
  const party = $('.party')
  party.replaceChildren()
  for (const person of people) {
    const figure = neighbors[0].querySelector('.avatar').cloneNode(true)
    dress(figure, person.skin)
    const slot = document.createElement('span')
    slot.append(figure)
    party.append(slot)
  }
}

function renderMembers() {
  const body = $('#room-roster tbody')
  body.replaceChildren()
  for (const [i, person] of [host, ...guests.slice(0, joined)].entries()) {
    const row = body.insertRow()
    const name = row.insertCell()
    name.innerHTML = '<div class="room-person"><i aria-hidden="true"></i><div><b></b><small></small></div></div>'
    name.querySelector('i').style.setProperty('--skin', playerFace(person))
    name.querySelector('b').textContent = person.name
    name.querySelector('small').textContent = i ? '成员' : '房主'
    row.insertCell().textContent = '10.42.0.' + (i + 1)
    row.insertCell().textContent = i ? person.link : '本机'
    row.insertCell().textContent = i ? person.ping + ' ms' : '—'
  }
}

function roomPage(index) {
  if (index && !createRoom.checkValidity()) {
    roomPage(0)
    createRoom.reportValidity()
    return
  }
  if (index === 0) {
    joined = 0
    invitation.value = ''
  } else if (index === 3 && !joined) {
    // 从步骤栏直接预览成员页时，同时展示直连和中继两种示例。
    joined = Math.min(2, capacity.valueAsNumber - 1)
  }
  const full = joined + 1 >= capacity.valueAsNumber
  const finished = index === 3 && (full || joined === guests.length)
  $('#invite-more').hidden = finished
  roomStepsBar.querySelectorAll('button').forEach((button, i) => {
    button.disabled = finished && (i === 1 || i === 2)
  })
  if (index === 1 || index === 2) {
    if (!invitation.value) invitation.value = 'FML-DEMO-' + Math.random().toString(36).slice(2, 9).toUpperCase()
    $('#send-demo').textContent = '模拟分享给' + guests[joined].name
    pasted.value = ''
    pasted.setCustomValidity('')
  }
  choose(roomStepsBar, index)
  stages.forEach((panel, i) => { panel.hidden = i !== index })
  $('.room-flow').hidden = index === 3
  refreshRoomTitle()
  if (index === 3) {
    renderMembers()
    roomNote.textContent = (full ? '房间已满。' : finished ? '三位示例好友均已加入。' : '') + '成员、虚拟 IP 和延迟均为示例数据。'
    return
  }
  const friend = guests[joined]
  const actor = index === 0 ? host : friend
  const profile = stages[index].querySelector('.room-person')
  profile.querySelector('i').style.setProperty('--skin', playerFace(actor))
  profile.querySelector('b').textContent = actor.name
  roomCast([host, ...guests.slice(0, joined)])
  roomNote.textContent = ['网页模拟联机，不会实际建房或发送消息。', '仅限本页演示，请勿在真实启动器中使用此邀请。', friend.name + ' 已收到 ' + host.name + ' 的模拟邀请。'][index]
}

roomStepsBar.querySelectorAll('button').forEach((button, i) => {
  button.onclick = () => roomPage(i)
})
roomName.oninput = capacity.oninput = refreshRoomTitle
$('.room-limit button:first-child').onclick = () => { capacity.stepDown(); refreshRoomTitle() }
$('.room-limit button:last-of-type').onclick = () => { capacity.stepUp(); refreshRoomTitle() }
$('#change-host').onclick = () => {
  host = host === hosts[0] ? hosts[1] : hosts[0]
  roomPage(0)
}
createRoom.onsubmit = event => {
  event.preventDefault()
  roomPage(1)
}
$('#copy-invite').onclick = async () => {
  try {
    await navigator.clipboard.writeText(invitation.value)
    roomNote.textContent = '示例邀请已复制。点击「模拟分享」查看好友收到邀请后的操作。'
  } catch {
    invitation.select()
    roomNote.textContent = '已选中示例邀请，请手动复制。也可以直接模拟分享。'
  }
}
$('#send-demo').onclick = () => roomPage(2)
pasted.oninput = () => pasted.setCustomValidity('')
$('#paste-code').onclick = () => {
  pasted.value = invitation.value
  pasted.setCustomValidity('')
  pasted.focus()
}
joinRoom.onsubmit = event => {
  event.preventDefault()
  if (pasted.value.trim() !== invitation.value) {
    pasted.setCustomValidity('邀请信息不匹配，请粘贴本次演示的邀请。')
    pasted.reportValidity()
    return
  }
  joined++
  roomPage(3)
}
$('#invite-more').onclick = () => roomPage(1)
$('#reset-room').onclick = () => {
  createRoom.reset()
  host = hosts[0]
  roomPage(0)
}
roomPage(0)
