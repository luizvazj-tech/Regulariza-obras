// Pontua uma rodada de auditoria. Uso: node tests/auditoria/pontuar.js AAAA-MM [--resolver=ID,ID] [--resolver-sev=A,M]
const fs=require('fs'),path=require('path');
const P=JSON.parse(fs.readFileSync(path.join(__dirname,'padrao.json'),'utf8'));
const mes=process.argv[2]; if(!mes){console.error('Informe AAAA-MM');process.exit(1);}
const arg=n=>{const a=process.argv.find(x=>x.startsWith('--'+n+'='));return a?a.split('=')[1].split(','):[]};
const resolver=arg('resolver'),resolverSev=arg('resolver-sev');
function pontuar(file,ignorar){
  const R=JSON.parse(fs.readFileSync(file,'utf8')); const out={};let g=0,pesos=0;
  Object.keys(P.dimensoes).forEach(d=>{
    const f=R.achados.filter(a=>a.dim===d&&a.status!=='corrigido'&&!ignorar(a));
    let n=10;f.forEach(a=>n-=P.penalidades[a.sev]);n=Math.max(0,n);
    if(f.some(a=>a.sev==='C'))n=Math.min(n,P.tetos.C); else if(f.some(a=>a.sev==='A'))n=Math.min(n,P.tetos.A);
    n=Math.round(n*10)/10; out[d]={nome:P.dimensoes[d].nome,peso:P.dimensoes[d].peso,nota:n,abertos:f.length,altos:f.filter(a=>a.sev==='A'||a.sev==='C').length};
    g+=n*P.dimensoes[d].peso;pesos+=P.dimensoes[d].peso;
  });
  return {R,out,global:Math.round(g/pesos*100)/100};
}
const f=path.join(__dirname,mes+'.json'); const cur=pontuar(f,()=>false);
const faixa=n=>P.faixas.find(x=>n>=x[0])[1];
console.log('Auditoria '+mes+' — '+cur.R.ferramenta+' ('+cur.R.data+')');
Object.keys(cur.out).forEach(d=>{const o=cur.out[d];console.log(d.padEnd(4)+o.nome.padEnd(62)+String(o.nota.toFixed(1)).padStart(5)+'  peso '+String(o.peso).padStart(2)+'  abertos '+o.abertos+(o.altos?' (Alto/Crítico: '+o.altos+')':''));});
console.log('NOTA GLOBAL: '+cur.global.toFixed(2)+' — '+faixa(cur.global));
const prev=fs.readdirSync(__dirname).filter(x=>/^\d{4}-\d{2}\.json$/.test(x)&&x<mes+'.json').sort().pop();
if(prev){const p=pontuar(path.join(__dirname,prev),()=>false);console.log('Mês anterior ('+prev.slice(0,7)+'): '+p.global.toFixed(2)+'  delta '+(cur.global-p.global>=0?'+':'')+(cur.global-p.global).toFixed(2));}
const cenarios=[['Corrigindo apenas os achados Alto/Crítico',a=>a.sev==='A'||a.sev==='C'],['Corrigindo Alto, Crítico e Médio',a=>['A','C','M'].includes(a.sev)],['Corrigindo e verificando tudo (inclui Baixo e Não verificado)',a=>true]];
if(resolver.length||resolverSev.length) cenarios.unshift(['Cenário personalizado',a=>resolver.includes(a.id)||resolverSev.includes(a.sev)]);
cenarios.forEach(c=>{const s=pontuar(f,c[1]);console.log('Cenário — '+c[0]+': '+s.global.toFixed(2)+'  ('+faixa(s.global)+')');});
