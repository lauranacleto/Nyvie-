
import { historicoTicketStyles } from "./historicoTicket";
import { useNavigate, useParams } from "react-router-dom";

import ticketIcon from "../assets/ticket.svg";
import perfisIcon from "../assets/perfilAzul.svg";
import statusIcon from "../assets/status.svg";
import checkIcon from "../assets/check.svg";
import finalIcon from "../assets/keylock.svg";
import yellowTicket from "../assets/yellowTicket.svg";
import departamentoIcon from "../assets/departamento.svg";
import calendarioIcon from "../assets/calendar.svg";
import atualizacaoIcon from "../assets/atualização.svg";
import comentarioIcon from "../assets/chat.svg";
import voltarIcon from "../assets/Group.svg";

import { useState, useEffect } from "react";

import Header from "../components/header/header.jsx";
import Aside from "../components/aside/aside.jsx";
import api from "../../services/services.js";

// Formatar data e horário
function formatarData(valor) {
    if (!valor) return "Não informado";

    const data = new Date(valor);

    if (isNaN(data.getTime())) return "Não informado";

    return data.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Identificar ícone de acordo com o tipo de notificação
function obterIcone(tipo) {
    const nome = tipo?.toLowerCase() || "";

    if (nome.includes("atrib") || nome.includes("adot")) {
        return perfisIcon;
    }

    if (nome.includes("status")) return statusIcon;
    if (nome.includes("conclu")) return checkIcon;
    if (nome.includes("final")) return finalIcon;
    if (nome.includes("depart")) return departamentoIcon;

    if (nome.includes("abert") || nome.includes("criar")) {
        return yellowTicket;
    }

    if (nome.includes("editar") || nome.includes("atual")) {
        return atualizacaoIcon;
    }

    return ticketIcon;
}

// Definir a ordem invertida das etapas do histórico
function obterOrdemNotificacao(tipo) {
    const nome = tipo?.toLowerCase().trim() || "";

    // 1º - Concluir
    if (nome.includes("conclu") || nome.includes("final")) {
        return 1;
    }

    // 2º - Editar
    if (nome.includes("editar") || nome.includes("atual")) {
        return 2;
    }

    // 3º - Adotar/Atribuir
    if (nome.includes("adot") || nome.includes("atrib")) {
        return 3;
    }

    // 4º - Criar
    if (nome.includes("criar") || nome.includes("abert")) {
        return 4;
    }

    // Outros tipos aparecem depois
    return 99;
}

export default function HistoricoTicket() {
    const navigate = useNavigate();
    const { idTicket } = useParams();

    const [ticket, setTicket] = useState(null);
    const [historico, setHistorico] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    // Buscar ticket e notificações
    async function funcGet() {
        try {
            setCarregando(true);
            setErro("");

            // Buscar os dados do ticket e as notificações
            const [respostaTicket, respostaNotificacoes] = await Promise.allSettled([
                api.get(`/Ticket/${idTicket}`),
                api.get("/Notificacao")
            ]);

            let ticketEncontrado = null;

            // Verificar retorno do ticket
            if (respostaTicket.status === "fulfilled") {
                ticketEncontrado = respostaTicket.value.data;
            } else {
                console.error(
                    "Erro ao buscar ticket:",
                    respostaTicket.reason
                );
            }

            // Verificar retorno das notificações
            if (respostaNotificacoes.status === "fulfilled") {
                const notificacoes = respostaNotificacoes.value.data || [];

                // Filtrar somente notificações do ticket selecionado
                const notificacoesFiltradas = notificacoes
                    .filter(notificacao =>
                        String(notificacao.idTicket).toLowerCase() ===
                        String(idTicket).toLowerCase()
                    )
                    .sort((a, b) => {
                        const tipoA = a.tipoNotificacao?.nome || "";
                        const tipoB = b.tipoNotificacao?.nome || "";

                        const ordemA = obterOrdemNotificacao(tipoA);
                        const ordemB = obterOrdemNotificacao(tipoB);

                        // Organizar pela ordem invertida das etapas
                        if (ordemA !== ordemB) {
                            return ordemA - ordemB;
                        }

                        // Dentro da mesma etapa, manter a ordem cronológica
                        return (
                            new Date(a.dataHora).getTime() -
                            new Date(b.dataHora).getTime()
                        );
                    });

                setHistorico(notificacoesFiltradas);

                // Caso a busca do ticket falhe, tentar aproveitar
                // os dados que vieram dentro da notificação
                if (!ticketEncontrado && notificacoesFiltradas.length > 0) {
                    ticketEncontrado =
                        notificacoesFiltradas[0].idTicketNavigation;
                }

            } else {
                console.error(
                    "Erro ao buscar notificações:",
                    respostaNotificacoes.reason
                );

                setErro("Não foi possível carregar as notificações.");
            }

            setTicket(ticketEncontrado);

        } catch (error) {
            console.error("Erro ao carregar histórico:", error);
            setErro("Ocorreu um erro ao carregar o histórico.");

        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        if (idTicket) {
            funcGet();
        } else {
            setErro("ID do ticket não encontrado.");
            setCarregando(false);
        }
    }, [idTicket]);

    // Última notificação registrada pela data real
    const ultimaNotificacao = historico.length > 0
        ? historico.reduce((ultima, atual) => {
            return new Date(atual.dataHora).getTime() >
                new Date(ultima.dataHora).getTime()
                ? atual
                : ultima;
        })
        : null;

    // Informações do ticket
    const nomeTicket = ticket?.nome || "Ticket";
    const numeroTicket = idTicket
        ? String(idTicket).slice(0, 8).toUpperCase()
        : "--------";

    const statusTicket =
        ticket?.idStatusTicketNavigation?.nome || "Não informado";

    const dataCriacao = ticket?.dataHora;

    const ultimaAtualizacao = ultimaNotificacao?.dataHora;

    const nomeDepartamento =
        ticket?.idDepartamentoNavigation?.nome || "Não informado";

    return (
        <>
            <Header />

            <div style={{
                width: "100%",
                minHeight: "100vh",
                backgroundColor: "#F5FAFE"
            }}>
                <div style={historicoTicketStyles.flexContainer}>
                    <Aside />

                    <div style={historicoTicketStyles.container}>

                        {/* Título */}
                        <div style={historicoTicketStyles.title}>

                            <img
                                src={voltarIcon}
                                alt="Voltar"
                                onClick={() => navigate(-1)}
                                style={{
                                    width: 25,
                                    height: 25,
                                    marginRight: 10,
                                    cursor: "pointer",
                                    display: "none"
                                }}
                            />

                            <span style={{
                                fontSize: "28px",
                                fontWeight: "bold",
                                color: "#1C4691"
                            }}>
                                Histórico do Ticket
                            </span>

                        </div>

                        {/* Área superior */}
                        <div style={historicoTicketStyles.areaSuperior}>

                            <div style={historicoTicketStyles.caixaCima}>

                                <div style={{
                                    display: "flex",
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "12px"
                                }}>

                                    <img
                                        src={ticketIcon}
                                        alt="Ticket"
                                        style={{
                                            width: "60px",
                                            height: "60px"
                                        }}
                                    />

                                    <div style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 3
                                    }}>
                                        <span style={{
                                            fontSize: "35px",
                                            fontWeight: "bold",
                                            color: "#1C4691"
                                        }}>
                                            #{numeroTicket}
                                        </span>

                                        <span style={{
                                            fontSize: 12,
                                            color: "#4B71B4",
                                            fontWeight: 600
                                        }}>
                                            {nomeTicket}
                                        </span>
                                    </div>

                                </div>

                                <span style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    minWidth: "133px",
                                    height: "38px",
                                    padding: "0 10px",
                                    borderRadius: "8px",
                                    backgroundColor:
                                        statusTicket === "Não informado"
                                            ? "#64748B"
                                            : "#026C60",
                                    border: "1px solid #476C64",
                                    color: "#FFFFFF",
                                    fontSize: "15px",
                                    fontWeight: "bold"
                                }}>
                                    {statusTicket}
                                </span>

                            </div>

                        </div>

                        {/* Área inferior */}
                        <div style={historicoTicketStyles.areaInferior}>

                            {/* Histórico */}
                            <div style={historicoTicketStyles.caixaBaixo}>

                                <div style={historicoTicketStyles.espaco}>

                                    {carregando ? (

                                        <p style={{
                                            color: "#1C4691",
                                            fontWeight: "bold",
                                            textAlign: "center",
                                            padding: 20
                                        }}>
                                            Carregando histórico...
                                        </p>

                                    ) : erro ? (

                                        <p style={{
                                            color: "#AF0025",
                                            fontWeight: "bold",
                                            textAlign: "center",
                                            padding: 20
                                        }}>
                                            {erro}
                                        </p>

                                    ) : historico.length === 0 ? (

                                        <p style={{
                                            color: "#1C4691",
                                            fontWeight: "bold",
                                            textAlign: "center",
                                            padding: 20
                                        }}>
                                            Nenhuma interação registrada para este ticket.
                                        </p>

                                    ) : (

                                        historico.map((item, index) => {

                                            const tipo =
                                                item.tipoNotificacao?.nome ||
                                                "Atualização";

                                            const usuario =
                                                item.idUsuarioNavigation?.nome ||
                                                "Usuário não identificado";

                                            let descricao = item.descricao || "Sem descrição.";

                                            if (tipo.toLowerCase().includes("adot")) {
                                                descricao = `O ticket "${ticket?.nome || "Sem título"}" foi adotado e enviado para ${usuario}.`;
                                            }

                                            return (
                                                <div
                                                    key={item.idNotificacao || index}
                                                    style={historicoTicketStyles.linhaHistorico}
                                                >

                                                    {/* Card da notificação */}
                                                    <div style={historicoTicketStyles.cardTicket}>

                                                        <img
                                                            src={obterIcone(tipo)}
                                                            alt=""
                                                            style={{
                                                                width: "42px",
                                                                height: "42px",
                                                                objectFit: "contain"
                                                            }}
                                                        />

                                                        <div style={{
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: "5px",
                                                            minWidth: 0
                                                        }}>

                                                            <span style={{
                                                                fontSize: "18px",
                                                                fontWeight: "bold",
                                                                color: "#1C4691",
                                                                display: "flex"
                                                            }}>
                                                                {tipo}
                                                            </span>

                                                            <span style={{
                                                                fontSize: "12px",
                                                                fontWeight: "bold",
                                                                color: "#1C4691",
                                                                overflowWrap: "anywhere"
                                                            }}>
                                                                {descricao}
                                                            </span>

                                                        </div>

                                                    </div>


                                                    {/* Caixa do usuário */}
                                                    <div style={historicoTicketStyles.cardUsuario}>

                                                        <div style={{
                                                            width: "52px",
                                                            height: "52px",
                                                            borderRadius: "50%",
                                                            backgroundColor: "#d0eaff",
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                            flexShrink: 0
                                                        }}>

                                                            <img
                                                                src={perfisIcon}
                                                                alt=""
                                                                style={{
                                                                    width: 32,
                                                                    height: 32,
                                                                    objectFit: "contain"
                                                                }}
                                                            />

                                                        </div>

                                                        <div style={{
                                                            display: "flex",
                                                            flexDirection: "column",
                                                            gap: "7px",
                                                            minWidth: 0,
                                                            flex: 1
                                                        }}>

                                                            <span style={{
                                                                fontSize: "16px",
                                                                fontWeight: "bold",
                                                                color: "#1C4691",
                                                                overflowWrap: "anywhere"
                                                            }}>
                                                                {usuario}
                                                            </span>

                                                            <span style={{
                                                                fontSize: "12px",
                                                                color: "#1C4691",
                                                                fontWeight: "bold",
                                                                overflowWrap: "anywhere"
                                                            }}>
                                                                {formatarData(item.dataHora)}
                                                            </span>

                                                        </div>

                                                    </div>

                                                </div>
                                            );
                                        })

                                    )}

                                </div>

                            </div>

                            {/* Detalhes do ticket */}
                            <div style={historicoTicketStyles.caixaDetalhes}>

                                <span style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#1C4691",
                                    paddingBottom: "12px",
                                    borderBottom: "1px solid #D6E8FA",
                                    width: "100%"
                                }}>
                                    Detalhes do Ticket
                                </span>

                                <div style={historicoTicketStyles.dados}>

                                    {/* Data de criação */}
                                    <div style={historicoTicketStyles.linhaData}>

                                        <img
                                            src={calendarioIcon}
                                            alt="Calendário"
                                            style={{
                                                width: "35px",
                                                height: "35px",
                                                objectFit: "contain"
                                            }}
                                        />

                                        <div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "2px",
                                            minWidth: 0
                                        }}>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#4B71B4"
                                            }}>
                                                Data de criação
                                            </span>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#1C4691",
                                                overflowWrap: "anywhere"
                                            }}>
                                                {formatarData(dataCriacao)}
                                            </span>

                                        </div>

                                    </div>

                                    {/* Última atualização */}
                                    <div style={historicoTicketStyles.linhaAtualizacao}>

                                        <img
                                            src={atualizacaoIcon}
                                            alt="Atualização"
                                            style={{
                                                width: "35px",
                                                height: "35px",
                                                objectFit: "contain"
                                            }}
                                        />

                                        <div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "2px",
                                            minWidth: 0
                                        }}>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#4B71B4"
                                            }}>
                                                Última atualização
                                            </span>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#1C4691",
                                                overflowWrap: "anywhere"
                                            }}>
                                                {formatarData(ultimaAtualizacao)}
                                            </span>

                                        </div>

                                    </div>

                                    {/* Departamento */}
                                    <div style={historicoTicketStyles.linhaDepartamento}>

                                        <img
                                            src={departamentoIcon}
                                            alt="Departamento"
                                            style={{
                                                width: "35px",
                                                height: "35px",
                                                objectFit: "contain"
                                            }}
                                        />

                                        <div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "2px",
                                            minWidth: 0
                                        }}>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#4B71B4"
                                            }}>
                                                Departamento
                                            </span>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#1C4691",
                                                overflowWrap: "anywhere"
                                            }}>
                                                {nomeDepartamento}
                                            </span>

                                        </div>

                                    </div>

                                    {/* Interações */}
                                    <div style={historicoTicketStyles.linhaComentario}>

                                        <img
                                            src={comentarioIcon}
                                            alt="Comentários"
                                            style={{
                                                width: "35px",
                                                height: "35px",
                                                objectFit: "contain"
                                            }}
                                        />

                                        <div style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "2px",
                                            minWidth: 0
                                        }}>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#4B71B4"
                                            }}>
                                                Interações
                                            </span>

                                            <span style={{
                                                fontSize: "15px",
                                                fontWeight: "bold",
                                                color: "#1C4691"
                                            }}>
                                                {historico.length}
                                            </span>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>
                </div>
            </div>
        </>
    );
}