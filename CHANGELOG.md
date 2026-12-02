# Changelog

Registro de alterações do Simulador de Aferição de Obras – SERO (https://regulariza-obras.onrender.com/).

## 2026-12-02
- Primeira auditoria completa pelo padrão PAF-1 (`tests/auditoria/padrao.json`): nota global 8,53 (Bom, com ressalvas); 47 achados (4 Altos, 18 Médios, 15 Baixos, 10 Não verificados), registrados em `tests/auditoria/2026-12.json`.
- Adicionados `tests/audit-engine.js`, `tests/audit-vau.js`, `tests/audit-ui.py` (Playwright + axe-core) e `tests/auditoria/pontuar.js` (`node tests/auditoria/pontuar.js AAAA-MM`).
- Nenhuma alteração em `index.html`.

## 2026-11-18
- Adicionada bateria de testes de regressão em `tests/` (`node tests/sero.test.js`, sem dependências): 34 verificações sobre os 7 exemplos reais embutidos (Memórias de Cálculo do Sero e Manual do Sero, item 34.2) e sobre a integridade da série VAU (27 UFs x 7 destinações, 2021-06 a 2026-11). Resultado: 34 ok, 0 falhas.
- Nenhuma alteração em `index.html` (o site publicado não é afetado).
- Pendências registradas: conferir a anomalia de 01/2026 (AP, MS, RR) na fonte oficial da RFB; obter gabarito do débito do Exemplo 7 (obra não predial).

## 2026-11-10
- Publicação inicial no Render (site estático) a partir do repositório luizvazj-tech/Regulariza-obras.
