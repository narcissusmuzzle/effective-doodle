s=open('tests/core.test.mjs',encoding='utf-8').read()
def block(key):
    assert s.count("t('"+key)>=1,key
    i=s.index("t('"+key); return i, s.index('\n})\n',i)+4
def drop(key,new=''):
    global s
    i,j=block(key); s=s[:i]+new+s[j:]
for k in ["отдых по расписанию: 🌴","отдых после каждого занятия (1)","отдых после каждого второго","отдых в очереди: остановка","отдых: во время","«Начало с 🌴»: очередь","«Начало с 🌴» в моно","досрочный конец отдыха","отдых: будильники","🪦: пара","отдых в показываемой","жёлтый таймер","ежедневная очередь (3.3, 3.7)","ежедневная очередь (3.3): удаляется"]:
    drop(k)
drop("длинный отдых убран","""t('4.0: настройки мини-отдыха, 🪦 и ❔ убраны; шедшие при обновлении 🪦, ❔ и отдых по расписанию закрываются; старые длительности — ближайшие из нового списка', () => {
  for (const k of ['startYellow', 'setTombMode', 'setRestFreq', 'toggleRestMode', 'toggleRestStart', 'withRest', 'tombMin', 'yellowMin']) assert.equal(core[k], undefined, k)
  const base = { v: 7, run: [0, 0, 0, 0, 0, 0], out: [], queue: core.DAILY.slice(), dk: 20260101 }
  for (const q of [{ k: 'u', s: 1, run: T }, { k: 'g', s: 1, run: T, p: 1, z: 1 }, { k: 'g', s: 1, run: T, p: 1 }]) {
    const o = core.restore(JSON.stringify(Object.assign({ auto: true, q: q, rf: 1, tz: 2 }, base)))
    assert.equal(core.overlayKind(o), '')
    assert.equal(o.rf, undefined)
    assert.deepEqual(o.queue, core.DAILY)
  }
  const m = core.restore(JSON.stringify(Object.assign({ wk: 35, rs: 1, q: { k: '', s: 0, run: 0 } }, base)))
  assert.equal(m.wk, 30)
  assert.equal(m.rs, 3)
})

""")
drop("длительность настраивается","""t('длительность настраивается (3 5 7 10 / 15 20 25 30 / 40 50 60 90): занятие 🩸 и отдых 🌴; во время занятия нельзя; переживает перезапуск', () => {
  assert.deepEqual(core.DURS, [3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 90])
  const st = core.newState()
  assert.equal(core.setDur(st, 'w', 90, T), true)
  assert.equal(core.fullMs(st), 90 * M)
  assert.equal(core.clock(core.fullMs(st)), '90:00')
  assert.equal(core.setDur(st, 'r', 15, T), true)
  assert.equal(core.ovLen(st), 15 * M)
  assert.equal(core.setDur(st, 'w', 35, T), false)
  assert.equal(core.setDur(st, 'z', 10, T), false)
  core.toggle(st, 0, T)
  assert.equal(core.setDur(st, 'w', 10, T), false)
  core.toggle(st, 0, T + 1000)
  const back = core.restore(JSON.stringify(st))
  assert.equal(back.wk, 90)
  assert.equal(back.rs, 15)
})

t('4.0: 🌴 в очереди чередования — отдых по своему месту; телефону и в часы работы не идёт; после перезапуска продолжается', () => {
  const R = core.REST_ITEM
  const st = core.newState()
  core.setLoopQueue(st, [5, R, 2], D0)                          // 📖🌴🩸📖🌴🩸
  assert.deepEqual(st.queue, ['📖', core.PALM, '🩸', '📖', core.PALM, '🩸'])
  core.startAuto(st, D0)
  core.process(st, D0 + 30 * M)
  assert.equal(core.overlayKind(st), 'g')
  assert.equal(st.out.length, 1)
  const back = core.restore(JSON.stringify(st))
  assert.equal(core.overlayKind(back), 'g')
  assert.deepEqual(back.queue, st.queue)
  core.process(st, D0 + 35 * M)                                 // 5 минут отдыха прошли — идёт 🩸
  assert.equal(core.activeIdx(st), 2)
  assert.equal(st.out.length, 1)
  assert.equal(core.workToday(st, D0 + 35 * M), 30 * M)
  core.process(st, D0 + 200 * M)                                // вся запись из шести пунктов
  const qr = st.out.filter((e) => e.k === 'qr')[0]
  assert.equal(qr.q, '📖🩸📖🩸')                                // 🌴 в журнал телефона не попадает
  assert.equal(qr.m, '1111')
})

t('4.0: 🌴 первой и последней, пропуск отдыха, «назад» перешагивает 🌴, будильники на концы отдыха', () => {
  const R = core.REST_ITEM, P = core.PALM
  const st = core.newState()
  core.setLoopQueue(st, [R, 5, R], T)
  core.startAuto(st, T)
  assert.equal(core.overlayKind(st), 'g')
  assert.equal(st.qs, null)
  assert.deepEqual(core.nextDue(st).slice(0, 4).map((d) => (d.t - T) / M), [5, 35, 40, 45])
  assert.equal(core.skipRest(st, T + M).changed, true)
  assert.equal(core.activeIdx(st), 5)
  core.skipBack(st, T + 2 * M)                                  // перед 📖 в шаблоне 🌴, перед ней 🌴, перед ней 📖
  assert.equal(core.activeIdx(st), 5)
  assert.equal(st.queue[0], '📖')
  assert.equal(st.queue[1], P)
})

t('4.0: ввод очереди — от 1 до 5 занятий, всего до 10 пунктов; одни 🌴 очередью не становятся', () => {
  const R = core.REST_ITEM
  assert.equal(core.setLoopQueue(core.newState(), [R, R], T), null)
  assert.equal(core.setLoopQueue(core.newState(), [0, 1, 2, 3, 4, 5], T), null)
  assert.ok(core.setLoopQueue(core.newState(), [0, R, 1, R, 2, R, 3, R, 4, R], T))
  assert.equal(core.setLoopQueue(core.newState(), [0, R, R, R, R, R, R, R, R, R, R], T), null)
})

""")
i,j=block("переключение на предыдущее (3.7): у первого занятия")
b=s[i:j]; b=b[:b.index("  const rs = core.newState()")]+"})\n\n"; s=s[:i]+b+s[j:]
for x,y in [("  assert.equal(st.rc, 0)                                      // в счёт до отдыха пропущенное не идёт\n",""),
  ("  core.RULES.daily = true\n  try {\n    const d = core.newState()","  {\n    const d = core.newState()"),
  ("    assert.equal(d.queue.length, 4)\n  } finally { core.RULES.daily = false }\n","    assert.equal(d.queue.length, 4)\n  }\n"),
  ("  core.RULES.daily = false\n  try {\n    core.startAuto(st, T)","  {\n    core.startAuto(st, T)"),
  ("assert.equal(core.workSquares(st, T), 15)                   // не больше 15\n  } finally { core.RULES.daily = false }","assert.equal(core.workSquares(st, T), 15)                   // не больше 15\n  }")]:
    assert x in s,x; s=s.replace(x,y)
open('tests/core.test.mjs','w',encoding='utf-8').write(s)
