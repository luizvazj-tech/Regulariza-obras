// Auditoria da série VAU e da tabela de concreto. Uso: node tests/audit-vau.js
const {SERIE,tables}=require('./extract.js');
const ms=Object.keys(SERIE).sort();const ufs=Object.keys(SERIE[ms[0]]);
const out={meses:ms.length,primeiro:ms[0],ultimo:ms[ms.length-1]};
// 1 continuidade
const lac=[];for(let i=1;i<ms.length;i++){const[a,b]=[ms[i-1],ms[i]];const n=(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5)-+a.slice(5));if(n!==1)lac.push(a+'->'+b);}
out.lacunas=lac;
// 2 identidades estruturais (dest5==dest6, dest3==dest7)
const id56=[],id37=[];ms.forEach(m=>ufs.forEach(u=>{const a=SERIE[m][u];if(a[4]!==a[5])id56.push(m+'/'+u);if(a[2]!==a[6])id37.push(m+'/'+u);}));
out.quebra_5_6=id56.length;out.quebra_3_7=id37.length;out.ex_5_6=id56.slice(0,5);out.ex_3_7=id37.slice(0,5);
// 3 linhas idênticas entre UFs no mesmo mês
const dup=[];ms.forEach(m=>{const seen={};ufs.forEach(u=>{const k=SERIE[m][u].join('|');(seen[k]=seen[k]||[]).push(u);});Object.values(seen).forEach(g=>{if(g.length>1)dup.push(m+': '+g.join('='));});});
out.duplicadas_entre_UFs=dup;
const anom=tables.anom;out.anomalias_sinalizadas=anom;
const dupNaoSinal=dup.filter(d=>{const m=d.split(':')[0];const g=d.split(': ')[1].split('=');return !(anom[m]&&g.every(u=>anom[m].includes(u)||true)&&g.some(u=>anom[m].includes(u)));});
out.duplicadas_nao_sinalizadas=dupNaoSinal;
// 4 variação mensal
const salto=[];ms.forEach((m,i)=>{if(!i)return;const p=ms[i-1];ufs.forEach(u=>SERIE[m][u].forEach((v,d)=>{const pv=SERIE[p][u][d];const var_=v/pv-1;if(var_>0.12||var_<-0.03)salto.push({m,u,d:d+1,de:pv,para:v,var:(var_*100).toFixed(1)+'%'});}));});
out.saltos=salto.length;out.saltos_amostra=salto.slice(0,12);
// 5 dispersão entre UFs (outliers: valor > 2x mediana nacional ou < 0,5x)
const outl=[];const m=ms[ms.length-1];for(let d=0;d<7;d++){const vs=ufs.map(u=>SERIE[m][u][d]).sort((a,b)=>a-b);const med=vs[13];ufs.forEach(u=>{const v=SERIE[m][u][d];if(v>1.6*med||v<0.6*med)outl.push({m,u,d:d+1,v,med});});}
out.outliers_ultimo_mes=outl;
// 6 valores inválidos
let inv=0;ms.forEach(m=>ufs.forEach(u=>{if(Object.keys(SERIE[m]).length!==27||SERIE[m][u].length!==7||SERIE[m][u].some(v=>!(v>0)||v>20000))inv++;}));out.invalidos=inv;
// 7 casas decimais
let dec=0;ms.forEach(m=>ufs.forEach(u=>SERIE[m][u].forEach(v=>{if(Math.abs(v*100-Math.round(v*100))>1e-6)dec++;})));out.mais_de_2_casas=dec;
// 8 concreto
const conc=tables.conc;const cp=[];Object.keys(conc).forEach(u=>{for(let d=1;d<=7;d++){const v=conc[u][d];if(!(v>=0&&v<=1))cp.push(u+'/'+d+'='+v);}});out.conc_ufs=Object.keys(conc).length;out.conc_invalidos=cp;
out.conc_5_6_iguais=Object.keys(conc).every(u=>conc[u][5]===conc[u][6]);out.conc_3_7_iguais=Object.keys(conc).every(u=>conc[u][3]===conc[u][7]);
// 9 existe 2026-01 anomalia: comparar com mês anterior
const a=anom['2026-01']||[];out.detalhe_anomalia_2026_01=a.map(u=>({u,jan:SERIE['2026-01'][u],dez:SERIE['2025-12'][u],fev:SERIE['2026-02']&&SERIE['2026-02'][u]}));
console.log(JSON.stringify(out,null,1));
