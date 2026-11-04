# Pedacinho do Céu — Painel de administração

O painel de administração da loja **Pedacinho do Céu Produtos Coloniais**: gestão de **pedidos** e de **produtos**.

> Projeto de estudo.

Este repositório é uma das três partes do sistema:

| Parte | Repositório | Endereço em desenvolvimento |
|---|---|---|
| **Painel (este)** | [Painel-Admin-Ecommerce](https://github.com/WilliamBeppler/Painel-Admin-Ecommerce) | `http://localhost:5501` |
| Back-end (API) | [BackEnd-Ecommerce](https://github.com/WilliamBeppler/BackEnd-Ecommerce) | `http://localhost:8080` |
| Loja (front-end) | [FrontEnd-Ecommerce](https://github.com/WilliamBeppler/FrontEnd-Ecommerce) | `http://localhost:5500` |

## Tecnologias

**HTML, CSS e JavaScript puros**, sem framework e sem etapa de build.

## Funcionalidades

**Pedidos**
- Abas com contador, no estilo das plataformas de e-commerce: **Todos · Aguardando pagamento · Pago e não processado · Pago e processado · Cancelados**.
- Busca por número do pedido (`#14` ou `14`), nome ou e-mail do cliente.
- Lista **paginada**, com a aba, a busca e a página guardadas no endereço (F5 e Voltar funcionam).
- **Detalhe do pedido:** comprador, endereço de entrega, itens com o preço da época da compra, e o **histórico** de mudanças.
- **Dois status independentes:**
  - **Pagamento:** confirmado **automaticamente pelo Mercado Pago**. Há um botão "marcar como pago (fora do site)" para pagamentos feitos no balcão.
  - **Processamento:** "processado" (com código de rastreio opcional) ou desfazer.
- Os botões que aparecem vêm da API (`acoesPermitidas`): as regras de status ficam só no servidor.

**Produtos**
- Cadastrar, editar nome, preço e imagem (URL `https://` ou arquivo da pasta `imgs` da loja), desativar e reativar.

**Geral**
- Menu lateral, que no celular vira uma gaveta.
- Acesso só para contas com cargo **ADMIN**.

## Segurança

- **A proteção real está na API.** A checagem de admin no painel (`/api/usuarios/me`) é só conforto. Quem barra é o `hasRole("ADMIN")` no servidor.
- O painel roda numa **origem separada** da loja (em produção, um subdomínio como `admin.seusite.com.br`). A API só aceita alterações de produtos e leitura de pedidos vindas desta origem (**trava pelo cabeçalho `Origin`**). Mesmo com o cookie de admin, um script na loja não consegue usar essas rotas.
- Nome, e-mail e endereço de clientes são texto digitado por visitantes da loja. Tudo é exibido com `createElement` e `textContent`, **nunca `innerHTML`**.
- O botão "Voltar" do detalhe só reaproveita a página anterior se ela for do próprio painel.

## Estrutura

```
├── index.html       redireciona para pedidos.html
├── login.html       login do painel
├── pedidos.html     lista de pedidos
├── pedido.html      detalhe de um pedido
├── produtos.html    cadastro e edição de produtos
├── js/
│   ├── api.js       chamadas à API, utilitários, etiquetas de status
│   ├── layout.js    menu lateral, topo e checagem de admin
│   ├── login.js
│   ├── pedidos.js
│   ├── pedido.js
│   └── painel.js    página de produtos
├── css/admin.css
└── .vscode/settings.json   Live Server em localhost:5501
```
