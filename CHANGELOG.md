# Changelog

Registro de alterações do Simulador de Aferição de Obras – SERO (https://regulariza-obras.onrender.com/).

## 2027-01-01
- **Obra de pessoa física (fator de ajuste extinto):** nas aferições a partir de 01/01/2027, a DCTFWeb não é mais zerada pelo fator de ajuste, conforme a IN RFB nº 2.349/2026, que revogou o art. 33 da IN RFB nº 2.021/2021. O marco é a data da aferição; aferições até 31/12/2026 seguem a regra anterior, com aviso do débito que haveria sem o fator. Fator social, pré-moldado, créditos e decadência não mudaram. Resultado, memória de cálculo e ajuda informam a extinção. Texto integral conferido no sistema Normas da Receita Federal (DOU de 30/12/2026, seção 1-C, p. 20): não há regra de transição.

## 2026-12-28
- **Desoneração (CPRB):** a contribuição patronal deixou de ser zerada a partir de 2025. Pelo ano da aferição, mantêm-se 25% (2025), 50% (2026), 75% (2027) e 100% (desde 2028) da alíquota de 20%, conforme a Lei 12.546/2011, arts. 9º-A e 9º-B. O resultado traz aviso de conferência, pois o Manual do Sero disponível (08/2024) é anterior à Lei 14.973/2024. Trata do achado M1-07.
- **Série VAU:** incluída a competência 12/2026 (27 UFs x 7 destinações, 189 valores), a partir da planilha extraída do Sero em 28/12/2026. As 66 competências anteriores da planilha coincidem com a série embutida. Resolve o achado M3-01 da auditoria de 12/2026. Testes: 36 verificações.

## 2026-12-02
- **Nova funcionalidade (index.html):** importação de VAU por arquivo .json, .csv, .tsv ou .txt, ou por colagem do Excel, na aba Cadastro de VAU, com análise prévia (formato, quantidade, novos/iguais/divergentes da série RFB, erros por linha), aplicação confirmada, exportação dos cadastros em JSON e modelo CSV. Validação: competência, UF, destinação 1 a 7 e faixa de R$ 100 a R$ 20.000 por m². Parser no motor (`SeroEngine.parseVauImport`) e testes em `tests/vau-import.test.js` (17 verificações).
- **Feedback das ações (importação e cadastro de VAU):** cada botão confirma o clique (estado "Analisando…/Aplicando…" com indicador), e um painel permanente informa o resultado com ícone, horário e detalhes: arquivo recebido, análise válida ou com erros, importação recusada (nada gravado), importação concluída e verificada por leitura do armazenamento, falha de armazenamento (valores só na sessão), exportação/modelo gerados. Avisos (toast) coloridos por tipo. O botão "Aplicar importação" explica quando está desabilitado. A cobertura da tabela passou a listar os cadastros personalizados. Botões com realce ao clicar e ao focar pelo teclado.
- **Correção da importação:** o cabeçalho `mes_ano` (CSV da tabela RFB 2021-06 a 2026-12, separado por vírgula) não era reconhecido e a importação falhava com "Cabeçalho sem as colunas de competência". Agora aceita `mes_ano`, `ano_mes`, `referencia`, `Mês/Ano` e variantes. Arquivo real testado: 67 competências, 12.663 valores, 0 erros, 12.474 iguais à série embutida e 189 novos (12/2026). A aplicação passou a gravar só valores novos ou divergentes, sem duplicar a série embutida. Testes: 22 verificações.
- Botão "Atualizar VAU (importar tabela)" no cabeçalho (visível em todas as abas) e na Consulta VAU, que leva direto à área de importação.
- Primeira auditoria completa pelo padrão PAF-1 (`tests/auditoria/padrao.json`): nota global 8,53 (Bom, com ressalvas); 47 achados (4 Altos, 18 Médios, 15 Baixos, 10 Não verificados), registrados em `tests/auditoria/2026-12.json`.
- Adicionados `tests/audit-engine.js`, `tests/audit-vau.js`, `tests/audit-ui.py` (Playwright + axe-core) e `tests/auditoria/pontuar.js` (`node tests/auditoria/pontuar.js AAAA-MM`).

## 2026-11-18
- Adicionada bateria de testes de regressão em `tests/` (`node tests/sero.test.js`, sem dependências): 34 verificações sobre os 7 exemplos reais embutidos (Memórias de Cálculo do Sero e Manual do Sero, item 34.2) e sobre a integridade da série VAU (27 UFs x 7 destinações, 2021-06 a 2026-11). Resultado: 34 ok, 0 falhas.
- Nenhuma alteração em `index.html` (o site publicado não é afetado).
- Pendências registradas: conferir a anomalia de 01/2026 (AP, MS, RR) na fonte oficial da RFB; obter gabarito do débito do Exemplo 7 (obra não predial).

## 2026-11-10
- Publicação inicial no Render (site estático) a partir do repositório luizvazj-tech/Regulariza-obras.
