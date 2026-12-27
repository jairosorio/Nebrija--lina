from playwright.sync_api import sync_playwright
import os
C='file:///home/claude/fotos/f/fontsource-cormorant-garamond-6.0.1/package/files/cormorant-garamond-latin-%d-normal.woff2'; G='file:///home/claude/fotos/f/fontsource-eb-garamond-6.0.1/package/files/eb-garamond-latin-500-normal.woff2'
CSS='<style>'+''.join("@font-face{font-family:C;font-weight:%d;src:url('%s')}"%(w,C%w) for w in(500,600,700))+"@font-face{font-family:G;src:url('%s')}"%G+'''
*{margin:0;box-sizing:border-box}body{width:720px;height:1280px;background:transparent;color:#EFE7D6;text-align:center;font-family:G;position:relative}
.c{position:absolute;left:60px;right:60px;top:185px;display:flex;flex-direction:column;align-items:center}
.n{font:700 150px/1 C;color:#E3C584;font-variant-numeric:lining-nums}.t{font:600 50px/1.12 C}.p{font:500 34px/1.25 G;color:#E8DCC2;margin-top:4px}.r{width:150px;height:2px;background:#C9A55C;margin:18px 0}
.f{margin-bottom:16px}.f .n{font-size:98px;line-height:.95}.f .p{margin-top:0;font-size:33px;line-height:1.2}
.pie{position:absolute;left:50px;right:50px;top:530px;font:600 42px/1.15 C;text-shadow:0 2px 14px #000}.pie small{display:block;font:500 30px G;color:#E3C584;margin-top:6px}
</style>'''
est='<svg width="430" height="80" viewBox="0 0 430 80">'+''.join(f'<path transform="translate({43+86*i},42)" fill="#E3C584" d="M0,-36 L10.6,-14.6 34.2,-11.1 17.1,5.6 21.2,29.1 0,18 -21.2,29.1 -17.1,5.6 -34.2,-11.1 -10.6,-14.6Z"/>' for i in range(5))+'</svg>'
f=lambda n,t,o:f'<div class="f" style="visibility:{"visible" if o else "hidden"}"><div class="n">{n}</div><div class="p">{t}</div></div>'
cif=lambda k:'<div class="c" style="top:155px">'+f('4','campus',k>0)+f('15.000','estudiantes, cerca de',k>1).replace("estudiantes, cerca de","estudiantes, aprox.")+f('+68.000','egresados',k>2)+'</div>'
L={'pie':'<div class="pie">Campus de La Berzosa<small>Madrid, España</small></div>',
'cif1':cif(1),'cif2':cif(2),'cif3':cif(3),
'elio':'<div class="c" style="top:105px"><img src="file:///home/claude/fotos/seal.webp" width="290" height="290"><div class="r"></div><div class="t">Elio Antonio de Nebrija</div><div class="p">Autor de la primera gramática<br>del español, en 1492</div></div>',
'empleo':'<div class="c"><div class="n" style="font-size:160px">1.ª</div><div class="t">de España en<br>inserción laboral</div><div class="r"></div><div class="p">U-Ranking 2026, Fundación BBVA</div></div>',
'estre':'<div class="c" style="top:225px">'+est+'<div class="t" style="margin-top:26px">Cinco estrellas<br>en QS Stars</div><div class="r"></div><div class="p">Con la nota más alta<br>en educación online</div></div>',
'estre2':'<div class="c" style="top:225px">'+est+'<div class="t" style="margin-top:26px">Cinco estrellas<br>en QS Stars</div><div class="r"></div><div class="p">La nota más alta</div></div>',
'inter':'<div class="c"><div class="n" style="font-size:170px">+1 de 5</div><div class="t">alumnos es internacional</div><div class="r"></div><div class="p">Estudiantes de muchos países</div></div>'}
L['inter']='<div class="c"><div class="p" style="font-size:44px;margin:0 0 6px">Más de</div><div class="n" style="font-size:112px;white-space:nowrap">1 de cada 5</div><div class="t" style="margin-top:12px">alumnos es<br>internacional</div></div>'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']); pg=b.new_page(viewport={'width':720,'height':1280})
    for k,h in L.items():
        open('l.html','w').write('<!doctype html><meta charset=utf8>'+CSS+h); pg.goto('file:///home/claude/fotos/l.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(250); pg.screenshot(path=f'l_{k}.png',omit_background=True)
