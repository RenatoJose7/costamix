# Usina Costa Mix

Primeira versão privada da página inicial. O navegador recebe HTML semântico, CSS e TypeScript compilado com Vite. O formulário prepara o pedido localmente. Nenhum dado do visitante é transmitido pela página.

## Executar

Use Node 22.12 ou mais recente e npm.

```sh
npm ci
npm run dev
```

Para conferir o build, rode `npm run build` e `npm run preview`. A saída está em `dist`. Para os testes de integração, instale o Chromium com `npx playwright install chromium` ou defina `CHROME_PATH` com o caminho de um executável compatível. Rode `npm test` após o build.

## Estrutura editorial

- Abertura com giro por arraste, toque ou botões. A câmera se aproxima do tambor em **A usina** e recua para um ângulo traseiro em **Serviços**.
- A história da betoneira rosa fica em um diálogo. A galeria reúne as fotografias da central, equipamentos e frota. Essas informações podem ganhar páginas próprias quando houver material mais extenso.
- A calculadora estima o volume geométrico de uma peça retangular. O valor é transferido ao pedido e pode ser editado. Endereço, volume, FCK e necessidade de bomba ficam disponíveis na mensagem para conferência.
- Antes de publicar, confirmar autorização de uso das imagens e marcas, validar o WhatsApp com a empresa e revisar os dados de atendimento. O protótipo inclui `noindex,nofollow`. Hospedagem privada requer controle de acesso separado.

## Direção e implementação

A abertura clara, a passagem para o grafite e as linhas discretas de fundo partem da observação de [Lando Norris](https://landonorris.com/) e do [estudo da OFF+BRAND](https://www.itsoffbrand.com/our-work/lando-norris). A textura mineral e o relevo gráfico foram criados para este projeto em `tools/surface.mjs`.

A referência de [Igloo](https://www.igloo.inc/) foi a continuidade espacial e a leitura do volume pela luz. A renderização local por software mostrou apenas a entrada do site. Para o percurso posterior, consultei também [a análise visual de Igloo](https://uiskills.design/websites/igloo-inc). Não há código ou arquivos de mídia dos sites de referência no projeto.

A página usa Three.js diretamente apenas para a cena. O carregamento inicial acompanha as fontes, a textura e a imagem da betoneira. A malha é transferida em paralelo e entra após o primeiro desenho. O navegador escolhe entre um Worker com OffscreenCanvas e o renderizador na thread principal. O renderizador recebe a posição mais recente, limita a resolução e para quando a câmera está parada, a aba está oculta ou a seção saiu da tela. A imagem estática atende à preferência por movimento reduzido e à indisponibilidade de WebGL.

## Ativos

A geometria é autoral e ilustrativa, com proporções estimadas das imagens 02, 10 e 12 do acervo. Não há modelo de terceiros nem especificações dimensionais homologadas. O logotipo e as fotos são do material fornecido para este protótipo. As marcas permanecem com os respectivos titulares. A miniatura 08 não foi usada como foto da frota. Anton e Manrope estão empacotadas localmente via Fontsource sob SIL OFL.

O GLB pronto fica em `public/betoneira.glb`. Para reconstruí-lo, use Python 3.11 com `bpy==4.3.0` e `numpy<2` em ambiente virtual, depois `npm run model`. O script gera os adesivos, constrói as peças no Blender e calcula oclusão ambiente nos vértices. O otimizador usa Meshopt, quantização e WebP. Rodas e tambor permanecem independentes. A imagem inicial é uma captura transparente do modelo e precisa ser refeita após alterações de enquadramento ou pintura.

## Conferência da primeira versão

[Desktop](docs/desktop.jpg) · [Celular](docs/mobile.jpg) · [Sequência das cenas](docs/cenas.png)

A validação funcional no Chromium cobre os controles 3D, galeria, navegação por teclado, dimensões inválidas, cálculo e preenchimento do orçamento, falha do GLB, movimento reduzido e atraso de recursos de entrada. As capturas móveis usam viewports simuladas. As medições de laboratório não certificam 60 FPS ou métricas de campo.

A checagem de layout da skill design-taste-frontend encontrou divergências em relação ao modelo padrão da skill. A composição usa deliberadamente um canvas compartilhado nas três seções, tipografia sobreposta à cena e um menu próprio. O verificador classifica essas soluções como se fossem imagens e textos de blocos independentes. As capturas e testes de foco complementam essa checagem.
