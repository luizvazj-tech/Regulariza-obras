// Testes do importador de VAU (motor). Execução: node tests/vau-import.test.js
const { E, SERIE } = require('./extract.js');
let ok = 0, fail = 0;
function t(nome, cond, det) { if (cond) ok++; else { fail++; console.log('FALHA:', nome, det || ''); } }
const P = E.parseVauImport;
const v7 = [2000.5, 1800, 1900, 900, 1100, 1100, 1900];

// 1. JSON no formato da série embutida (mês > UF > 7 valores)
let r = P(JSON.stringify({ '2026-12': { SP: v7, PR: v7 } }));
t('JSON série: 2 UFs, 14 valores', !r.erros.length && r.nValores === 14 && r.reg['2026-12'].SP['1'] === 2000.5, r.erros);
// 2. JSON mês > UF > objeto por destinação
r = P('{"12/2026":{"SP":{"1":2000,"7":1900}}}');
t('JSON objeto por destinação com mês MM/AAAA', !r.erros.length && r.reg['2026-12'].SP['7'] === 1900 && r.nValores === 2, r.erros);
// 3. JSON lista de registros planos
r = P(JSON.stringify([{ mes: '2026-12', uf: 'sp', d1: 2000, d2: 1800 }, { competencia: '01/2027', uf: 'PR', destinacao: 3, valor: '1.950,25' }]));
t('JSON lista de registros', !r.erros.length && r.reg['2026-12'].SP['2'] === 1800 && r.reg['2027-01'].PR['3'] === 1950.25, r.erros);
// 4. JSON embrulhado
r = P(JSON.stringify({ vau: { '2026-12': { SP: v7 } } }));
t('JSON embrulhado em "vau"', !r.erros.length && r.nValores === 7, r.erros);
// 5. CSV ponto e vírgula com cabeçalho e decimal pt-BR
r = P('mes;uf;1;2;3;4;5;6;7\n12/2026;SP;2.000,50;1.800,00;1.900,00;900,00;1.100,00;1.100,00;1.900,00\n');
t('CSV ; com cabeçalho', !r.erros.length && r.reg['2026-12'].SP['1'] === 2000.5 && r.nValores === 7, r.erros);
// 6. Colagem do Excel (TAB) sem cabeçalho, 9 colunas
r = P('2026-12\tPR\t2000,5\t1800\t1900\t900\t1100\t1100\t1900');
t('TSV sem cabeçalho 9 colunas', !r.erros.length && r.reg['2026-12'].PR['6'] === 1100, r.erros);
// 7. Formato longo
r = P('competencia;uf;destinacao;valor\n2026-12;SP;1;2000,50\n2026-12;SP;5;1100');
t('CSV formato longo', !r.erros.length && r.nValores === 2 && r.reg['2026-12'].SP['5'] === 1100, r.erros);
// 8. Cabeçalho por nome de destinação e mês por extenso abreviado
r = P('Mês;UF;Residencial unifamiliar;Residencial multifamiliar;Comercial salas e lojas;Galpão industrial;Casa popular;Conjunto habitacional popular;Edifício de garagens\ndez/2026;MG;2000;1800;1900;900;1100;1100;1900');
t('Cabeçalho por nome', !r.erros.length && r.nValores === 7 && r.reg['2026-12'].MG['4'] === 900, r.erros);
// 9. BOM e CRLF
r = P('﻿mes;uf;1;2;3;4;5;6;7\r\n2026-12;SP;2000;1800;1900;900;1100;1100;1900\r\n');
t('BOM e CRLF', !r.erros.length && r.nValores === 7, r.erros);
// 10. Erros: UF, mês, valor negativo, fora da faixa, quantidade de valores
r = P(JSON.stringify({ '2026-13': { SP: v7 }, '2026-12': { XX: v7, SP: [1, 2, 3], PR: [-5, 1800, 1900, 900, 1100, 1100, 1900], RJ: [5, 1800, 1900, 900, 1100, 1100, 1900] } }));
t('erros detectados', r.erros.length >= 5 && !r.reg['2026-13'], r.erros);
t('valor negativo e fora da faixa não entram', !(r.reg['2026-12'] && r.reg['2026-12'].PR && r.reg['2026-12'].PR['1']) && !(r.reg['2026-12'] && r.reg['2026-12'].RJ && r.reg['2026-12'].RJ['1']));
// 11. Entradas inválidas
t('vazio', P('').erros.length === 1);
t('JSON quebrado', P('{"a":').erros[0].indexOf('JSON inválido') === 0);
t('sem colunas de valores', P('mes;uf\n2026-12;SP').erros.length === 1);
// 12. Ida e volta com a série embutida real
const amostra = {}; ['2026-10', '2026-11'].forEach(m => amostra[m] = SERIE[m]);
r = P(JSON.stringify(amostra));
t('série real 2 meses: 27 UFs x 7 x 2 = 378 valores', !r.erros.length && r.nValores === 378, r.erros.slice(0, 3));
let difs = 0; Object.keys(amostra).forEach(m => Object.keys(amostra[m]).forEach(u => amostra[m][u].forEach((v, i) => { if (r.reg[m][u][i + 1] !== Math.round(v * 100) / 100) difs++; })));
t('série real preservada sem diferenças', difs === 0, difs);
// 13. Integração: o VAU importado é usado no cálculo (vauFor)
const sim = { datas: { dataAfericao: '2026-12-15' }, end: { uf: 'SP' } };
const imp = P(JSON.stringify({ '2026-12': { SP: v7 } }));
const got = E.vauFor('1', sim, { custom: imp.reg, vau: {}, anom: {} });
t('vauFor usa o importado', got.v === 2000.5 && /personalizada/.test(got.src), got);
// 14. Cabeçalho do CSV exportado da tabela RFB (vírgula, mes_ano, nomes_com_underscore, ordem diferente das destinações)
r = P('mes_ano,uf,casa_popular,comercial_salas_lojas,conjunto_habitacional_popular,edificio_garagens,galpao_industrial,residencial_multifamiliar,residencial_unifamiliar\n2026-12,SP,1532.81,2713.72,1532.81,2713.72,1278.49,2383.86,2733.22\n');
t('CSV mes_ano (vírgula) mapeia as 7 destinações', !r.erros.length && r.nValores === 7 && r.reg['2026-12'].SP['1'] === 2733.22 && r.reg['2026-12'].SP['5'] === 1532.81 && r.reg['2026-12'].SP['3'] === 2713.72 && r.reg['2026-12'].SP['4'] === 1278.49 && r.reg['2026-12'].SP['7'] === 2713.72, r.erros);
// 15. Aliases do cabeçalho de competência
['competencia', 'Mês/Ano', 'ano_mes', 'referencia'].forEach(h => { const x = P(h + ';uf;1;2;3;4;5;6;7\n2026-12;SP;2000;1800;1900;900;1100;1100;1900'); t('alias de cabeçalho: ' + h, !x.erros.length && x.nValores === 7, x.erros); });
console.log(fail ? 'FALHAS: ' + fail : 'OK', '(' + ok + ' verificações aprovadas)');
process.exit(fail ? 1 : 0);
