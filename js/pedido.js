// Detalhe de um pedido: comprador, endereço, itens, ações e histórico.
// Os botões de ação vêm de "acoesPermitidas", calculado pelo servidor (RegrasPedido.java):
// as regras ficam num lugar só, e este arquivo nunca decide sozinho o que é permitido.
// Dados do comprador são texto digitado por visitantes: tudo com textContent.

const areaDetalhe = document.getElementById('detalhe-pedido');
const mensagemPedido = document.getElementById('mensagem-pedido');

const idPedido = new URLSearchParams(window.location.search).get('id');

// Voltar para a lista mantendo a aba/busca de onde o admin veio.
// Só se a página anterior for DESTE painel: senão um site externo poderia virar o "Voltar".
try {
    const anterior = new URL(document.referrer);
    if (anterior.origin === window.location.origin && anterior.pathname.endsWith('/pedidos.html')) {
        document.getElementById('link-voltar').href = anterior.pathname + anterior.search;
    }
} catch (erro) {

}

// --- CARREGAR ---
async function carregarPedido() {
    if (!/^\d{1,9}$/.test(idPedido || '')) {
        mostrarMensagem(mensagemPedido, 'Pedido inválido.', 'erro');
        return;
    }

    mostrarMensagem(mensagemPedido, 'Carregando pedido...');
    try {
        const resposta = await chamarApi('/admin/pedidos/' + idPedido);
        if (!resposta.ok) {
            mostrarMensagem(mensagemPedido, await lerFalha(resposta), 'erro');
            return;
        }
        desenharPedido(await resposta.json());
        mostrarMensagem(mensagemPedido, '');
    } catch (erro) {
        console.error('Erro ao carregar o pedido:', erro);
        mostrarMensagem(mensagemPedido, 'Não foi possível falar com o servidor.', 'erro');
    }
}

// --- DESENHAR ---
function desenharPedido(pedido) {
    document.title = `Pedido #${pedido.id} - Painel Pedacinho do Céu`;
    areaDetalhe.replaceChildren(
        criarCabecalho(pedido),
        criarAcoes(pedido),
        criarColunas(pedido),
        criarItens(pedido),
        criarHistorico(pedido)
    );
}

function criarCabecalho(pedido) {
    const cabecalho = criar('section', 'bloco detalhe-cabecalho');

    const titulo = criar('div', 'detalhe-titulo');
    titulo.append(criar('h2', null, 'Pedido #' + pedido.id), criarEtiqueta(pedido.statusPagamento), criarEtiqueta(pedido.statusProcessamento));

    const resumo = criar('dl', 'resumo-pedido');
    adicionarInfo(resumo, 'Data', formatarData(pedido.data));
    adicionarInfo(resumo, 'Total', formatarPreco(pedido.total));
    adicionarInfo(resumo, 'Pagamento', METODOS_PAGAMENTO[pedido.metodoPagamento] || pedido.metodoPagamento);
    if (pedido.codigoRastreio) adicionarInfo(resumo, 'Rastreio', pedido.codigoRastreio);

    cabecalho.append(titulo, resumo);
    return cabecalho;
}

function adicionarInfo(lista, rotulo, valor) {
    const grupo = criar('div', 'info');
    grupo.append(criar('dt', null, rotulo), criar('dd', null, valor || '—'));
    lista.append(grupo);
}

// --- AÇÕES ---
function criarAcoes(pedido) {
    const bloco = criar('section', 'bloco');
    bloco.append(criar('h2', null, 'Ações'));

    const acoes = pedido.acoesPermitidas || [];
    if (acoes.length === 0) {
        bloco.append(criar('p', 'mensagem', 'Nenhuma ação disponível para este pedido.'));
        return bloco;
    }

    const mensagem = criar('p', 'mensagem');
    mensagem.setAttribute('role', 'status');
    const area = criar('div', 'acoes-pedido');

    if (acoes.includes('MARCAR_PAGO')) {
        // Pagamentos pelo site são confirmados SOZINHOS pelo Mercado Pago (webhook).
        // Este botão fica só para dinheiro que entrou por fora (ex.: pago no balcão da loja).
        // Por isso ele é discreto, e a confirmação pede para o admin ter certeza.
        const grupo = criar('div', 'acao');
        const botao = criarBotaoAcao('Marcar como pago (fora do site)', 'botao-claro-borda', () =>
            executar(pedido, 'pagamento', { status: 'PAGO' },
                `O pedido #${pedido.id} (${formatarPreco(pedido.total)}) foi pago FORA do site?\n\n` +
                'Pagamentos pelo Mercado Pago são confirmados automaticamente. ' +
                'Use isto só se o dinheiro entrou por outro caminho (ex.: no balcão) e você já conferiu.', mensagem));
        grupo.append(botao, criar('small', 'acao-nota', 'Pagamentos pelo site se confirmam sozinhos.'));
        area.append(grupo);
    }

    if (acoes.includes('PROCESSAR')) {
        const grupo = criar('div', 'acao acao-processar');
        const campo = criar('input');
        campo.type = 'text';
        campo.id = 'campo-rastreio';
        campo.maxLength = 50;
        campo.placeholder = 'Código de rastreio (opcional)';
        const rotulo = criar('label', 'visualmente-oculto', 'Código de rastreio');
        rotulo.htmlFor = campo.id;
        const botao = criarBotaoAcao('Marcar como processado', 'botao-secundario', () =>
            executar(pedido, 'processamento', { status: 'PROCESSADO', codigoRastreio: campo.value.trim() },
                `Marcar o pedido #${pedido.id} como PROCESSADO (separado e enviado)?`, mensagem));
        grupo.append(rotulo, campo, botao);
        area.append(grupo);
    }

    if (acoes.includes('DESFAZER_PROCESSAMENTO')) {
        area.append(criarBotaoAcao('Desfazer processamento', 'botao-claro-borda', () =>
            executar(pedido, 'processamento', { status: 'NAO_PROCESSADO' },
                `Voltar o pedido #${pedido.id} para NÃO PROCESSADO? O código de rastreio será apagado.`, mensagem)));
    }

    if (acoes.includes('CANCELAR')) {
        area.append(criarBotaoAcao('Cancelar pedido', 'botao-perigo', () =>
            executar(pedido, 'pagamento', { status: 'CANCELADO' },
                `CANCELAR o pedido #${pedido.id}?\n\nEsta ação não pode ser desfeita.`, mensagem)));
    }

    bloco.append(area, mensagem);
    return bloco;
}

function criarBotaoAcao(texto, classe, aoClicar) {
    const botao = criar('button', 'botao ' + classe, texto);
    botao.type = 'button';
    botao.addEventListener('click', aoClicar);
    return botao;
}

/** Confirma, envia ao servidor e redesenha com o pedido atualizado que ele devolve. */
async function executar(pedido, tipo, corpo, pergunta, mensagem) {

    if (!confirm(pergunta)) return;

    const botoes = areaDetalhe.querySelectorAll('.acoes-pedido button');
    botoes.forEach(b => { b.disabled = true; });
    mostrarMensagem(mensagem, 'Salvando...');

    try {
        const resposta = await chamarApi(`/admin/pedidos/${pedido.id}/${tipo}`, {
            method: 'PUT',
            body: JSON.stringify(corpo)
        });
        if (!resposta.ok) {
            // Ex.: outro admin mudou o pedido antes; o servidor explica o motivo
            mostrarMensagem(mensagem, await lerFalha(resposta), 'erro');
            botoes.forEach(b => { b.disabled = false; });
            return;
        }
        desenharPedido(await resposta.json());
        mostrarMensagem(mensagemPedido, 'Pedido atualizado.', 'sucesso');
    } catch (erro) {
        console.error('Erro ao atualizar o pedido:', erro);
        mostrarMensagem(mensagem, 'Não foi possível falar com o servidor.', 'erro');
        botoes.forEach(b => { b.disabled = false; });
    }
}

// --- COMPRADOR E ENDEREÇO ---
function criarColunas(pedido) {
    const colunas = criar('div', 'detalhe-colunas');

    const comprador = criar('section', 'bloco');
    comprador.append(criar('h2', null, 'Comprador'));
    const dadosComprador = criar('dl', 'lista-dados');
    adicionarInfo(dadosComprador, 'Nome', pedido.comprador.nome);
    adicionarInfo(dadosComprador, 'E-mail', pedido.comprador.email);
    adicionarInfo(dadosComprador, 'Telefone', pedido.comprador.telefone);
    adicionarInfo(dadosComprador, 'CPF', pedido.comprador.cpf);
    comprador.append(dadosComprador);

    const entrega = criar('section', 'bloco');
    entrega.append(criar('h2', null, 'Endereço de entrega'));
    const e = pedido.endereco;
    if (e) {
        const linhas = criar('address', 'endereco');
        linhas.append(
            criar('span', null, `${e.rua}, ${e.numero}${e.complemento ? ' - ' + e.complemento : ''}`),
            criar('span', null, `${e.bairro} - ${e.cidade}/${e.estado}`),
            criar('span', null, `CEP ${e.cep}`)
        );
        entrega.append(linhas);
    } else {
        entrega.append(criar('p', 'mensagem', 'Sem endereço registrado.'));
    }

    colunas.append(comprador, entrega);
    return colunas;
}

// --- ITENS ---
function criarItens(pedido) {
    const bloco = criar('section', 'bloco');
    bloco.append(criar('h2', null, 'Itens'));

    const tabela = criar('table', 'tabela-itens');
    const cabecalho = criar('thead');
    const linhaCabecalho = criar('tr');
    ['Produto', 'Qtd.', 'Preço unit.', 'Subtotal'].forEach(t => linhaCabecalho.append(criar('th', null, t)));
    cabecalho.append(linhaCabecalho);

    const corpo = criar('tbody');
    pedido.itens.forEach(item => {
        const tr = criar('tr');
        tr.append(
            celulaItem('Produto', item.nome),
            celulaItem('Qtd.', String(item.quantidade)),
            celulaItem('Preço unit.', formatarPreco(item.precoUnitario)),
            celulaItem('Subtotal', formatarPreco(item.subtotal))
        );
        corpo.append(tr);
    });

    const rodape = criar('tfoot');
    const linhaTotal = criar('tr');
    const rotuloTotal = criar('td', null, 'Total');
    rotuloTotal.colSpan = 3;
    linhaTotal.append(rotuloTotal, criar('td', null, formatarPreco(pedido.total)));
    rodape.append(linhaTotal);

    tabela.append(cabecalho, corpo, rodape);
    bloco.append(tabela, criar('small', 'acao-nota', 'Preços da época da compra.'));
    return bloco;
}

function celulaItem(rotulo, texto) {
    const td = criar('td', null, texto);
    td.dataset.rotulo = rotulo;
    return td;
}

// --- HISTÓRICO ---
function criarHistorico(pedido) {
    const bloco = criar('section', 'bloco');
    bloco.append(criar('h2', null, 'Histórico'));

    if (!pedido.historico || pedido.historico.length === 0) {
        bloco.append(criar('p', 'mensagem', 'Nenhuma mudança de status ainda.'));
        return bloco;
    }

    const lista = criar('ol', 'historico');
    pedido.historico.forEach(h => {
        const item = criar('li');
        const campo = h.campo === 'PAGAMENTO' ? 'Pagamento' : 'Processamento';
        item.append(
            criar('span', 'historico-data', formatarData(h.data)),
            criar('span', 'historico-texto', `${campo}: ${textoStatus(h.de)} → ${textoStatus(h.para)}`),
            // "gateway:mercadopago" = mudança automática, feita pelo aviso do Mercado Pago
            criar('span', 'historico-autor', h.adminEmail === 'gateway:mercadopago'
                ? 'automático (Mercado Pago)'
                : 'por ' + h.adminEmail)
        );
        lista.append(item);
    });
    bloco.append(lista);
    return bloco;
}

montarLayout('pedidos', 'Detalhe do pedido').then(usuario => {
    if (usuario) carregarPedido();
});
