# BRIEF — AMB BOUTIQUE · Valentine's Day U.S. Winter Edition (02/01/2027 a 14/02/2027)

## 4 Linhas de Contrato (Skill `site-de-produto`)
- **Ideia:** Unir a vitrine comercial completa da AMB Boutique com um palco imersivo de 3 moods de inverno para Date Night nos EUA (*Crimson Tailoring*, *Blush Knit*, *Midnight Wine*), protagonizado exclusivamente pelos novos looks de outono/inverno recém-adicionados em **New In** (sem repetir nenhum vestido da homepage atual) e mudando a cor do site inteiro.
- **Pico (transição de impacto):** O look recortado do mood ativo sai do topo inclinado (`-11.5°`), atravessa a fronteira da seção sem corte (`data-inteiro`) em coordenadas do documento e pousa no pedestal editorial (*Winter Atelier Spotlight*), seguido pelos 4 cartões com recortes saltando por cima da borda.
- **Movimento-assinatura:** Mesa interativa *"Build Her February 14 Look"* — tocar nos acessórios reais (*Lanyi Crimson Leather Satchel*, *Twinbird Blush Chain Bag*, *Winged Burgundy Tote*, *Ravissa Scarlet Pump*, *Talienne Gold Necklace*) faz os recortes pousarem com mola ao redor do vestido, atualiza a barra real de **Spend & Save (5% a 25%)** e adiciona o look completo à sacola real da loja.
- **Fecho revelado na rolagem:** Palavra gigante `VALENTINE` revelando cobertura de cetim carmesim, pétalas de rosa de veludo e laço couture de cima para baixo via `clip-path` conforme a rolagem chega ao rodapé.

## Teste "Sem Ler" (com todo texto apagado)
1. **Cena 1 (Topo):** A pessoa vê a modelo de corpo inteiro vestida para o frio de fevereiro nos EUA (blazer dress vermelho de manga longa, tricô midi rosa blush com botas ou tricô canelado gola alta vinho) na frente da tipografia gigante `VALENTINE`, rodeada por pétalas, laços e lacre de cera, com 3 miniaturas que mudam a cor do ambiente. Entende: *"É uma coleção de inverno da AMB Boutique para Valentine's Day com três estilos de noite."*
2. **Cena 2 (Pouso no Atelier):** O mesmo vestido do topo pousou num quadro editorial calmo com sombra projetada a 1/4 ao fundo. Entende: *"Aqui estão a modelagem, as mangas e os detalhes dessa peça."*
3. **Cena 3 (Quatro Cartões com Recorte Saltando):** Dois novos looks de frio da coleção New In (tricô preto ombro a ombro com renda Chantilly e sobretudo bordô acinturado), uma bolsa rosa matelassê com corrente dourada e um scarpim escarlate saltam para fora dos cartões. Entende: *"Há looks quentes para sair em 13 e 14 de fevereiro e presentes sem erro de tamanho."*
4. **Cena 4 (Mesa de Styling Interativa):** O vestido escolhido aparece cercado por bolsas, colar dourado e scarpim que pousam ao redor dele com barra de desconto progressivo. Entende: *"Posso montar o look completo combinando vestido e acessórios."*
5. **Cena 5 & 6 (Guia de Presentes, E-Gift Card com Lacre de Cera e Fecho):** Grade real priorizando os lançamentos New In, cartão-presente com lacre de coração e palavra gigante `VALENTINE` coberta de cetim e pétalas. Entende: *"Posso comprar as peças agora ou enviar um cartão-presente imediato."*

## Só Dados Reais da AMB Boutique (`New In` lotes 109–116 · zero repetição da Homepage)
- **Marca:** `AMB BOUTIQUE` (oficial).
- **Mood 01 (Crimson Tailoring · New In):** `double-breasted-blazer-midi-dress-red` — *Double-Breasted Blazer Midi Dress — Red* ($94.90, estoque confirmado, elegível a 25% Spend & Save).
- **Mood 02 (Blush Knit · New In):** `v-neck-gathered-sleeve-sweater-midi-dress-pink` — *V-Neck Gathered-Sleeve Sweater Midi Dress — Pink* ($119.90, estoque confirmado, elegível a 25% Spend & Save).
- **Mood 03 (Midnight Wine · New In):** `veradis-belted-ribbed-turtleneck-dress-wine` — *Veradis Belted Ribbed Turtleneck Dress — Wine* ($108.90, estoque confirmado, elegível a 25% Spend & Save).
- **Cartões & Mesa de Styling (New In + Acessórios):** `off-shoulder-lace-hem-sweater-dress-black` ($79.90, New In), `belted-faux-leather-shirt-coat-burgundy` ($160.90, New In), `lanyi-structured-three-compartment-satchel-big-red` ($130.90, New In), `twinbird-quilted-chain-bag-pink` ($94.90, New In), `winged-top-handle-tote-burgundy` ($191.90, New In), `ravissa-pointed-buckle-pump-scarlet` ($197.90), `talienne-paperclip-layered-necklace-gold` ($29.90), `cora-saddle-bag-red` ($140.90).
- **Excluídos de destaque para não repetir a Homepage atual:** `bellora-slit-slip-maxi-dress-red`, `evelisse-cowl-neck-velvet-mini-dress-burgundy-style-23`, `evelisse-cowl-neck-velvet-mini-dress-emerald-style-07`, `auralie-open-back-sequin-mini-dress-smoked-bronze`, `celianne-lace-trim-sequin-slip-mini-dress-garnet-rose`, `ameixa-velvet-cowl-dress`, `fio-dourado-swing-midi-dress`.

## Janela Sazonal Automática (`app/valentine/window.ts`)
- **Stand-by Automático Armado (`VALENTINE_AUTO_SCHEDULE_ENABLED = true`, aprovado pelo André):**
  - Antes de `02/01/2027`, a revisão completa (home, mega menu, coleções, páginas de produto e sacola) fica acessível em `/valentine-preview` e `/valentine*` sem alterar a vitrine de Fim de Ano atual.
  1. Até `01/01/2027 23:59 NY` (`02/01 05:00 UTC`): Continua normalmente o layout de Fim de Ano (`HolidayHome`).
  2. `02/01/2027 00:00 NY` → `14/02/2027 23:59 NY` (`15/02 05:00 UTC`): Assume automaticamente o layout completo de Valentine's Day (`ValentineHome`, mega menu, coleções, PDPs, sacola, Spend & Save, cupom, e-gift cards e checkout Stripe), sem precisar de deploy manual no dia 02.
  3. A partir de `15/02/2027 00:00 NY`: Volta sozinho o layout padrão da AMB Boutique (`Home`) via ISR (`revalidate = 600`) + relógio no cliente (`60s`).
