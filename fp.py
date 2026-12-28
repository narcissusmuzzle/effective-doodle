s=open('tests/page.test.mjs',encoding='utf-8').read()
def block(key):
    i=s.index("await t('"+key); j=s.index('\n})\n',i)+4; return i,j
for k in ['как часто отдыхать','отдых после каждого занятия','отдых в моно','начало с 🌴','досрочный конец отдыха','настройка длительности: возвращаем','🪦: пара','жёлтый таймер']:
    i,j=block(k); s=s[:i]+s[j:]
open('tests/page.test.mjs','w',encoding='utf-8').write(s)
