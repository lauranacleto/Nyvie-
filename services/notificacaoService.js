
import api from "./services.js";

// ID do TipoNotificacao que aparece no seu Swagger
export const TIPO_NOTIFICACAO_ID =
    "725c76da-4e1b-4f8a-8d7f-6f994fb4489a";

// Função responsável por enviar a notificação para a API
export async function registrarNotificacaoTicket({
    idTicket,
    idUsuario,
    descricao,
}) {
    if (!idTicket || !idUsuario || !descricao?.trim()) {
        console.warn("Dados obrigatórios da notificação não informados.");
        return false;
    }

    try {
        await api.post("/Notificacao", {
            tipoNotificacaoId: TIPO_NOTIFICACAO_ID,
            idTicket,
            idUsuario,
            descricao: descricao.trim(),
        });

        console.log("Notificação enviada com sucesso!");
        return true;

    } catch (error) {
        console.error(
            "Erro ao enviar notificação:",
            error.response?.data || error.message
        );

        return false;
    }
}

// Notificação quando um ticket é enviado para um N1
export function notificarTicketAtribuido({
    idTicket,
    idUsuarioDestino,
    nomeTicket,
}) {
    return registrarNotificacaoTicket({
        idTicket,
        idUsuario: idUsuarioDestino,
        descricao: nomeTicket
            ? `O ticket "${nomeTicket}" foi enviado para você.`
            : "Um ticket foi enviado para você.",
    });
}
