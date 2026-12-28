// Прогон настоящего page/index.js на заглушках API часов: главный экран (🧬 💀 🩸 / 🏠 🤖 📖, зашитая очередь одного размера в два ряда; у очереди только нажатия:
// обычное нажатие в любом месте — автостарт; долгое слева — как часто отдыхать, по центру — настройка длительности, справа — удалить очередь чередования), розовый экран занятия, пауза 🩸, зелёная пятиминутная пауза.
// Вводить, сохранять и удалять очереди нельзя: четыре зашитые очереди по кругу (core.QUEUES). Тесты, которым нужна короткая очередь, подставляют её через перезапуск страницы (reboot).
// Запуск: node --import ./tests/register.mjs tests/page.test.mjs   (из папки приложения)
import assert from 'node:assert'

let n = 0
async function t(name, f) { try { await f(); n++; console.log("ok  " + name) } catch (e) { bad++; process.exitCode = 1; console.log("FAIL " + name + " :: " + String(e.message).split("\n")[0].slice(0, 90) + " @" + (String(e.stack).match(/page\.test\.mjs:(\d+)/) || [])[1]) } }
let bad = 0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const alive = () => globalThis.__W.filter((w) => w.alive)
const shown = () => alive().filter((w) => w.visible)
const buttons = () => shown().filter((w) => w.type === 'BUTTON')
const texts = () => shown().filter((w) => w.type === 'TEXT').map((w) => w.props.text)
const imgs = () => shown().filter((w) => w.type === 'IMG').map((w) => w.props.src)
// время страницы можно «перематывать»: Date.now() сдвигается на skew (иначе пять минут не дождаться)
let skew = 0
const realNow = Date.now
Date.now = () => realNow() + skew
// календарный день в тестах закреплён (10 июня 2026): перемотка времени на часы и сутки не должна сама менять ежедневную очередь; тест смены дня снимает закрепление
let dayPin = true
const RealDate = Date
globalThis.Date = class extends RealDate {
  getFullYear() { return dayPin ? 2026 : super.getFullYear() }
  getMonth() { return dayPin ? 5 : super.getMonth() }
  getDate() { return dayPin ? 10 : super.getDate() }
}
const press = (w) => w.props.click_func()
const hold = (w) => w.props.longpress_func()
const byImg = (src) => buttons().find((w) => w.props.normal_src === src)
// полоски над очередью (чёрная кнопка на всю ширину, невысокая) больше нет: проверяем, что такой кнопки на экране не появилось
const topBtn = () => buttons().find((w) => w.props.w === 432 && w.props.h < 200 && w.props.text === '' && w.props.normal_color === 0)
// три зоны очереди (чёрные кнопки без картинки, не 114 и не 432 шириной), слева направо
const zoneBtn = (c) => buttons().filter((w) => w.props.normal_color === 0 && w.props.text === '' && w.props.w < 432 && w.props.w !== 114 && !w.props.normal_src).sort((a, b) => a.props.x - b.props.x)[c]
// значки очереди на экране: номера эмодзи в порядке чтения (сверху вниз, слева направо); 6 — значок 🔄
const queueBtns = () => buttons().filter((w) => /^q\d\.png$/.test(String(w.props.normal_src))).sort((a, b) => a.props.y - b.props.y || a.props.x - b.props.x)
const queueNow = () => queueBtns().map((w) => +String(w.props.normal_src)[1])
const menuBtn = (j) => buttons().find((w) => w.props.text === (j === 0 ? 'Длительность' : 'Шкала'))
const openSet = async () => { hold(zoneBtn(0)); await sleep(850); press(menuBtn(0)) }
const PINK = 0xffbfe1
const GREEN = 0x3bf76d
const runBtn = () => buttons().filter((w) => w.props.normal_color === PINK && w.props.w === 396).sort((a, b) => b.props.h - a.props.h)[0]      // розовый экран с цифрами: идёт занятие (на моно-экране 2.23 — кнопка цифр между верхней полоской и задачами)
const pinkTop = () => buttons().find((w) => w.props.normal_color === PINK && w.props.w === 432)    // верхняя часть розового экрана (зелёная пауза)
const greenBtn = () => buttons().find((w) => w.props.normal_color === GREEN && w.props.w === 396)  // зелёный экран с цифрами

const phone = { online: true, got: [], tk: [], tasks: [] }
globalThis.__REQ = (p) => {
  if (p.t === 'qtab' || p.t === 'tdone') phone.tk.push(p)   // 2.23: запросы задач считаются отдельно (задачам посвящены свои проверки ниже)
  else phone.got.push(p)
  if (!phone.online) return Promise.reject(new Error('offline'))
  if (p.t === 'qtab') return Promise.resolve({ ok: true, reply: { t: 'tasks', q: phone.tasks, n: p.n } })
  if (p.t === 'tdone') { phone.tasks = phone.tasks.filter((x) => x.i !== p.tid); return Promise.resolve({ ok: true, reply: { t: 'ack', id: p.id, q: phone.tasks } }) }
  if (p.t === 'sync') return Promise.resolve({ ok: true, reply: { t: 'sync', f: { b: 0, p: {} }, g: { n: 0, h: 0 } } })
  return Promise.resolve({ ok: true, reply: { t: 'ack', id: p.id, f: { b: 0, p: {} }, g: { n: 0, h: 0 } } })
}
globalThis.Page = (o) => { globalThis.__PAGE = o }
const coreMod = await import('../shared/core.js')
await import('../page/index.js')
const page = globalThis.__PAGE
const sent = (type) => phone.got.filter((p) => p.t === type)

await t('запуск: главный экран построен, магазина, баланса 🌸 и серого экрана нет; розового и зелёного экранов на весь экран нет', async () => {
  page.onInit()
  page.build()
  await sleep(20)
  assert.equal(globalThis.__STATUSBAR, false)
  for (let i = 0; i < 6; i++) assert.equal(byImg('i' + i + '.png') !== undefined, true)   // шесть кнопок на месте
  const all = alive().map((w) => String(w.props.normal_src || w.props.src))
  assert.equal(all.some((s) => /^(sh\d|fl|fs|m\d)\.png$/.test(s)), false)                 // картинок магазина, цветочков и маленьких значков очереди нет
  assert.equal(shown().filter((w) => w.type === 'BUTTON' && [PINK, GREEN, 0x8c8c8c].includes(w.props.normal_color)).length, 0)
  assert.equal(shown().filter((w) => w.type === 'TEXT' && w.props.text !== '').length, 0)   // на главном экране нет ни баланса, ни цифр
})

await t('кнопки: 🧬 💀 🩸 / 🏠 🤖 📖 3.8: размер 114, зазор рядов 24', async () => {
  const y0 = byImg('i0.png').props.y
  assert.equal(byImg('i3.png').props.y - y0, 138)                 // кнопка 114 + зазор 24
  assert.equal(byImg('i1.png').props.y, y0)
  assert.equal(byImg('i2.png').props.y, y0)
  assert.equal(byImg('i4.png').props.y, byImg('i3.png').props.y)
  assert.equal(byImg('i5.png').props.y, byImg('i3.png').props.y)
  assert.equal(byImg('i3.png').props.x, 17)                       // 🏠 — слева во втором ряду
  assert.equal(byImg('i4.png').props.x, 141)                      // 🤖 — по центру
  assert.equal(byImg('i5.png').props.x, 265)                      // 📖 — справа
  assert.equal(byImg('i0.png').props.w, 114)
  assert.equal(byImg('i6.png'), undefined)                        // 🧭 и прочих лишних кнопок нет
  assert.equal(topBtn(), undefined)                               // полоски над очередью («автостарт» коротким нажатием) больше нет
  const z = zoneBtn(1)
  assert.equal(z.props.y + z.props.h <= y0, true)                 // зоны очереди целиком над кнопками занятий
  assert.equal(z.props.y <= -31, true)                            // и начинаются от самого верха экрана (место бывшей полоски стало частью очереди)
})

const areaBg = () => buttons().filter((w) => w.props.normal_color === 0x050505 && w.props.text === '' && w.props.w > 300 && w.props.h > 150 && !w.props.normal_src).pop()   // область занятий (фон)
const cellsShown = () => byImg('i0.png') !== undefined
const EM = ['🧬', '💀', '🩸', '🏠', '🤖', '📖']
const DAILY_N = [5, 3, 0, 1, 2]                                                 // ежедневная очередь 📖🏠🧬💀🩸 в номерах кнопок
const DQ = (p) => DAILY_N.slice(p)                                              // её остаток, если выполнено p занятий
const DS = (p) => DQ(p).slice(0, 5)                                             // то, что видно на экране: до пяти ближайших
const D = (p) => ({ queue: DQ(p).map((k) => EM[k]), sv: null })                // состояние «ежедневная очередь, выполнено p занятий» для reboot
const F = (arr) => ({ queue: arr, sv: null })                                   // своя короткая очередь, чтобы не ждать
// перезапуск страницы с подставленным состоянием (например, короткой очередью): настройки и всё остальное сохраняется как было
const reboot = async (patch) => {
  page.onDestroy()
  globalThis.__W.forEach((w) => { w.alive = false })
  const st = JSON.parse(globalThis.__LS.st)
  Object.assign(st, patch)
  globalThis.__LS.st = JSON.stringify(st)
  page.onInit()
  page.build()
  await sleep(60)
  await sleep(2100)   // отпускание пальца после предыдущего долгого нажатия не считается нажатием
}

await t('бесконечная очередь: на экране сразу ближайшие шесть — 🧬🩸 🧬🩸 🧬🩸 одним рядом; списка сохранённых очередей нет; обычное нажатие на занятие запускает моно-секундомер: 00:00 вперёд без предела, телефону по ходу ничего не уходит', async () => {
  assert.deepEqual(queueNow(), DS(0))                            // очередь не вводилась: шесть значков, 🧬🩸 ×3
  const ys = queueBtns().map((w) => w.props.y)
  assert.equal(new Set(ys).size, 1)                              // один ряд
  assert.equal(ys.length, 5)                                     // на экране четыре значка
  await sleep(2100)
  const before = phone.got.length
  press(byImg('i0.png'))                                          // обычное нажатие — запуск моно
  await sleep(40)
  const r = runBtn()
  assert.equal(r !== undefined, true)
  assert.equal(/^00:0\d$/.test(r.props.text), true)              // секундомер с 00:00, а не обратный отсчёт 30:00
  assert.equal(imgs().includes('o0.png'), false)                 // 2.23: на моно-экране эмодзи под цифрами нет (внизу задачи)
  skew += 90 * 1000
  await sleep(1300)
  assert.equal(/^01:[3-4]\d$/.test(runBtn().props.text), true)   // вперёд: 01:30 и дальше
  skew += 60 * 60 * 1000
  await sleep(1300)
  const longText = runBtn().props.text
  assert.equal(/^1:0[12]:\d\d$/.test(longText), true)            // с часа — ч:мм:сс, без предела
  assert.equal(runBtn().props.text_size, 76)                      // и шрифт меньше, чтобы поместилось
  assert.equal(phone.got.length, before)                         // пока идёт — телефону ничего
  await sleep(900)
  hold(runBtn())                                                 // остановка: всё время уходит телефону
  await sleep(1500)
  assert.equal(runBtn(), undefined)
  assert.equal(phone.got.length > before, true)
  assert.deepEqual(queueNow(), DS(0))                            // моно-секундомер очередь не трогает
  await sleep(2100)
})

await t('автостарт (2.23): короткое нажатие по центру очереди запускает занятие; экран тот же, что у моно: цифры 30:00 на розовом сверху, задачи снизу, значков очереди и эмодзи нет; короткие нажатия ничего не делают, долгое — стоп', async () => {
  await sleep(2100)
  assert.deepEqual(queueNow(), DS(0))                            // бесконечная очередь
  press(zoneBtn(1))
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)                     // занятие из начала очереди пошло
  assert.equal(runBtn().props.text, '30:00')                     // полчаса, цифры мм:сс
  assert.deepEqual(queueNow(), [])                               // значков очереди над цифрами нет
  assert.equal(imgs().some((x) => /^o\d\.png$/.test(x)), false)  // и эмодзи под цифрами нет
  assert.equal(buttons().filter((w) => /^tz\d\d\.png$/.test(String(w.props.normal_src))).length, 3)   // три строки задач
  await sleep(900)
  for (const b of buttons().filter((w) => w.props.normal_color === PINK)) press(b)
  await sleep(30)
  assert.equal(runBtn().props.text.length, 5)
  assert.equal(buttons().some((w) => w.props.normal_color === GREEN), false)   // зелёной паузы нет
  hold(runBtn())                                                 // стоп занятия — долгое нажатие
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('очередь (2.15): обычное нажатие в любом месте очереди (слева, по центру, справа, на значке) — старт; долгое справа удаляет ежедневную очередь (3.1), а повторное создаёт её заново; остановка оставляет остаток, следующий запуск продолжает с него', async () => {
  await sleep(2100)
  const q0 = queueNow()
  assert.deepEqual(q0, DS(0))
  hold(zoneBtn(2))                                               // 3.1: долгое справа — ежедневная очередь удаляется
  await sleep(10)
  assert.deepEqual(queueNow(), [])
  await sleep(2100)
  hold(zoneBtn(2))                                               // 3.1: долгое справа, когда очереди нет — ежедневная создаётся заново
  await sleep(10)
  assert.deepEqual(queueNow(), q0)
  await sleep(2100)
  for (const c of [0, 2]) {                                      // слева и справа — тоже старт
    await sleep(2100)
    press(zoneBtn(c))
    await sleep(30)
    assert.equal(runBtn() !== undefined, true)
    assert.equal(greenBtn(), undefined)                          // справа больше не длинный отдых
    hold(runBtn())
    await sleep(30)
    assert.equal(runBtn(), undefined)
  }
  await sleep(2100)
  press(queueBtns()[3])                                          // значок с правого края очереди — тоже старт
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())
  await sleep(30)
  await sleep(2100)
  press(zoneBtn(1))
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  assert.deepEqual(queueNow(), [])                               // 2.23: на экране занятия значков очереди нет
  hold(runBtn())                                                 // остановка совсем
  await sleep(30)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), q0)                               // очередь осталась
  await sleep(2100)
  hold(zoneBtn(2))                                               // 3.1: удалить можно
  await sleep(10)
  assert.deepEqual(queueNow(), [])
  await sleep(2100)
  hold(zoneBtn(2))                                               // и создать заново
  await sleep(10)
  assert.deepEqual(queueNow(), q0)
})

await t('моно-занятие (секундомер): цифры мм:сс идут вперёд от 00:00; настройки и тестового режима нет', async () => {
  await sleep(900)
  press(byImg('i2.png'))
  await sleep(30)
  const r = runBtn()
  assert.equal(r !== undefined && /^00:0\d$/.test(r.props.text), true)
  hold(r)
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('идёт 🩸 (обычный запуск, моно, 2.23): экран моно — розовые цифры сверху, значков очереди и эмодзи под цифрами нет; короткое нажатие по цифрам и по верхней полоске ничего не делает; долгое по цифрам — стоп', async () => {
  await sleep(900)
  press(byImg('i2.png'))                                         // занятие 🩸 идёт
  await sleep(900)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(zoneBtn(0), undefined)                            // главный экран закрыт розовым
  assert.deepEqual(queueNow(), [])                               // 🔄🩸 над цифрами больше нет
  assert.equal(imgs().includes('o2.png'), false)                 // и 🩸 под цифрами тоже
  assert.equal(runBtn().props.color, 0xffffff)                   // цифры белые
  assert.equal(runBtn().props.w, 396)
  assert.equal(runBtn().props.y + runBtn().props.h <= 209 - 31, true)   // розовая часть кончается над задачами (линия на y = 209 экрана)
  for (const b of buttons().filter((w) => w.props.normal_color === PINK)) press(b)   // короткое нажатие везде по розовому — ничего
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(buttons().some((w) => w.props.normal_color === GREEN), false)   // зелёной паузы нет
  assert.equal(imgs().includes('o2.png'), false)                 // пауза 🩸 тоже не включилась
  hold(runBtn())
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('🏠 — моно-занятие: экран с задачами; нажатия на цифры ничего не делают, стоп долгим', async () => {
  await sleep(900)
  press(byImg('i3.png'))
  await sleep(900)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(buttons().some((w) => w.props.normal_color === 0x8c8c8c), false)
  press(runBtn())
  await sleep(30)
  assert.deepEqual(queueNow(), [])
  assert.equal(imgs().includes('o2.png'), false)
  hold(runBtn())
  await sleep(30)
  assert.equal(runBtn(), undefined)
})

await t('очередь (2.20): пять значков одним рядом одного размера 71, заметно выше кнопок; при меньшем числе размер и высота не меняются', async () => {
  await sleep(2100)
  const six = queueBtns()
  assert.equal(six.length, 5)                                                    // шесть в очереди, на экране четыре ближайших
  assert.equal(six.every((w) => w.props.w === 71 && w.props.h === 71 && w.props.y === six[0].props.y), true)
  assert.equal(six[0].props.y + 71 + 40, byImg('i0.png').props.y)               // очередь выше кнопок на 40 px (3.8, посередине — линия)
  await reboot(F(['🧬', '🩸', '💀']))
  const one = queueBtns()
  assert.equal(one.length, 3)                                                    // остаток из трёх: тот же ряд, тот же размер
  assert.equal(one.every((w) => w.props.w === 71 && w.props.h === 71 && w.props.y === six[0].props.y), true)
  await reboot(D(0))                                                             // обратно бесконечная очередь
  assert.equal(queueBtns().length, 5)
})

const restRowsAll = () => buttons().filter((w) => w.props.w === 300 && w.props.h === 58).sort((a, b) => a.props.y - b.props.y)
const restOpts = () => restRowsAll().slice(0, 3)             // три строки Выкл. / 1 > / 2 >
const tzBtns = () => buttons().filter((w) => w.props.h === 58 && w.props.w === 96 && w.props.radius === 16).sort((a, b) => a.props.x - b.props.x)   // четвёртая строка: Выкл. / 🌴 > 🪦 / 🪦 > 🌴
const restStart = () => { const r = restRowsAll(); return r.length > 3 ? r[3] : undefined }   // кнопка «Начало с» — четвёртая из широких (под строками)
const restTog = (name) => buttons().find((w) => w.props.h === 58 && w.props.text === name)
const restSel = () => restOpts().map((w) => w.props.normal_color === GREEN)   // какая из трёх строк выбрана
const togOn = (name) => restTog(name).props.normal_color === GREEN




const SB = 80                                                      // сторона кнопки выбора длительности на полной высоте страницы

await t('настройка длительности (4.0): только 🌴 и 🩸, кнопки 3 5 7 10 / 15 20 25 30 / 40 50 60 90; выбор сразу работает; долгое закрывает', async () => {
  await sleep(2100)
  await openSet()
  await sleep(900)
  assert.equal(zoneBtn(0), undefined)
  const nums = () => buttons().filter((w) => w.props.h === SB && w.props.text !== '').sort((a, b) => a.props.y - b.props.y || a.props.x - b.props.x)
  assert.deepEqual(nums().map((w) => w.props.text), ['3', '5', '7', '10', '15', '20', '25', '30', '40', '50', '60', '90'])
  const vals = () => buttons().filter((w) => w.props.h === 50).sort((a, b) => a.props.x - b.props.x).map((w) => w.props.text)
  assert.deepEqual(vals(), ['5', '30'])
  assert.equal(byImg('o7.png').props.x < byImg('o2.png').props.x, true)
  assert.equal(byImg('o8.png'), undefined)
  assert.equal(byImg('o10.png'), undefined)
  press(nums().find((w) => w.props.text === '90'))
  await sleep(20)
  assert.deepEqual(vals(), ['5', '90'])
  press(byImg('o7.png'))
  await sleep(20)
  press(nums().find((w) => w.props.text === '15'))
  await sleep(20)
  assert.deepEqual(vals(), ['15', '90'])
  press(nums().find((w) => w.props.text === '5'))
  await sleep(20)
  press(byImg('o2.png'))
  await sleep(20)
  press(nums().find((w) => w.props.text === '30'))
  await sleep(20)
  assert.deepEqual(vals(), ['5', '30'])
  hold(nums()[0])
  await sleep(30)
  assert.equal(zoneBtn(0) !== undefined, true)
  await sleep(1100)
})


const gRegions = () => buttons().filter((w) => w.props.normal_color === GREEN && w.props.text === '' && w.props.w === 432).sort((a, b) => a.props.y - b.props.y)   // верх и низ зелёного экрана отдыха (на всю ширину)




await t('полоска часов (3.8): 15 серых контуров над очередью, линия 1 px между очередью и кнопками; за каждый час работы за день — квадрат своего цвета (по тройкам) подряд слева; без точек и скруглений', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0, wd: 0, wm: 0 })
  const outl = () => shown().filter((w) => w.type === 'STROKE_RECT')
  const SQC = [0xff3b30, 0xff8c00, 0xffd60a, 0xa6e22e, 0x34c759]
  const fills = () => shown().filter((w) => w.type === 'FILL_RECT' && SQC.includes(w.props.color) && w.props.w === 21 && w.props.h === 21)
  assert.equal(outl().length, 15)
  assert.equal(fills().length, 0)
  assert.equal(outl().every((w) => w.props.w === 21 && w.props.h === 21 && w.props.line_width === 2 && !w.props.radius), true)
  const xs = outl().map((w) => w.props.x).sort((a, b) => a - b)
  assert.equal(xs[1] - xs[0], 25)
  const ln = shown().filter((w) => w.type === 'FILL_RECT' && w.props.h === 1 && w.props.w === 371)
  assert.equal(ln.length, 1)
  const q0 = queueBtns()[0].props
  assert.equal(outl()[0].props.y + 21 + 32, q0.y)                       // 32 px от полоски до очереди
  assert.equal(ln[0].props.y, byImg('i0.png').props.y - 20)              // линия посередине зазора 40 (между очередью и кнопками)
  const d = new Date(Date.now())   // время страницы сдвинуто (skew)
  const dk = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  await reboot({ ...D(0), rf: 0, rz: 0, wd: dk, wm: 3.5 * 3600000 })
  assert.equal(fills().length, 3)
  assert.equal(fills().map((w) => w.props.x).sort((a, b) => a - b)[2] - fills().map((w) => w.props.x).sort((a, b) => a - b)[0], 50)   // подряд слева
  await reboot({ ...D(0), rf: 0, rz: 0, wd: dk, wm: 15 * 3600000 })  // все 15: по три каждого цвета
  assert.deepEqual(fills().sort((a, b) => a.props.x - b.props.x).map((w) => w.props.color), SQC.flatMap((c) => [c, c, c]))
  await reboot({ ...D(0), rf: 0, rz: 0, wd: dk - 1, wm: 9 * 3600000 })  // вчерашний счёт — с нуля
  assert.equal(fills().length, 0)
})

await t('шкала (3.10): третья кнопка в настройках; нажатие на число ставит столько квадратиков, телефону ничего не уходит; долгое — выход без изменений', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0, wd: 0, wm: 0 })
  const fills = () => shown().filter((w) => w.type === 'FILL_RECT' && w.props.w === 21 && w.props.h === 21)
  const num = (n) => buttons().find((w) => w.props.text === '' + n && w.props.w === 110)
  const openScale = async () => { await sleep(2100); hold(zoneBtn(0)); await sleep(850); press(buttons().find((w) => w.props.text === 'Шкала')); await sleep(900) }
  const saved = () => JSON.parse(globalThis.__LS.st)
  await openScale()
  for (let n = 1; n <= 15; n++) assert.equal(num(n) !== undefined, true)
  const out = JSON.stringify(saved().out)
  press(num(7))
  await sleep(40)
  assert.equal(fills().length, 7)
  assert.equal(saved().wm, 7 * 3600000)
  assert.equal(JSON.stringify(saved().out), out)
  await openScale()
  hold(num(2))
  await sleep(40)
  assert.equal(fills().length, 7)
  await openScale()
  press(num(7))                                                  // 3.11: то же число ещё раз — ноль
  await sleep(40)
  assert.equal(fills().length, 0)
  assert.equal(saved().wm, 0)
})

await t('4.1: долгое по очереди слева / по центру добавляет 🌴 и заканчивает ввод (🏠🌴); без занятия не заканчивает; 🌴🏠 тоже можно', async () => {
  for (const c of [0, 1]) {
    await reboot({ ...D(0) })
    hold(byImg('i3.png'))
    await sleep(40)
    hold(zoneBtn(c))
    await sleep(40)
    assert.deepEqual(queueNow(), [3, 7, 3, 7, 3])
    press(zoneBtn(c))                                            // отпускание пальца очередь не запускает
    await sleep(40)
    assert.equal(runBtn(), undefined)
    assert.equal(menuBtn(0), undefined)
    await sleep(2100)
    hold(zoneBtn(2))
    await sleep(40)
    assert.deepEqual(queueNow(), DS(0))
  }
  await reboot({ ...D(0) })
  hold(byImg('i3.png'))
  await sleep(40)
  hold(zoneBtn(2))                                               // стёрли
  await sleep(40)
  hold(zoneBtn(1))                                               // занятий нет — ничего
  await sleep(40)
  assert.deepEqual(queueNow(), [])
  await sleep(2100)
  press(zoneBtn(1))
  await sleep(40)
  assert.deepEqual(queueNow(), [7])
  hold(byImg('i3.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [7, 3, 7, 3, 7])
  await sleep(2100)
  hold(zoneBtn(2))
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))
})

await t('режим ввода очереди (3.5): долгое по занятию входит в режим и вводит его, короткие добавляют, долгое добавляет и выходит; очередь от 2 до 5 занятий бесконечно повторяется', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0 })
  assert.deepEqual(queueNow(), DS(0))
  hold(byImg('i3.png'))                                         // долгое по 🏠: вход в режим, строка очереди показывает только введённое
  await sleep(40)
  assert.deepEqual(queueNow(), [3])
  press(byImg('i5.png'))                                        // коротко 📖
  await sleep(40)
  assert.deepEqual(queueNow(), [3, 5])
  hold(byImg('i1.png'))                                         // долгое по 💀: добавлено и выход — 🏠📖💀🏠📖💀…
  await sleep(40)
  assert.deepEqual(queueNow(), [3, 5, 1, 3, 5])
  assert.equal(runBtn(), undefined)
  await sleep(2100)
  hold(zoneBtn(2))                                               // удалить очередь
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))
})

await t('режим ввода очереди (3.5): долгое справа стирает введённое, режим продолжается; пять — предел; пустой ввод — долгое вводит заново', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0 })
  hold(byImg('i5.png'))                                         // вход: 📖
  await sleep(40)
  press(byImg('i2.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [5, 2])
  hold(zoneBtn(2))                                               // стереть введённое (зона справа), из режима не выходим
  await sleep(40)
  assert.deepEqual(queueNow(), [])
  press(byImg('i0.png'))                                        // продолжаем ввод другой очереди
  press(byImg('i1.png'))
  press(byImg('i1.png'))
  press(byImg('i2.png'))
  press(byImg('i2.png'))                                        // шестое не добавляется
  press(byImg('i5.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [0, 1, 1, 2, 2])
  hold(byImg('i3.png'))                                         // уже пять: выход без добавления
  await sleep(40)
  assert.deepEqual(queueNow(), [0, 1, 1, 2, 2])
  await sleep(2100)
  hold(zoneBtn(2))
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))
  await sleep(2100)
  hold(byImg('i5.png'))                                         // вход, потом стёрли, потом долгое по 💀: вводится первым, режим идёт
  await sleep(40)
  hold(zoneBtn(2))
  await sleep(40)
  hold(byImg('i1.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [1])
  hold(byImg('i1.png'))                                         // второе долгое — выход: 💀💀💀…
  await sleep(40)
  assert.deepEqual(queueNow(), [1, 1, 1, 1, 1])
})

await t('очередь чередования (2.19): ДОЛГОЕ нажатие на занятие только ставит бесконечное чередование его и 🩸 (нажатое первым; для 🩸 — 🩸🩸🩸), не запускает; запуск — нажатием на очередь; долгое справа удаляет её, под ней обычная; сама не кончается', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0 })
  assert.deepEqual(queueNow(), DS(0))
  hold(byImg('i2.png'))                                         // 🩸: вход в режим ввода, в строке только введённое
  await sleep(40)
  assert.deepEqual(queueNow(), [2])
  hold(byImg('i2.png'))                                         // 🩸 второй раз подряд: моно-очередь
  await sleep(40)
  assert.equal(runBtn(), undefined)                              // ничего не запустилось
  assert.deepEqual(queueNow(), [2, 2, 2, 2, 2])               // очередь 🩸🩸🩸🩸🩸🩸 стоит на экране
  await sleep(1200)
  assert.equal(runBtn(), undefined)
  press(zoneBtn(2))                                              // запуск — обычным нажатием на очередь (здесь справа)
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o2.png'), false)
  hold(runBtn())                                                 // остановили
  await sleep(40)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [2, 2, 2, 2, 2])               // очередь стоит на экране целиком
  await sleep(2100)
  hold(zoneBtn(2))                                               // удалить очередь
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))                            // вместо неё обычная
  await sleep(2100)
  hold(byImg('i5.png'))                                         // 📖: вход в режим ввода
  await sleep(40)
  assert.deepEqual(queueNow(), [5])
  hold(byImg('i2.png'))                                         // 🩸: чередование 📖🩸 📖🩸 📖🩸
  await sleep(40)
  assert.equal(runBtn(), undefined)
  assert.deepEqual(queueNow(), [5, 2, 5, 2, 5])
  hold(byImg('i1.png'))                                         // передумали: вход в режим с 💀 (строка очереди — только введённое)
  await sleep(40)
  assert.deepEqual(queueNow(), [1])
  hold(byImg('i0.png'))                                         // 🧬: чередование 💀🧬 заменяет 📖🩸
  await sleep(40)
  assert.deepEqual(queueNow(), [1, 0, 1, 0, 1])
  hold(byImg('i5.png'))
  await sleep(40)
  hold(byImg('i2.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [5, 2, 5, 2, 5])
  press(zoneBtn(0))                                              // запуск слева
  await sleep(40)
  assert.equal(imgs().includes('o5.png'), false)                  // нажатое идёт первым
  skew += 7 * 30 * 60 * 1000 + 3000                              // семь занятий прошли: очередь не кончилась, идёт восьмое (🩸)
  await sleep(1500)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o2.png'), false)
  assert.deepEqual(queueNow(), [])                               // 2.23: на экране занятия значков очереди нет
  hold(runBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
  await sleep(2100)
  hold(zoneBtn(2))                                               // удалить
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))                            // вернулась обычная очередь с того же места
  await sleep(1500)
  assert.equal(runBtn(), undefined)                              // сама не запускается
})

await t('ежедневная очередь (2.18): автостарт идёт 📖🏠🧬💀🩸, на экране видны ближайшие, закрытое исчезает; после последнего занятия очередь исчезает совсем; остановка и перезапуск помнят остаток', async () => {
  await reboot({ ...D(0), rf: 0, rz: 0 })
  assert.deepEqual(queueNow(), DS(0))                            // 📖🏠🧬💀 — четыре из пяти
  press(zoneBtn(1))                                              // автостарт
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o5.png'), false)                  // первой пошла 📖
  skew += 3 * 30 * 60 * 1000 + 5 * 60 * 1000                     // три занятия прошли, идёт четвёртое
  await sleep(1500)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(imgs().includes('o1.png'), false)                  // четвёртым идёт 💀
  assert.deepEqual(queueNow(), [])                               // 2.23: на экране занятия значков очереди нет
  hold(runBtn())                                                 // остановили
  await sleep(40)
  assert.equal(runBtn(), undefined)
  const stopped = queueNow()
  assert.deepEqual(stopped, [1, 2])
  await reboot({})                                               // закрыли и открыли приложение
  assert.deepEqual(queueNow(), stopped)
  press(zoneBtn(1))                                              // запуск продолжает с того же места
  await sleep(40)
  assert.equal(imgs().includes('o1.png'), false)
  skew += 2 * 30 * 60 * 1000 + 3000                              // 💀 и 🩸 прошли
  await sleep(2500)
  assert.equal(runBtn(), undefined)                              // очередь кончилась
  assert.equal(queueBtns().length, 0)                            // очередь исчезла; 🏕️ нет (за 10 часов занятий копится одна) — строка пуста, 🖤 больше нет
  assert.deepEqual(queueNow(), [])
  await reboot({ cs: 3, pm: 1, ph: 150 })                                        // накоплено три 🏕️ — они на месте очереди (q8.png), по центру строки
  assert.deepEqual(queueNow(), [8, 8, 8])
  const hb = queueBtns()
  assert.equal(hb[0].props.w, 71)
  assert.equal(Math.abs((hb[0].props.x + hb[2].props.x + hb[2].props.w) / 2 - 198) <= 1, true)
  assert.equal(hb[0].props.y, hb[2].props.y)
  await reboot({ cs: 9, pm: 1, ph: 150 })
  assert.deepEqual(queueNow(), [8, 8, 8, 8, 8])                  // больше пяти не видно (и не бывает)
  await reboot({ cs: 0 })
  assert.deepEqual(queueNow(), [])
  const campTxt = () => shown().filter((w) => w.type === 'BUTTON' && w.props.color === 0x8c8c8c && /^(\d+ ч|…)$/.test(w.props.text)).map((w) => w.props.text)
  await reboot({ cs: 0, pm: 0, ph: 63 })                   // набрано 3:20 из 10:00 — до первой 🏕️ ещё 6:40, серые цифры
  assert.deepEqual(campTxt(), ['37 ч'])
  await reboot({ cs: 1, pm: 0, ph: 63 })                   // хотя бы одна 🏕️ есть — время не показывается
  assert.deepEqual(campTxt(), [])
  await reboot({ cs: 0 })
})

await t('смена дня на экране (2.18): выполненная очередь в новый день появляется заново целиком, без перезапуска приложения; в тот же день — не появляется', async () => {
  assert.deepEqual(queueNow(), [])
  await sleep(1500)
  assert.deepEqual(queueNow(), [])                               // день тот же (10 июня) — очередь заново не появляется
  dayPin = false                                                 // календарь пошёл по-настоящему: наступил другой день
  await sleep(1500)
  assert.deepEqual(queueNow(), DS(0))                            // 📖🏠🧬💀🩸 — очередь на новый день
  assert.equal(queueBtns().length, 5)
  press(zoneBtn(1))                                              // и ей можно пользоваться как обычно
  await sleep(40)
  assert.equal(imgs().includes('o5.png'), false)
  hold(runBtn())
  await sleep(40)
  dayPin = true
})

await t('вкладка для «Задач 2» (2.18): текущее занятие записывается в общее хранилище — нет занятия или 🏠: 0, 🤖: 1, 📖: 2, 🧬: 3, 💀: 4, 🩸: 5; остановка — снова 0; без общего хранилища всё работает', async () => {
  const typed = () => globalThis.__SHARE.typed.u613tab
  const file = () => globalThis.__SHARE.file['u613tab.json']
  await reboot({})
  assert.equal(typed().tab, 0)                                   // ничего не идёт — первая вкладка
  assert.equal(file().tab, 0)                                    // и во втором хранилище то же самое
  assert.ok(typed().at > 0 && file().at === typed().at)
  const want = [['i3.png', 0], ['i4.png', 1], ['i5.png', 2], ['i0.png', 3], ['i1.png', 4], ['i2.png', 5]]   // 🏠 🤖 📖 🧬 💀 🩸
  for (const [img, tab] of want) {
    press(byImg(img))                                            // запуск занятия
    await sleep(40)
    assert.equal(runBtn() !== undefined, true)
    assert.equal(typed().tab, tab, img)
    assert.equal(file().tab, tab, img)
    hold(runBtn())                                               // остановка
    await sleep(40)
    assert.equal(typed().tab, 0, 'после остановки ' + img)
    await sleep(850)                                             // отпускание пальца после долгого нажатия не считается нажатием
  }
  globalThis.__SHARE.mode = 'throw'                              // общее хранилище недоступно: запись молча не удаётся, приложение работает
  press(byImg('i4.png'))
  await sleep(40)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())
  await sleep(40)
  assert.equal(runBtn(), undefined)
  globalThis.__SHARE.mode = ''
})

await t('🏕️ (3.13): ответ телефона с суммой на сотне — на месте счётчика появляется 🏕️', async () => {
  const old = globalThis.__REQ
  globalThis.__REQ = () => Promise.resolve({ ok: true, reply: { t: 'sync', h: 100 } })
  await reboot({ queue: [], sv: null, mp: null, dk: 20260610, auto: false, cs: 0, pm: 0, ph: 99 })
  await sleep(60)
  assert.deepEqual(queueNow(), [8])
  globalThis.__REQ = old
})

await t('🏕️: вместо выполненной очереди — до пяти 🏕️, ежедневная очередь поверх; обычное нажатие по очереди (когда её нет) — зелёный таймер 60 минут; одна 🏕️ тратится через 10 минут, раньше остановили — нет', async () => {
  const NONE = { queue: [], sv: null, mp: null, mqp: 0, dk: 20260610, auto: false, q: { k: '', s: 0, run: 0 }, hold: null, mono: null, qs: null, ph: 150, pm: 1 }
  await reboot(Object.assign({}, NONE, { cs: 2 }))
  assert.deepEqual(queueNow(), [8, 8])
  press(zoneBtn(1))                                              // обычное нажатие по очереди — таймер 🏕️
  await sleep(40)
  const g = greenBtn()
  assert.equal(g !== undefined, true)
  assert.equal(/^(180:00|179:5\d)$/.test(g.props.text), true)      // 3 часа
  assert.equal(imgs().includes('o9.png'), true)                  // под цифрами 🏕️
  assert.equal(cellsShown(), false)                              // кнопок занятий нет: запустить что-то другое нельзя
  assert.deepEqual(queueNow(), [])
  press(g)                                                       // нажатие на зелёный ничего не делает
  await sleep(30)
  assert.equal(greenBtn() !== undefined, true)
  skew += 9 * 60 * 1000                                          // 9 минут
  await sleep(1300)
  hold(greenBtn())                                               // остановили раньше пяти минут
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  assert.deepEqual(queueNow(), [8, 8])                           // ничего не потрачено
  await sleep(850)
  press(zoneBtn(1))
  await sleep(40)
  skew += 10 * 60 * 1000 + 1500                                   // прошло пять минут
  await sleep(1300)
  assert.equal(greenBtn() !== undefined, true)
  hold(greenBtn())                                               // остановили после пяти минут
  await sleep(40)
  assert.deepEqual(queueNow(), [8])                              // потрачена одна, остановка её не возвращает
  await sleep(850)
  press(zoneBtn(1))
  await sleep(40)
  assert.equal(greenBtn() !== undefined, true)
  skew += 181 * 60 * 1000                                         // таймер дошёл до конца сам
  await sleep(1500)
  assert.equal(greenBtn(), undefined)
  assert.equal(cellsShown(), true)                               // вернулся главный экран
  assert.deepEqual(queueNow(), [])                               // последняя потрачена
  await sleep(850)
  press(zoneBtn(1))                                              // 🏕️ нет — ничего не запускается
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn(), undefined)
  await reboot(Object.assign({}, NONE, { cs: 2, queue: DQ(0).map((k) => EM[k]) }))   // ежедневная очередь на месте: она поверх 🏕️, по нажатию — автостарт, а не таймер 🏕️
  assert.deepEqual(queueNow(), DS(0))
  press(zoneBtn(1))
  await sleep(40)
  assert.equal(greenBtn(), undefined)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())
  await sleep(40)
  await reboot(Object.assign({}, NONE, { cs: 1 }))               // таймер 🏕️ идёт, приложение закрыли и открыли — он продолжается
  press(zoneBtn(1))
  await sleep(40)
  await reboot({})
  assert.equal(greenBtn() !== undefined, true)
  hold(greenBtn())
  await sleep(40)
  assert.equal(greenBtn(), undefined)
})

await t('задачи на моно-экране (2.23): 💀 → вкладка 4 запрошена у телефона; три первые задачи в нижних трёх строках, цифры сверху; короткое нажатие ничего не делает; долгое по строке — задача выполнена и уходит телефону, на её месте следующая; стоп убирает задачи; очередь чередования (автостарт) задач не показывает', async () => {
  const mk = (i, e, x) => ({ i: i, e: e, x: x, c: [0, 0, 0] })
  phone.tasks = [mk('a', '💀', 'первая задача'), mk('b', '💀', 'вторая задача'), mk('c', '🏠', 'третья задача'), mk('d', '📖', 'четвёртая')]
  phone.tk.length = 0
  await sleep(2100)
  press(byImg('i1.png'))                                          // 💀 — обычное нажатие, моно
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 4), true)   // вкладка 💀 — пятая (номер 4)
  assert.equal(runBtn() !== undefined, true)
  const rowBtns = () => buttons().filter((w) => /^tz\d\d\.png$/.test(String(w.props.normal_src))).sort((a, b) => a.props.y - b.props.y)
  assert.equal(rowBtns().length, 3)                               // три строки, а не пять
  assert.equal(rowBtns()[0].props.y, 212 - 31)                    // нижние три строки сетки (первая начинается с y = 212 экрана)
  assert.equal(rowBtns()[0].props.x, 26 - 23)
  assert.deepEqual(texts().filter((x) => /задача|четвёртая/.test(x)), ['первая задача', 'вторая задача', 'третья задача'])
  for (const b of rowBtns()) assert.equal(b.props.click_func, undefined)   // обычного нажатия у строк нет
  press(runBtn())
  await sleep(30)
  assert.equal(runBtn() !== undefined, true)
  hold(rowBtns()[0])                                              // долгое по первой строке: выполнена
  await sleep(150)
  assert.equal(phone.tk.some((p) => p.t === 'tdone' && p.tid === 'a'), true)
  assert.deepEqual(texts().filter((x) => /задача|четвёртая/.test(x)), ['вторая задача', 'третья задача', 'четвёртая'])
  assert.equal(runBtn() !== undefined, true)                      // таймер идёт дальше
  hold(runBtn())                                                  // долгое по розовому — стоп
  await sleep(40)
  assert.equal(runBtn(), undefined)
  assert.equal(rowBtns().length, 0)                               // задач на главном экране нет
  await reboot(D(0))                                              // ежедневная очередь на месте
  phone.tk.length = 0
  press(zoneBtn(1))                                               // автостарт очереди (первой 📖 — вкладка 2): экран тот же, что у моно, задачи на месте
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 2), true)
  assert.equal(rowBtns().length, 3)
  assert.equal(texts().some((x) => /Загрузка/.test(x)), false)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())
  await sleep(40)
  await sleep(2100)
  phone.online = false                                            // телефон недоступен: вкладка 💀 открывается с задачами из памяти, без пустоты и без «Загрузка…»
  press(byImg('i1.png'))
  await sleep(150)
  assert.deepEqual(texts().filter((x) => /задача|четвёртая/.test(x)), ['вторая задача', 'третья задача', 'четвёртая'])
  assert.equal(texts().some((x) => /Загрузка/.test(x)), false)
  hold(runBtn())
  await sleep(40)
  phone.online = true
})

await t('переключение на предыдущее (3.7): обычное нажатие на розовую часть при бесконечной очереди (чередование 📖🩸) переключает занятие назад — вкладка задач меняется 📖 → 🩸 → 📖; у первого занятия ежедневной очереди предыдущего нет — ничего', async () => {
  const clean = { mp: null, mqp: 0, auto: false, qs: null, hold: null, mono: null, rf: 0, rz: 0, tz: 0, q: { k: '', s: 0, run: 0 } }
  await reboot({ ...clean, ...D(0) })
  phone.tk.length = 0
  press(zoneBtn(1))                                               // автостарт ежедневной очереди: идёт 📖 (вкладка 2)
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 2), true)
  phone.tk.length = 0
  press(runBtn())                                                 // ежедневная очередь, первое занятие: предыдущего нет
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab'), false)
  assert.equal(runBtn() !== undefined, true)
  hold(runBtn())
  await sleep(40)
  await reboot({ ...clean, ...D(0) })
  hold(byImg('i5.png'))                                           // чередование 📖🩸 поставлено: два долгих подряд, 📖 и 🩸
  hold(byImg('i2.png'))
  await sleep(40)
  phone.tk.length = 0
  press(zoneBtn(1))                                               // запущено: идёт 📖
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 2), true)
  phone.tk.length = 0
  press(runBtn())                                                 // обычное нажатие на цифры: теперь 🩸 (вкладка 5)
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 5), true)
  assert.equal(runBtn() !== undefined, true)
  assert.equal(/^(30|29):\d\d$/.test(runBtn().props.text), true)  // отсчёт занятия начался заново
  phone.tk.length = 0
  await sleep(850)
  press(runBtn())                                                 // ещё раз: снова 📖
  await sleep(900)
  assert.equal(phone.tk.some((p) => p.t === 'qtab' && p.n === 2), true)
  hold(runBtn())                                                  // долгое — стоп, как раньше
  await sleep(40)
  assert.equal(runBtn(), undefined)
  await reboot({ ...clean, ...D(0) })
})

const YEL = 0xffe680
const yellowBtn = () => buttons().find((w) => w.props.normal_color === YEL && w.props.w === 396)

await t('экран выбора настроек: долгое слева — «Длительность» и «Шкала»; долгое на кнопке — главный экран; долгое по центру очереди ничего не открывает', async () => {
  await sleep(2100)
  hold(zoneBtn(1))
  await sleep(100)
  assert.equal(runBtn(), undefined)
  assert.equal(zoneBtn(0) !== undefined, true)
  await sleep(2100)
  hold(zoneBtn(0))
  await sleep(900)
  assert.equal(menuBtn(0).props.y < menuBtn(1).props.y, true)
  assert.equal(buttons().some((w) => w.props.text === 'Мини-отдых'), false)
  hold(menuBtn(1))
  await sleep(30)
  assert.equal(menuBtn(0), undefined)
  assert.equal(zoneBtn(0) !== undefined, true)
})

await t('4.0: в режиме ввода нажатие по очереди добавляет 🌴; на отдыхе зелёный экран, нажатие на низ — следующее занятие', async () => {
  await reboot({ ...D(0) })
  hold(byImg('i5.png'))
  await sleep(40)
  press(zoneBtn(1))
  await sleep(40)
  press(byImg('i2.png'))
  await sleep(40)
  press(queueBtns()[0])
  await sleep(40)
  assert.deepEqual(queueNow(), [5, 7, 2, 7])
  hold(byImg('i0.png'))
  await sleep(40)
  assert.deepEqual(queueNow(), [5, 7, 2, 7, 0])
  await sleep(2100)
  press(zoneBtn(1))
  await sleep(40)
  skew += 30 * 60 * 1000 + 1000
  await sleep(1400)
  assert.equal(greenBtn() !== undefined, true)
  assert.equal(imgs().includes('o7.png'), true)
  assert.equal(queueNow()[0], 7)
  await sleep(900)
  press(buttons().find((w) => w.props.normal_color === GREEN && w.props.w === 432))
  await sleep(100)
  assert.equal(greenBtn(), undefined)
  hold(runBtn())
  await sleep(40)
  assert.equal(queueNow()[0], 2)
  await sleep(2100)
  hold(zoneBtn(2))
  await sleep(40)
  assert.deepEqual(queueNow(), DS(0))
})



await t('ежедневная очередь (3.3, 3.7): удаляется и невыполненная (3.12); после запуска долгое нажатие её останавливает, как любую; выполнена — исчезает, создаётся заново правым долгим и снова удаляется', async () => {
  {
    await reboot({ mp: null, mqp: 0, dc: 0, dk: 0, auto: false, qs: null, hold: null, mono: null, rf: 0, rz: 0, tz: 0, q: { k: '', s: 0, run: 0 }, run: [0, 0, 0, 0, 0, 0], ...D(0) })
    const q0 = queueNow()
    assert.equal(q0.length > 0, true)
    hold(zoneBtn(2))                                             // 3.12: ещё не выполнена — всё равно удаляется
    await sleep(20)
    assert.equal(queueNow().every((e) => e === 8), true)
    await sleep(2100)
    hold(zoneBtn(2))                                             // создать заново
    await sleep(20)
    assert.deepEqual(queueNow(), q0)
    await sleep(2100)
    press(zoneBtn(1))                                            // запуск вручную
    await sleep(40)
    assert.equal(runBtn() !== undefined, true)
    await sleep(900)
    hold(runBtn())                                               // долгое нажатие останавливает, очередь стоит целиком
    await sleep(40)
    assert.equal(runBtn(), undefined)
    assert.deepEqual(queueNow(), q0)
    await sleep(900)
    press(zoneBtn(1))                                            // запускаем снова
    await sleep(40)
    assert.equal(runBtn() !== undefined, true)
    skew += 5 * 31 * 60 * 1000                                   // все пять занятий прошли
    await sleep(1400)
    assert.equal(runBtn(), undefined)
    assert.equal(queueNow().every((e) => e === 8), true)         // очередь выполнена (остались разве что 🏕️)
    await sleep(2100)
    hold(zoneBtn(2))                                             // создать заново
    await sleep(20)
    assert.deepEqual(queueNow(), q0)
    await sleep(2100)
    hold(zoneBtn(2))                                             // выполнена сегодня — повторно созданную удалить можно
    await sleep(20)
    assert.equal(queueNow().every((e) => e === 8), true)
    await sleep(2100)
    hold(zoneBtn(2))                                             // и снова создать
    await sleep(20)
    assert.deepEqual(queueNow(), q0)
  }
})

page.onDestroy()
console.log('\nВсе проверки страницы пройдены: ' + n)
process.exit(0)
