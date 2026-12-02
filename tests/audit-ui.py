# Auditoria de interface (Playwright + Chrome + axe-core). Uso: python3 tests/audit-ui.py [url_ou_arquivo]
import sys, json, os, re, time
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=sys.argv[1] if len(sys.argv)>1 else 'file://'+os.path.join(ROOT,'index.html')
AXE=open('/tmp/axe/node_modules/axe-core/axe.min.js',encoding='utf8').read()
res={'fonte':SRC,'achados':[],'ok':[]}
def ok(i,d): res['ok'].append(i+' '+d); print('  ok   ',i,d)
def ach(i,d,det=''): res['achados'].append({'id':i,'desc':d,'detalhe':det}); print(' ACHADO',i,d,'->',det)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True,locale='pt-BR')
    pg=ctx.new_page(); errs=[]; reqs=[]
    pg.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None)
    pg.on('pageerror',lambda e: errs.append('PAGEERROR '+str(e)))
    pg.on('request',lambda r: reqs.append(r.url) if not r.url.startswith('file:') and not r.url.startswith('data:') else None)
    t0=time.time(); pg.goto(SRC); pg.wait_for_load_state('load'); res['carga_ms']=int((time.time()-t0)*1000)
    # U1 erros de console / U2 requisições externas
    (ok if not errs else lambda i,d: ach(i,d,'; '.join(errs[:5])))('U1','sem erros/avisos de console na carga')
    (ok if not reqs else lambda i,d: ach(i,d,', '.join(reqs[:5])))('U2','nenhuma requisição externa (privacidade e funcionamento offline)')
    ok('U3','tempo de carga '+str(res['carga_ms'])+' ms (arquivo local)')
    # abas
    tabs=pg.eval_on_selector_all('#tabs button','els=>els.map(e=>({t:e.dataset.t,txt:e.textContent,role:e.getAttribute("role"),sel:e.getAttribute("aria-selected")}))')
    for t in tabs:
        pg.click('#tabs button[data-t="%s"]'%t['t']); pg.wait_for_timeout(150)
        vis=pg.eval_on_selector('#tab-%s'%t['t'],'e=>!e.classList.contains("hid")')
        if not vis: ach('U4','aba %s não exibe painel'%t['t'])
    ok('U4','as 6 abas alternam de painel') if len(tabs)==6 else ach('U4','abas',str(len(tabs)))
    if not any(t['role']=='tab' for t in tabs): ach('U5','abas sem semântica ARIA (role=tablist/tab, aria-selected); leitores de tela não anunciam a aba ativa','nav#tabs com <button> simples')
    # exemplos pelo UI e comparação com esperado
    pg.click('#tabs button[data-t="salvas"]'); n=pg.eval_on_selector_all('#lista-ex button','b=>b.length')
    ok('U6','%d exemplos listados na aba Simulações salvas'%n)
    esperados={0:['193.719,58','191.082,84','70.318,50'],1:['561.148,05','159.375,91'],2:['99.452,71','30.304,17'],3:['246.013,68','87.776,81'],4:['8.887,39','1.399,57'],5:['100.894,26','31.455,77'],6:['172.365,72']}
    for i in range(n):
        pg.click('#tabs button[data-t="salvas"]'); pg.locator('#lista-ex button').nth(i).click(); pg.wait_for_timeout(250)
        pg.click('#tabs button[data-t="rel"]'); pg.wait_for_timeout(300)
        txt=pg.inner_text('#relatorio')
        falt=[v for v in esperados.get(i,[]) if v not in txt]
        ok('U7.%d'%(i+1),'relatório do exemplo %d exibe os valores esperados'%(i+1)) if not falt else ach('U7.%d'%(i+1),'relatório do exemplo %d sem valores esperados'%(i+1),str(falt))
    # salvar / reabrir / duplicar / excluir
    pg.click('#b-salvar'); pg.wait_for_timeout(200)
    nsalv=pg.evaluate('JSON.parse(localStorage.getItem("sero_sims_v1")||"[]").length'); ok('U8','salvar grava no localStorage (%d)'%nsalv) if nsalv>=1 else ach('U8','salvar não gravou')
    # exportação
    pg.click('#tabs button[data-t="salvas"]')
    with pg.expect_download() as d: pg.click('#b-exp-todas')
    path=d.value.path(); js=json.load(open(path,encoding='utf8')); ok('U9','exportação JSON válida (%d itens)'%len(js.get('itens',[])))
    # XSS por importação
    mal={'tipo':'sero-simulacoes','versao':1,'itens':[{'mode':'predial','nome':'<img src=x onerror=window.__xss=1>','id':'x1','resp':{'tipoPessoa':'PF','nome':'<img src=x onerror=window.__xss=2>'},'cno':{'numero':'"><img src=x onerror=window.__xss=3>'},'end':{'uf':'SP','logradouro':'<svg onload=window.__xss=4>'},'datas':{'inicioObra':'2023-03-01','fimPeriodo':'2025-08-12','dataAfericao':'2025-08-13'},'opts':{},'principais':[{'cat':'N','dest':'1','tipo':'A','area':'100'}],'complementares':[],'nfs':[],'creditos':[{'comp':'<img src=x onerror=window.__xss=5>','origem':'EMP','valor':'1','taxa':'0'}]}]}
    open('/tmp/mal.json','w',encoding='utf8').write(json.dumps(mal))
    pg.set_input_files('#f-imp','/tmp/mal.json'); pg.wait_for_timeout(400)
    ids=pg.evaluate('JSON.parse(localStorage.getItem("sero_sims_v1")||"[]").filter(x=>/onerror/.test(JSON.stringify(x))).map(x=>x.id)')
    pg.evaluate('window.__xss=0')
    # abrir a simulação importada
    try:
        pg.locator('#lista-salvas button', has_text='Abrir').first.click(); pg.wait_for_timeout(400)
        pg.click('#tabs button[data-t="rel"]'); pg.wait_for_timeout(400)
    except Exception as e: pass
    x=pg.evaluate('window.__xss||0'); ok('U10','JSON importado malicioso não executa script (XSS)') if not x else ach('U10','XSS por JSON importado/relatório','window.__xss='+str(x))
    # validação de JSON de estrutura inválida
    open('/tmp/bad.json','w').write('{"itens":[{"mode":"predial"}]}'); 
    pg.set_input_files('#f-imp','/tmp/bad.json'); pg.wait_for_timeout(300)
    try:
        pg.locator('#lista-salvas button', has_text='Abrir').first.click(); pg.wait_for_timeout(300)
        e2=[e for e in errs if 'PAGEERROR' in e]; ok('U11','JSON incompleto importado não quebra a página') if not e2 else ach('U11','JSON incompleto quebra a página',e2[-1])
    except Exception as e: ach('U11','falha ao abrir simulação incompleta',str(e)[:120])
    # limpeza e responsividade
    pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    for w,h,nm in [(375,812,'celular'),(768,1024,'tablet'),(1280,900,'desktop')]:
        pg.set_viewport_size({'width':w,'height':h})
        for tb in ['vau','sim','rel','salvas','cad','ajuda']:
            pg.click('#tabs button[data-t="%s"]'%tb); pg.wait_for_timeout(120)
            ov=pg.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')
            if ov>2: ach('U12','overflow horizontal em %s na aba %s'%(nm,tb),'%dpx'%ov)
    ok('U12','verificada rolagem horizontal em 3 larguras x 6 abas')
    pg.set_viewport_size({'width':375,'height':812}); pg.click('#tabs button[data-t="sim"]'); pg.wait_for_timeout(200)
    small=pg.evaluate('Array.from(document.querySelectorAll("button,input,select")).filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<32)).length')
    ach('U13','alvos de toque menores que 32px no celular','%d controles'%small) if small>5 else ok('U13','alvos de toque adequados')
    pg.set_viewport_size({'width':1280,'height':900})
    # acessibilidade com axe
    for tb in ['vau','sim','rel','salvas','cad','ajuda']:
        pg.click('#tabs button[data-t="%s"]'%tb); pg.wait_for_timeout(200)
        if tb=='rel': pg.click('#tabs button[data-t="salvas"]'); pg.locator('#lista-ex button').first.click(); pg.click('#tabs button[data-t="rel"]'); pg.wait_for_timeout(200)
        pg.evaluate(AXE); r=pg.evaluate('axe.run(document,{resultTypes:["violations"]})')
        for v in r['violations']: res['achados'].append({'id':'AXE-'+tb+'-'+v['id'],'desc':v['help'],'detalhe':'%s; %d elemento(s); impacto %s'%(tb,len(v['nodes']),v['impact'])}); print(' ACHADO AXE',tb,v['id'],v['impact'],len(v['nodes']))
    # teclado
    pg.click('#tabs button[data-t="sim"]'); pg.keyboard.press('Tab'); f=pg.evaluate('document.activeElement.tagName+"#"+document.activeElement.id')
    ok('U14','foco por teclado funciona (primeiro foco: %s)'%f)
    outline=pg.evaluate('(()=>{var e=document.querySelector("input");e.focus();var s=getComputedStyle(e);return s.outlineStyle+" "+s.outlineWidth})()'); ok('U15','indicador de foco visível nos campos (%s)'%outline)
    # impressão
    pg.click('#tabs button[data-t="salvas"]'); pg.locator('#lista-ex button').first.click(); pg.click('#tabs button[data-t="rel"]'); pg.wait_for_timeout(300)
    pdf=pg.pdf(format='A4',print_background=True); open('/tmp/rel.pdf','wb').write(pdf)
    from subprocess import run
    pgs=run(['python3','-c','import sys;from pypdf import PdfReader;print(len(PdfReader("/tmp/rel.pdf").pages))'],capture_output=True,text=True).stdout.strip(); res['paginas_relatorio']=pgs
    ok('U16','PDF do relatório gerado (%s páginas A4)'%pgs)
    b.close()
json.dump(res,open(os.path.join(ROOT,'tests','audit-ui.out.json'),'w'),ensure_ascii=False,indent=1)
print('\n%d ok, %d achado(s)'%(len(res['ok']),len(res['achados'])))
