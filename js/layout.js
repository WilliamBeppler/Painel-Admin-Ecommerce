// Monta o menu lateral e o topo, iguais em todas as páginas do painel,
// e faz o "porteiro": só ADMIN logado continua na página.
// (Isso é só conforto: quem protege de verdade é o hasRole("ADMIN") no servidor.)

const PAGINAS_DO_MENU = [
    { id: 'pedidos', texto: 'Pedidos', endereco: 'pedidos.html' },
    { id: 'produtos', texto: 'Produtos', endereco: 'produtos.html' },
    { id: 'dashboard', texto: 'Dashboard', endereco: null, detalhe: 'em breve' }
];

/**
 * paginaAtual: id do item do menu a destacar. titulo: texto do topo.
 * Devolve o usuário logado, ou null (e já redireciona para o login).
 */
async function montarLayout(paginaAtual, titulo) {
    const usuario = await usuarioAtual();

    if (!usuario || usuario.role !== 'ADMIN') {
        window.location.replace('login.html');
        return null;
    }

    montarMenu(paginaAtual);
    montarTopo(titulo, usuario);
    document.body.classList.remove('verificando');
    return usuario;
}

function montarMenu(paginaAtual) {
    const menu = document.getElementById('menu-lateral');

    const marca = criar('div', 'menu-marca');
    marca.append(criar('p', 'menu-marca-loja', 'Pedacinho do Céu'), criar('p', 'menu-marca-sub', 'Painel de administração'));

    const lista = criar('nav', 'menu-links');
    lista.setAttribute('aria-label', 'Menu do painel');

    PAGINAS_DO_MENU.forEach(pagina => {
        let item;
        if (pagina.endereco) {
            item = criar('a', 'menu-link', pagina.texto);
            item.href = pagina.endereco;
            if (pagina.id === paginaAtual) {
                item.classList.add('menu-link-ativo');
                item.setAttribute('aria-current', 'page');
            }
        } else {
            // Ainda não existe: aparece, mas sem link
            item = criar('span', 'menu-link menu-link-desativado', pagina.texto);
            item.append(criar('small', 'menu-link-detalhe', pagina.detalhe));
        }
        lista.append(item);
    });

    menu.replaceChildren(marca, lista);

    // Fundo escuro do menu no celular: clicar fora fecha
    const fundo = criar('div', 'menu-fundo');
    fundo.addEventListener('click', () => document.body.classList.remove('menu-aberto'));
    document.body.append(fundo);
}

function montarTopo(titulo, usuario) {
    const topo = document.getElementById('topo');

    const botaoMenu = criar('button', 'botao-menu', '☰');
    botaoMenu.type = 'button';
    botaoMenu.setAttribute('aria-label', 'Abrir menu');
    botaoMenu.addEventListener('click', () => document.body.classList.toggle('menu-aberto'));

    const nomePagina = criar('h1', 'topo-titulo', titulo);

    const areaUsuario = criar('div', 'topo-usuario');
    const sairBotao = criar('button', 'botao botao-claro', 'Sair');
    sairBotao.type = 'button';
    sairBotao.addEventListener('click', sair);
    areaUsuario.append(criar('span', 'topo-nome', usuario.nome), sairBotao);

    topo.replaceChildren(botaoMenu, nomePagina, areaUsuario);
}
