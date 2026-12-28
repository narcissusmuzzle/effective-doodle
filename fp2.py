s=open('tests/page.test.mjs',encoding='utf-8').read()
def sub(a,b):
    global s; assert a in s,a[:60]; s=s.replace(a,b,1)
sub("(j === 0 ? 'Мини-отдых' : 'Длительность')","(j === 0 ? 'Длительность' : 'Шкала')")
a=s.index("// 3.2: настройки открываются через экран выбора"); b=s.index("const PINK = ")
s=s[:a]+"const openSet = async () => { hold(zoneBtn(0)); await sleep(850); press(menuBtn(0)) }\n"+s[b:]
a=s.index("  await openRest()                                               // долгое слева"); b=s.index("  for (const c of [0, 2]) {",a)
s=s[:a]+s[b:]
sub("долгое слева — экран «как часто отдыхать», ","")
open('tests/page.test.mjs','w',encoding='utf-8').write(s)
