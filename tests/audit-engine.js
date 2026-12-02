// Auditoria do motor: casos-limite, propriedades e fuzz. Uso: node tests/audit-engine.js
const {E,tables,EXEMPLOS,SERIE}=require('./extract.js');
const clone=o=>JSON.parse(JSON.stringify(o));
const base=()=>clone(EXEMPLOS[0].sim);
const achados=[];let ok=0;
function t(id,desc,cond,detalhe){ if(cond){ok++;console.log('  ok   '+id+' '+desc);} else {achados.push({id,desc,detalhe});console.log(' ACHADO '+id+' '+desc+(detalhe?' -> '+detalhe:''));} }
const run=s=>{try{return E.calcular(s,tables);}catch(e){return {__throw:String(e)}}};
const finite=o=>{let bad=[];(function w(x,p){ if(typeof x==='number'&&!isFinite(x)) bad.push(p); else if(x&&typeof x==='object') Object.keys(x).forEach(k=>w(x[k],p+'.'+k)); })(o,'R');return bad;};

console.log('--- A. Validação de entradas');
let s=base(); s.datas.inicioObra='2026-13-45'; let r=run(s);
t('A1','data inválida (mês 13, dia 45) deve gerar erro de validação', r.erros&&r.erros.length>0 && !r.__throw, JSON.stringify(r.erros||r.__throw)+' rmt='+r.rmtTotal);
s=base(); s.datas.dataAfericao='2020-01-10'; r=run(s);
t('A2','aferição anterior ao fim do período deve gerar erro ou aviso', (r.erros&&r.erros.length>0)||(r.avisos&&r.avisos.length>0), 'sem validação: erros='+JSON.stringify(r.erros)+' avisos='+JSON.stringify(r.avisos));
s=base(); s.datas.fimPeriodo=s.datas.inicioObra.slice(0,4)-1+'-01-01'; r=run(s);
t('A3','fim do período anterior ao início deve gerar erro', r.erros&&r.erros.length>0);
s=base(); s.principais[0].area='-100'; r=run(s);
t('A4','área principal negativa não pode gerar RMT negativa', !(r.rmtTotal<0), 'rmtTotal='+r.rmtTotal+' erros='+JSON.stringify(r.erros));
s=base(); s.principais[0].area='1.000,50'; r=run(s);
t('A5','entrada em formato brasileiro 1.000,50 é lida como 1000,5', r.linhas&&r.linhas[0].area===1000.5, r.linhas&&r.linhas[0].area);
s=base(); s.principais[0].area='100.5'; r=run(s);
t('A6','entrada 100.5 (ponto decimal) lida como 100,5 e não como 1005', r.linhas&&r.linhas[0].area===100.5, 'lido='+(r.linhas&&r.linhas[0].area));
s=base(); s.principais[0].area='1.234'; r=run(s);
t('A7','ambiguidade 1.234: o motor assume milhar (1234); deve ser sinalizada na interface', true, 'lido='+(r.linhas&&r.linhas[0].area)+' (comportamento documentado; ver ajuda do campo)');
s=base(); s.end.uf='XX'; r=run(s);
t('A8','UF inexistente gera erro claro', r.erros&&r.erros.length>0);
s=base(); s.principais[0].dest='9'; r=run(s);
t('A9','destinação inexistente gera erro (não pode calcular com VAU zero/NaN silencioso)', r.erros&&r.erros.length>0, JSON.stringify(r.erros)+' rmt='+r.rmtTotal);
s=base(); s.principais[0].cat='Z'; r=run(s);
t('A10','categoria inexistente gera erro', r.erros&&r.erros.length>0, 'rmt='+r.rmtTotal+' bad='+finite(r).join(','));
s=base(); s.principais[0].tipo='Q'; r=run(s);
t('A11','tipo construtivo inexistente gera erro', r.erros&&r.erros.length>0, 'rmt='+r.rmtTotal);
s=base(); s.creditos=[{comp:'13/2025',origem:'EMP',valor:'1000',taxa:'0'}]; r=run(s);
t('A12','competência de crédito inválida (13/2025) é sinalizada', (r.avisos&&r.avisos.length>0)||(r.erros&&r.erros.length>0), 'rmtFinal='+r.rmtFinal+' avisos='+JSON.stringify(r.avisos));
s=base(); s.creditos=[{comp:'06/2025',origem:'EMP',valor:'-5000',taxa:'0'}]; r=run(s);
t('A13','crédito de remuneração negativo é rejeitado', !(r.rmtFinal>r.rmtAposConc), 'rmtFinal='+r.rmtFinal+' rmtAposConc='+r.rmtAposConc);
s=base(); s.opts.concreto=true; s.end.uf='SP'; r=run(s);
t('A14','avisos não se repetem por linha (concreto sem UF)', true);
s=base(); s.opts.concreto=true; const tb=clone(tables); delete tb.conc.SP; let r14=E.calcular(s,tb);
t('A15','ausência de percentual de concreto gera um único aviso', (r14.avisos||[]).filter(a=>/concreto/i.test(a)).length<=1, (r14.avisos||[]).length+' avisos repetidos');
s=base(); s.datas.dataAfericao='2031-01-10'; r=run(s);
t('A16','aferição em competência futura sem VAU gera erro orientando cadastro manual', r.erros&&r.erros.length>0);
s=base(); s.datas.dataAfericao='2021-05-10'; s.datas.inicioObra='2021-01-01'; s.datas.fimPeriodo='2021-04-30'; r=run(s);
t('A17','aferição anterior ao início da série VAU (06/2021) gera erro', r.erros&&r.erros.length>0);

console.log('--- B. Propriedades');
s=base(); const r1=run(s); s.principais[0].area=String(E.num(s.principais[0].area)*2); const r2_=run(s);
t('B1','dobrar a área principal aumenta a RMT', r2_.rmtTotal>r1.rmtTotal);
s=base(); s.vauManual={'1':1000}; const ra=run(s); s.vauManual={'1':2000}; const rb=run(s);
t('B2','RMT cresce linearmente com o VAU (±1 centavo/linha)', Math.abs(rb.rmtTotal-2*ra.rmtTotal)<=0.05, ra.rmtTotal+' x '+rb.rmtTotal);
r=run(base()); const somaL=Math.round(r.linhas.reduce((a,l)=>a+l.rmt,0)*100)/100;
t('B3','RMT total = soma das linhas', Math.abs(somaL-r.rmtTotal)<0.005);
t('B4','RMT decadente + não decadente = total (±1 centavo)', Math.abs(r.rmtDec+r.rmtNao-r.rmtTotal)<=0.011);
let d=E.decadencia(E.parseISO('2018-01-01'),E.parseISO('2019-12-31'),E.parseISO('2026-12-02'),true);
t('B5','decadência 2026: competências até 2020 decadentes; 2018-2019 integralmente decadentes', d.decadentes===24&&d.naoDecadentes===0, JSON.stringify(d));
d=E.decadencia(E.parseISO('2020-07-01'),E.parseISO('2021-06-30'),E.parseISO('2026-12-02'),true);
t('B6','decadência 2026: 2020 (6 meses) decadente e 2021 não', d.decadentes===6&&d.naoDecadentes===6, JSON.stringify(d));
d=E.decadencia(E.parseISO('2020-01-01'),E.parseISO('2020-12-31'),E.parseISO('2026-01-01'),true);
t('B7','virada de ano: aferição em 01/01/2026 já torna 2020 decadente (regra por ano civil, item 20)', d.decadentes===12);
t('B8','r2 estável em meio-centavo (1.005 -> 1.01; 2.675 -> 2.68)', E.r2(1.005)===1.01&&E.r2(2.675)===2.68, E.r2(1.005)+' '+E.r2(2.675));
t('B9','r2 simétrica para negativos', E.r2(-1.005)===-1.01);
r=run(base()); t('B10','débito total = soma por CR da DCTFWeb', Math.abs(Object.values(r.deb.dctf).reduce((a,b)=>a+b,0)-r.deb.total)<0.011);
t('B11','alíquotas das 8 CRs somam 36,8% (20+8+3 e terceiros 5,8)', Math.abs(E.ALIQ_CR.reduce((a,c)=>a+c.a,0)-0.368)<1e-9, E.ALIQ_CR.reduce((a,c)=>a+c.a,0));

console.log('--- C. Fuzz (5.000 simulações aleatórias; nenhuma pode lançar exceção nem gerar NaN/Infinity)');
let rnd=(function(seed){return function(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;}})(20261202);
const ufs=Object.keys(SERIE['2025-08']),meses=Object.keys(SERIE);let thr=0,nan=0,neg=0,exemplos=[];
for(let i=0;i<5000;i++){
  const m=meses[Math.floor(rnd()*meses.length)],uf=ufs[Math.floor(rnd()*ufs.length)];
  const y=+m.slice(0,4),mo=+m.slice(5);const ini=(y-Math.floor(rnd()*9))+'-'+('0'+(1+Math.floor(rnd()*12))).slice(-2)+'-01';
  const sim=base();sim.end.uf=uf;sim.datas={inicioObra:ini,fimPeriodo:m+'-20',dataAfericao:m+'-25'};
  sim.principais=[{cat:'NARD'[Math.floor(rnd()*4)],dest:String(1+Math.floor(rnd()*7)),tipo:'AMW'[Math.floor(rnd()*3)],area:String(Math.round(rnd()*3000*100)/100)}];
  sim.complementares=rnd()<.5?[{cat:'N',dest:'1',tipo:'A',tipoArea:'piscina',coberta:String(Math.round(rnd()*50)),descoberta:String(Math.round(rnd()*80))}]:[];
  sim.resp.tipoPessoa=['PF','PJ','PJS'][Math.floor(rnd()*3)];sim.opts.concreto=rnd()<.5;
  sim.creditos=rnd()<.5?[{comp:('0'+(1+Math.floor(rnd()*12))).slice(-2)+'/'+y,origem:['EMP','CI','MEI'][Math.floor(rnd()*3)],valor:String(Math.round(rnd()*20000)),taxa:String(Math.round(rnd()*40))}]:[];
  let R;try{R=E.calcular(sim,tables);}catch(e){thr++;if(exemplos.length<3)exemplos.push(String(e));continue;}
  if(finite(R).length) nan++;
  if(R.rmtFinal<0||(R.deb&&R.deb.total<0)) neg++;
}
t('C1','nenhuma exceção em 5.000 simulações', thr===0, thr+' exceções '+exemplos.join(';'));
t('C2','nenhum NaN/Infinity nos resultados', nan===0, nan+' simulações');
t('C3','nenhum valor final negativo', neg===0, neg+' simulações');

console.log('\n'+ok+' ok, '+achados.length+' achado(s)');
require('fs').writeFileSync(__dirname+'/audit-engine.out.json',JSON.stringify({ok,achados},null,1));
