
import api from "./services.js";

// Os IDs são diferentes em cada banco de dados.
// Por isso, são descobertos pelo nome na API.
export const TIPOS_NOTIFICACAO = {
    CRIAR: "Criar",
    EDITAR: "Editar",
    ADOTAR: "Adotar",
    GERAL: "Geral",
};

// Guarda o ID de cada tipo já encontrado
const cacheIdsTipo = {};

const normalizar = (texto = "") =>
    String(texto).trim().toLowerCase();

// Procura o tipo pelo nome na API
async function buscarTipoPorNome(nomeTipo) {
    const resposta = await api.get("/TipoNotificacao");

    const lista = Array.isArray(resposta.data)
        ? resposta.data
        : [];

    const encontrado = lista.find(
        (item) => normalizar(item.nome) === normalizar(nomeTipo)
    );

    return encontrado?.idTipoNotificacao || encontrado?.id || null;
}

// Devolve o ID do tipo.
// Se ainda não existir, tenta cadastrá-lo automaticamente.
async function obterIdTipo(nomeTipo) {
    if (cacheIdsTipo[nomeTipo]) {
        return cacheIdsTipo[nomeTipo];
    }

    let id = await buscarTipoPorNome(nomeTipo);

    if (!id) {
        try {
            await api.post("/TipoNotificacao", {
                nome: nomeTipo
            });

            id = await buscarTipoPorNome(nomeTipo);

        } catch (error) {
            console.error(
                `Não foi possível cadastrar o tipo "${nomeTipo}":`,
                error.response?.data || error.message
            );
        }
    }

    if (id) {
        cacheIdsTipo[nomeTipo] = id;
    }

    return id;
}

// Registra uma notificação na API
export async function registrarNotificacaoTicket({
    idTicket,
    idUsuario,
    descricao,
    tipo = TIPOS_NOTIFICACAO.GERAL,
}) {
    if (!idTicket || !idUsuario || !descricao?.trim()) {
        console.warn(
            "Dados obrigatórios da notificação não informados.",
            { idTicket, idUsuario, tipo }
        );

        return false;
    }

    try {
        const idTipoNotificacao = await obterIdTipo(tipo);

        if (!idTipoNotificacao) {
            console.warn(
                `Tipo de notificação "${tipo}" não encontrado na API.`
            );

            return false;
        }

        await api.post("/Notificacao", {
            tipoNotificacaoId: idTipoNotificacao,
            idTicket,
            idUsuario,
            descricao: descricao.trim().slice(0, 500),
        });

        console.log("Notificação enviada com sucesso!");

        return true;

    } catch (error) {
        console.error("Erro ao enviar notificação!");
        console.error(
            "Detalhes da API:",
            JSON.stringify(error.response?.data, null, 2)
        );
        console.error("Status HTTP:", error.response?.status);
        console.error("Mensagem:", error.message);

        return false;
    }
}

// Notificação quando o N3 adota um ticket e envia para um N1
export function notificarTicketAtribuido({
    idTicket,
    idUsuarioDestino,
    nomeTicket,
}) {
    return registrarNotificacaoTicket({
        idTicket,
        idUsuario: idUsuarioDestino,
        tipo: TIPOS_NOTIFICACAO.ADOTAR,
        descricao: nomeTicket
            ? `O ticket "${nomeTicket}" foi adotado e enviado para você.`
            : "Um ticket foi adotado e enviado para você.",
    });
}
