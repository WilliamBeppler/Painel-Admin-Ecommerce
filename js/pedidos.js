// Lista de pedidos: abas com contador, busca e paginação.
// Nome e e-mail do cliente são texto digitado por visitantes da loja:
// tudo é montado com createElement + textContent.

const ABAS = [
    { id: 'TODOS', texto: 'Todos' },
    { id: 'AGUARDANDO', texto: 'Aguardando pagamento' },
    { id: 'PAGO_NAO_PROCESSADO', texto: 'Pago e não processado' },
    { id: 'PAGO_PROCESSADO', texto: 'Pago e processado' },
    { id: 'CANCELADOS', texto: 'Cancelados' }
];

const areaAbas = document.getElementById('abas');
const campoBusca = document.getElementById('campo-busca');
const linhasPedidos = document.getElementById('linhas-pedidos');
const areaPaginacao = document.getElementById('paginacao');
const mensagemLista = document.getElementById('mensagem-lista');

// --- ESTADO NA URL ---
function lerEstado() {
    const parametros = new URLSearchParams(window.location.search);
    const aba = parametros.get('aba');
    return {
        aba: ABAS.some(a => a.id === aba) ? aba : 'TODOS',
        busca: parametros.get('busca') || '',
        pagina: Math.max(0, parseInt(parametros.get('pagina'), 10) || 0),
        tamanho: parametros.get('tamanho') || '' 
    };
}

function gravarEstado(estado, substituir) {
    const parametros = new URLSearchParams();
    if (estado.aba !== 'TODOS') parametros.set('aba', estado.aba);
    if (estado.busca) parametros.set('busca', estado.busca);
    if (estado.pagina > 0) parametros.set('pagina', estado.pagina);
    if (estado.tamanho) parametros.set('tamanho', estado.tamanho);
    const endereco = 'pedidos.html' + (parametros.toString() ? '?' + parametros : '');
    if (substituir) history.replaceState(null, '', endereco);
    else history.pushState(null, '', endereco);
}

function mudarEstado(mudancas, substituir = false) {
    const estado = { ...lerEstado(), ...mudancas };
    gravarEstado(estado, substituir);
    carregarPedidos();
}

// --- CARREGAR ---
let requisicaoAtual = 0;

async function carregarPedidos() {
    const estado = lerEstado();

    if (document.activeElement !== campoBusca) campoBusca.value = estado.busca;

    const numero = ++requisicaoAtual;

    const parametros = new URLSearchParams({ aba: estado.aba, pagina: estado.pagina });
    if (estado.busca) parametros.set('busca', estado.busca);
    if (estado.tamanho) parametros.set('tamanho', estado.tamanho);

    mostrarMensagem(mensagemLista, 'Carregando pedidos...');

    let dados;
    try {
        const resposta = await chamarApi('/admin/pedidos?' + parametros);
        if (numero !== requisicaoAtual) return;
        if (!resposta.ok) {
            mostrarMensagem(mensagemLista, await lerFalha(resposta), 'erro');
            return;
        }
        dados = await resposta.json();
    } catch (erro) {
        console.error('Erro ao listar pedidos:', erro);
        mostrarMensagem(mensagemLista, 'Não foi possível falar com o servidor.', 'erro');
        return;
    }
    if (numero !== requisicaoAtual) return;

    desenharAbas(estado.aba, dados.contadores);
    desenharLinhas(dados.itens);
    desenharPaginacao(dados);

    mostrarMensagem(mensagemLista, dados.itens.length === 0
        ? (estado.busca ? 'Nenhum pedido encontrado para essa busca.' : 'Nenhum pedido nesta aba.')
        : '');
}

// --- DESENHAR ---
function desenharAbas(abaAtual, contadores) {
    const botoes = ABAS.map(aba => {
        const botao = criar('button', 'aba' + (aba.id === abaAtual ? ' aba-ativa' : ''));
        botao.type = 'button';
        botao.setAttribute('aria-pressed', aba.id === abaAtual ? 'true' : 'false');
        botao.append(criar('span', null, aba.texto), criar('span', 'aba-contador', String(contadores[aba.id] ?? 0)));
        botao.addEventListener('click', () => mudarEstado({ aba: aba.id, pagina: 0 }));
        return botao;
    });
    areaAbas.replaceChildren(...botoes);
}

function celula(rotulo, conteudo) {
    const td = document.createElement('td');
    // data-rotulo: no celular a tabela vira cartões e o rótulo aparece antes do valor (CSS)
    td.dataset.rotulo = rotulo;
    if (conteudo instanceof Node) td.append(conteudo);
    else td.textContent = conteudo;
    return td;
}

function desenharLinhas(pedidos) {
    const linhas = pedidos.map(pedido => {
        const tr = criar('tr', 'linha-pedido');

        const link = criar('a', 'link-pedido', '#' + pedido.id);
        link.href = 'pedido.html?id=' + encodeURIComponent(pedido.id);

        const cliente = criar('div', 'cliente');
        cliente.append(criar('span', 'cliente-nome', pedido.clienteNome), criar('span', 'cliente-email', pedido.clienteEmail));

        tr.append(
            celula('Pedido', link),
            celula('Data', formatarData(pedido.data)),
            celula('Total', formatarPreco(pedido.total)),
            celula('Cliente', cliente),
            celula('Pagamento', criarEtiqueta(pedido.statusPagamento)),
            celula('Processamento', criarEtiqueta(pedido.statusProcessamento))
        );

        // A linha inteira abre o detalhe (o link do número continua funcionando no teclado)
        tr.addEventListener('click', (evento) => {
            if (evento.target.closest('a')) return;
            window.location.href = link.href;
        });
        return tr;
    });
    linhasPedidos.replaceChildren(...linhas);
}

function desenharPaginacao(dados) {
    if (dados.totalItens === 0) {
        areaPaginacao.replaceChildren();
        return;
    }

    const inicio = dados.pagina * dados.tamanho + 1;
    const fim = Math.min(inicio + dados.itens.length - 1, dados.totalItens);
    const resumo = criar('p', 'paginacao-resumo', `Mostrando ${inicio}–${fim} de ${dados.totalItens} pedido(s)`);

    const anterior = criar('button', 'botao botao-secundario', '‹ Anterior');
    anterior.type = 'button';
    anterior.disabled = dados.pagina === 0;
    anterior.addEventListener('click', () => mudarEstado({ pagina: dados.pagina - 1 }));

    const posicao = criar('span', 'paginacao-posicao', `Página ${dados.pagina + 1} de ${Math.max(1, dados.totalPaginas)}`);

    const proxima = criar('button', 'botao botao-secundario', 'Próxima ›');
    proxima.type = 'button';
    proxima.disabled = dados.pagina + 1 >= dados.totalPaginas;
    proxima.addEventListener('click', () => mudarEstado({ pagina: dados.pagina + 1 }));

    const controles = criar('div', 'paginacao-controles');
    controles.append(anterior, posicao, proxima);
    areaPaginacao.replaceChildren(resumo, controles);
}

// --- BUSCA ---
let esperaBusca;
campoBusca.addEventListener('input', () => {
    clearTimeout(esperaBusca);
    esperaBusca = setTimeout(() => mudarEstado({ busca: campoBusca.value.trim(), pagina: 0 }, true), 300);
});

// Botão Voltar/Avançar do navegador: redesenha com o estado do endereço
window.addEventListener('popstate', carregarPedidos);

montarLayout('pedidos', 'Pedidos').then(usuario => {
    if (usuario) carregarPedidos();
});
