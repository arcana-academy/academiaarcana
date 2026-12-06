# AA-011 — Revisão de privacidade e proteção de crianças e adolescentes

**V01 · DRAFT/NO-GO · 06/12/2026** · Autorizada pela Fundadora em 06/12/2026 ("Autorizo [...] a revisão AA-011").
**Natureza:** revisão técnica de produto e privacidade feita por papel virtual. **Não é parecer jurídico** e não fecha AA-011: o fechamento exige revisão por profissional habilitado e decisão da Fundadora.
**Estado formal mantido:** AA-011 **HOLD** (Matriz V25) [DOC].

## 1. Leis que se aplicam

| Norma | O que exige de nós | Fonte |
|---|---|---|
| LGPD, art. 14 | Dados de crianças (até 12 anos incompletos) só com consentimento específico e em destaque de pelo menos um dos pais ou responsável; informar de forma simples; coletar só o necessário. Dados de adolescentes: sempre no melhor interesse deles. | [WEB] Lei 13.709/2018 |
| ECA Digital (Lei 15.211/2025), em vigor desde 17/03/2026 | Para serviços de tecnologia usados por menores de 18: verificação de idade confiável (autodeclaração não basta para conteúdo impróprio); **contas de até 16 anos vinculadas a um responsável**; ferramentas para o responsável bloquear contato de adultos não autorizados, limitar uso excessivo, controlar recomendações e localização; regulamentação ainda pendente em vários pontos. | [WEB] [Agência Senado, 17/03/2026](https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor) |
| ECA (Lei 8.069/1990) | Proteção integral e prioridade absoluta; base para moderação de contato entre adultos e menores. | [WEB] |

O texto integral da Lei 15.211/2025 e a regulamentação ainda não foram lidos nesta revisão: os pontos acima vêm de resumo oficial do Senado. [UNKNOWN] detalhes de regulamentação.

## 2. Situação atual do site

| Ponto | Situação | Fonte |
|---|---|---|
| Cadastro | Aberto a qualquer pessoa com e-mail; **não pergunta idade** | [REPO] `src/components/auth/AuthForm.tsx` |
| Política de Privacidade (candidata) | Diz que uso por menores ainda depende de avaliação e "nenhuma disponibilidade técnica atual deve ser entendida como autorização de uso por menores" | [REPO] `src/lib/legal/legal-documents.ts` |
| Funções sociais existentes | Pedido de amizade (`friend_connections`) entre contas, sem verificação de idade | [REPO] |
| Lote 1 (este PR) | Salas e mentoria guardam só identificadores e estados; nenhum nome, idade ou conteúdo | [REPO] |

**Risco principal:** o site está publicado com cadastro aberto. Se um menor de 16 criar conta hoje, a conta não fica vinculada a responsável, o que o ECA Digital exige. Também não há bloqueio de contato de adultos no pedido de amizade. [HIP] a gravidade depende de o serviço se enquadrar no escopo da lei, o que é pergunta para o jurídico.

## 3. Dados que as próximas funções vão tratar

| Função | Dado novo | Quem vê | Cuidado |
|---|---|---|---|
| Sala de aula (lotes 2–3) | Nome de exibição, entregas e resultados de atividades da sala | Professor da sala | Professor não vê cadernos pessoais, só o que é da sala |
| Responsável (lote 4) | Vínculo responsável ↔ aluno | Os dois | Confirmar que é mesmo o responsável (ver 4.3) |
| Faixa etária (lote 5) | Faixa (menos de 12, 12–15, 16–17, 18+), não data de nascimento completa | Sistema | Minimização |
| Consentimento (lote 5) | Registro de quando e quem consentiu | Sistema, responsável | Guardar prova; poder revogar |
| Mural/mensagens (lote 6) | Texto de mensagens | Membros da sala, professor, responsável | Moderação e denúncia |
| Mentoria (lote 7) | Metas, encontros | Mentor e aluno; responsável se menor | Adulto ↔ menor só com responsável ciente |

## 4. Controles recomendados (para decisão)

1. **Faixa etária no cadastro**, antes de qualquer função social. Quem informar menos de 16 só ativa a conta depois que um responsável aceitar o vínculo.
2. **Menores de 12**: consentimento específico do responsável registrado (quem, quando, para quê), com opção de revogar.
3. **Confirmação do responsável**: v1 por convite enviado ao e-mail do responsável e aceite com conta própria. Verificação mais forte (documento, cartão) fica pendente de regulamentação e de custo (BLOCKED-COST se paga).
4. **Contato com adultos**: menor só recebe convite de mentoria/tutoria ou pedido de amizade de adulto se o responsável aprovar; padrão é bloqueado.
5. **Mensagens**: desligadas por padrão para menores; só dentro de sala; sem mensagem privada entre alunos; denúncia; histórico visível ao professor e ao responsável; sem anexos na v1.
6. **Videochamada**: para menores, somente aulas da sala agendadas pelo professor; link visível ao responsável.
7. **Sem perfilamento para publicidade** e sem comparações públicas obrigatórias (já previsto no Documento Mestre).
8. **Retenção**: ao sair de uma sala, entregas ficam com o aluno; o professor perde acesso. Exclusão de conta apaga vínculos (já é `on delete cascade` no lote 1).
9. **Medida imediata possível (decisão da Fundadora)**: até os lotes 4–5 existirem, mostrar no cadastro "uso permitido a partir de 16 anos" e ocultar pedido de amizade para quem não confirmar ser maior de 16. É uma mudança pequena que reduz o risco atual.

## 5. Perguntas para revisão jurídica humana

1. A Academia Arcana está no escopo do ECA Digital como "empresa de tecnologia da informação"? (Projeto sem empresa constituída? [UNKNOWN])
2. Que nível de verificação de idade é exigido para um serviço educacional sem conteúdo impróprio?
3. Convite por e-mail é prova suficiente de que a pessoa é o responsável legal?
4. Adolescente de 16–17 pode usar sem vínculo? Que dados o responsável pode ver de um adolescente?
5. Base legal para o professor ver resultados do aluno em sala autogerida (sem escola).

## 6. Estado

Atualização 06/12/2026: a Fundadora decidiu aplicar o item 4.9 agora; a confirmação "Tenho 16 anos ou mais" no cadastro está como código candidato no PR #906 (autodeclaração, sem data de nascimento).

AA-011 continua **HOLD**. Esta revisão entrega o inventário e as recomendações. Para fechar: parecer jurídico, decisão da Fundadora sobre os itens 4.1–4.9, implementação (lotes 4–5) e testes.
