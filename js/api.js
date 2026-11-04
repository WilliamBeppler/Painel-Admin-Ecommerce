// --- CONFIGURAÇÃO ---
const API = 'http://localhost:8080/api';

const LOJA_PAGINAS = 'http://localhost:5500/pages/';

/**
 * Toda chamada à API passa por aqui: sempre com credentials 'include',
 * para o navegador anexar o cookie HttpOnly da sessão.
 */
function chamarApi(caminho, opcoes = {}) {
    const cabecalhos = opcoes.body ? { 'Content-Type': 'application/json' } : {};
    return fetch(API + caminho, { ...opcoes, credentials: 'include', headers: cabecalhos });
}

/** Quem está logado: { id, nome, email, role } ou null. */
async function usuarioAtual() {
    try {
        const resposta = await chamarApi('/usuarios/me');
        return resposta.ok ? await resposta.json() : null;
    } catch (erro) {
        console.error('Não foi possível consultar a sessão:', erro);
        return null;
    }
}

async function sair() {
    try {
        await chamarApi('/usuarios/logout', { method: 'POST' });
    } catch (erro) {
        console.error('Não foi possível avisar o servidor do logout:', erro);
    }
    window.location.replace('login.html');
}

/**
 * Endereço completo de uma imagem para exibir no painel, ou '' se não for confiável.
 * Aceita só https:// ou arquivos servidos pela própria loja (o servidor valida de novo).
 */
function urlDaImagem(caminho) {
    if (!caminho) return '';
    try {
        const url = new URL(caminho.trim(), LOJA_PAGINAS);
        const daLoja = url.origin === new URL(LOJA_PAGINAS).origin;
        return (url.protocol === 'https:' || daLoja) ? url.href : '';
    } catch (erro) {
        return '';
    }
}

const formatoReal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatarPreco(valor) {
    return formatoReal.format(Number(valor));
}

/**
 * Trata as respostas que não deram certo. Devolve a mensagem a exibir.
 * 401 = sessão acabou: volta para o login. 403/400/404: mostra o texto do servidor.
 */
async function lerFalha(resposta) {
    if (resposta.status === 401) {
        window.location.replace('login.html');
        return 'Sessão encerrada. Faça login novamente.';
    }
    const texto = await resposta.text();
    if (resposta.status === 403) {
        return texto || 'Sem permissão para esta ação.';
    }
    return texto || `Erro inesperado (${resposta.status}).`;
}

const formatoData = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
});

function formatarData(texto) {
    if (!texto) return '';
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? texto : formatoData.format(data);
}

const STATUS = {
    AGUARDANDO:     { texto: 'Aguardando',     classe: 'etiqueta-aviso' },
    PAGO:           { texto: 'Pago',           classe: 'etiqueta-sucesso' },
    CANCELADO:      { texto: 'Cancelado',      classe: 'etiqueta-neutra' },
    NAO_PROCESSADO: { texto: 'Não processado', classe: 'etiqueta-alerta' },
    PROCESSADO:     { texto: 'Processado',     classe: 'etiqueta-info' }
};

// PIX e CARTAO_CREDITO: pedidos antigos, de antes do Mercado Pago.
// MERCADO_PAGO: o cliente escolhe na página do Mercado Pago (o webhook da Aula 6 detalha qual foi).
// Depois do pagamento, o webhook troca MERCADO_PAGO pela forma usada de verdade.
const METODOS_PAGAMENTO = {
    PIX: 'PIX',
    CARTAO_CREDITO: 'Cartão de crédito',
    CARTAO_DEBITO: 'Cartão de débito',
    BOLETO: 'Boleto',
    MERCADO_PAGO: 'Mercado Pago'
};

function textoStatus(valor) {
    return (STATUS[valor] && STATUS[valor].texto) || valor;
}

function criarEtiqueta(valor) {
    const etiqueta = document.createElement('span');
    etiqueta.className = 'etiqueta ' + ((STATUS[valor] && STATUS[valor].classe) || 'etiqueta-neutra');
    etiqueta.textContent = textoStatus(valor);
    return etiqueta;
}


function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== undefined && texto !== null) elemento.textContent = texto;
    return elemento;
}

/** Mostra uma mensagem num elemento (sempre como texto). tipo: 'sucesso' | 'erro' | '' */
function mostrarMensagem(elemento, texto, tipo = '') {
    elemento.textContent = texto;
    elemento.className = 'mensagem' + (tipo ? ' mensagem-' + tipo : '');
}
