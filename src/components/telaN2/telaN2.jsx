import Aside from "../aside/aside";
import Header from "../header/header";
import { TelaN2Styles } from "./telaN2Styles";

import {
    CalendarDays,
    TriangleAlert,
    UserRound,
    ChevronDown
} from "lucide-react";

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useContext } from "react";
import { UsuarioContext } from "../../context/UsuarioContext";

import icone from "../../assets/group.svg";
import iconTicket from "../../assets/ticket.svg";
import iconTicketDS from "../../assets/check.svg";
import iconTicketTFS from "../../assets/danger.svg";
import iconTicketTR from "../../assets/yellowTicket.svg";

import profileAzul from "../../assets/perfilAzul.svg";
import wifiIcon from "../../assets/wifi.svg";
import ferramenta from "../../assets/ferramenta.svg";

import api from "../../../services/services";

import HistoricoRecorrentes from "../../historicoRecorrentes/HistoricoRecorrentes";
import { jwtDecode } from "jwt-decode";

const corPrioridade = (nome = "") => {
    const p = nome.toLowerCase();
    if (p.includes("baix") || p.includes("p1")) return "#026C60";
    if (p.includes("méd") || p.includes("med") || p.includes("p2")) return "#C46B02";
    if (p.includes("alt") || p.includes("p3")) return "#C9A801";
    if (p.includes("crít") || p.includes("crit") || p.includes("p4")) return "#AF0025";
    return "#8A94A6";
};

const corStatus = (nome = "") => {
    const s = nome.toLowerCase();
    if (s.includes("conclu")) return "#026C60";
    if (s.includes("andamento")) return "#C9A801";
    if (s.includes("adoção") || s.includes("adocao")) return "#F29900";
    if (s.includes("pendente")) return "#AF0025";
    return "#8A94A6";
};

export default function TelaN2() {

    const navigate = useNavigate();

    const [periodo, setPeriodo] = useState("7");
    const [prioridade, setPrioridade] = useState("");
    const [atendente, setAtendente] = useState("");

    const [abaSelecionada, setAbaSelecionada] = useState("Todos");

    const [dadosTickets, setDadosTickets] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const [mostrarHistorico, setMostrarHistorico] = useState(false);

    const { token } = useContext(UsuarioContext);

    const usuarioNome = token ? jwtDecode(token) : null;

    console.log("Dados do usuário:", usuarioNome);

    const getTickets = async () => {
        try {
            setCarregando(true);
            setErro("");

            const response = await api.get("/Ticket");

            setDadosTickets(
                Array.isArray(response.data) ? response.data : []
            );

        } catch (error) {
            console.error("Erro ao buscar tickets:", error);
            setErro("Não foi possível carregar os tickets.");
        } finally {
            setCarregando(false);
        }
    };

    useEffect(() => {
        getTickets();
    }, []);

    const obterPrioridade = (ticket) => {
        const prioridade =
            ticket.idPrioridadeNavigation?.nome ??
            ticket.prioridade?.nome ??
            ticket.nomePrioridade ??
            ticket.prioridade ??
            "";

        return typeof prioridade === "object"
            ? prioridade.nome || ""
            : String(prioridade);
    };

    const normalizarPrioridade = (valor = "") => {
        const p = valor.toLowerCase().trim();
        if (p.includes("baix") || p.includes("p1")) return "baixa";
        if (p.includes("méd") || p.includes("med") || p.includes("p2")) return "média";
        if (p.includes("alt") || p.includes("p3")) return "alta";
        if (p.includes("crít") || p.includes("crit") || p.includes("p4")) return "crítica";
        return p;
    };

    const obterAtendente = (ticket) => {
        return (
            ticket.idUsuarioNavigation?.nome ||
            ticket.idUsuarioNavigation?.nomeCompleto ||
            ticket.usuario?.nome ||
            ticket.nomeUsuario ||
            ""
        );
    };

    const obterStatus = (ticket) => {
        const status =
            ticket.idStatusTicketNavigation?.nome ??
            ticket.statusTicket?.nome ??
            ticket.status?.nome ??
            ticket.nomeStatus ??
            ticket.status ??
            "";

        return typeof status === "object"
            ? status.nome || ""
            : String(status);
    };

    const estaNoPeriodo = (ticket) => {
        if (!ticket.dataHora) return false;

        const dataTicket = new Date(ticket.dataHora);
        if (isNaN(dataTicket.getTime())) return false;

        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() - Number(periodo));

        return dataTicket >= dataLimite && dataTicket <= new Date();
    };

    const calcularSLA = (ticket) => {
        const tipo = normalizarPrioridade(obterPrioridade(ticket));

        let horas = null;

        if (tipo === "baixa") {
            horas = 72;
        } else if (tipo === "média") {
            horas = 48;
        } else if (tipo === "alta") {
            horas = 24;
        } else if (tipo === "crítica") {
            horas = 4;
        }

        if (!horas || !ticket.dataHora) return null;

        const abertura = new Date(ticket.dataHora).getTime();
        if (isNaN(abertura)) return null;

        const limite = abertura + horas * 60 * 60 * 1000;

        return {
            vencido: Date.now() >= limite,
            limite
        };
    };

    const identificarRecorrentes = (tickets) => {
        const contagem = {};

        tickets.forEach((ticket) => {
            const descricao = (
                ticket.descricao ||
                ticket.descricaoTicket ||
                ticket.nome ||
                ""
            ).trim().toLowerCase();

            if (descricao) {
                contagem[descricao] = (contagem[descricao] || 0) + 1;
            }
        });

        return tickets.filter((ticket) => {
            const descricao = (
                ticket.descricao ||
                ticket.descricaoTicket ||
                ticket.nome ||
                ""
            ).trim().toLowerCase();

            return descricao && contagem[descricao] > 1;
        });
    };

    const formatarNumeroTicket = (ticket, index) => {
        if (ticket.numeroTicket) {
            return `#${String(ticket.numeroTicket).padStart(4, "0")}`;
        }
        return `#${String(index + 1).padStart(4, "0")}`;
    };

    const formatarTempoAberto = (data) => {
        if (!data) return "Não informado";

        const abertura = new Date(data).getTime();
        if (isNaN(abertura)) return "Não informado";

        const diferenca = Math.max(0, Date.now() - abertura);

        const horas = Math.floor(diferenca / 3600000);
        const minutos = Math.floor((diferenca % 3600000) / 60000);
        const segundos = Math.floor((diferenca % 60000) / 1000);

        if (horas > 0) {
            return `Aberto há ${horas}h${String(minutos).padStart(2, "0")}m`;
        }

        return `Aberto há ${minutos}m${String(segundos).padStart(2, "0")}s`;
    };

    const formatarPrazo = (ticket) => {
        const sla = calcularSLA(ticket);
        if (!sla) return "Não informado";
        return new Date(sla.limite).toLocaleDateString("pt-BR");
    };

    const obterDescricao = (ticket) => {
        return (
            ticket.descricao ||
            ticket.descricaoTicket ||
            ticket.nome ||
            "Sem descrição"
        );
    };

    const atendentes = [
        ...new Set(
            dadosTickets
                .map((ticket) => obterAtendente(ticket))
                .filter(Boolean)
        )
    ];

    const ticketsFiltrados = dadosTickets.filter((ticket) => {
        const periodoValido = estaNoPeriodo(ticket);

        const prioridadeValida =
            !prioridade ||
            normalizarPrioridade(obterPrioridade(ticket)) === normalizarPrioridade(prioridade);

        const atendenteValido =
            !atendente ||
            obterAtendente(ticket) === atendente;

        return periodoValido && prioridadeValida && atendenteValido;
    });

    const ticketsRecorrentes = identificarRecorrentes(ticketsFiltrados);

    const ticketsNaoAtribuidos = ticketsFiltrados.filter((ticket) => {
        const status = obterStatus(ticket).trim().toLowerCase();
        return status.includes("pendente");
    });

    const ticketsRecentes = ticketsFiltrados.filter((ticket) => {
        if (!ticket.dataHora) return false;
        const data = new Date(ticket.dataHora);
        const diferenca = Date.now() - data.getTime();
        return diferenca >= 0 && diferenca <= 7 * 24 * 60 * 60 * 1000;
    });

    const ticketsExibidos =
        abaSelecionada === "Recentes"
            ? ticketsRecentes
            : abaSelecionada === "Não Atribuídos"
                ? ticketsNaoAtribuidos
                : ticketsFiltrados;

    const totalTickets = ticketsFiltrados.length;

    const ticketsComSLA = ticketsFiltrados.filter((ticket) => {
        return calcularSLA(ticket) !== null;
    });

    const dentroSLA = ticketsComSLA.filter((ticket) => {
        return !calcularSLA(ticket).vencido;
    }).length;

    const foraSLA = ticketsComSLA.filter((ticket) => {
        return calcularSLA(ticket).vencido;
    }).length;

    const porcentagemSLA = ticketsComSLA.length > 0
        ? Math.round((dentroSLA / ticketsComSLA.length) * 100)
        : 0;

    const totalRecorrentes = ticketsRecorrentes.length;

    if (mostrarHistorico) {
        return <HistoricoRecorrentes />;
    }

    return (
        <div style={{
            display: "flex",
            minHeight: "100vh",
            width: "100%"
        }}>
            <Aside />

            <div style={TelaN2Styles.flexgrid}>
                <div style={{
                    flex: 1,
                    boxSizing: "border-box"
                }}>
                    <Header />

                    <div style={TelaN2Styles.containerFundo}>

                        {/* CABEÇALHO */}
                        <div style={TelaN2Styles.container}>
                            <div style={TelaN2Styles.banner}>
                                <div style={TelaN2Styles.group}>
                                    <div style={TelaN2Styles.iconBox}>
                                        <img
                                            src={icone}
                                            style={TelaN2Styles.imgG}
                                            alt="Grupo"
                                        />
                                    </div>

                                    <div style={TelaN2Styles.cText}>
                                        <h2 style={TelaN2Styles.saudacao}>
                                            Olá, {
                                                usuarioNome?.nome ||
                                                usuarioNome?.Nome ||
                                                usuarioNome?.name ||
                                                "Usuário"
                                            }!
                                        </h2>

                                        <p style={TelaN2Styles.text}>
                                            Acompanhamento da Equipe
                                        </p>
                                    </div>
                                </div>

                                {/* FILTROS */}
                                <div style={TelaN2Styles.filtros}>
                                    <div style={TelaN2Styles.filtro}>
                                        <CalendarDays size={20} />

                                        <div style={TelaN2Styles.filtroTexto}>
                                            <span>Período</span>
                                            <strong>Últimos {periodo} dias</strong>
                                        </div>

                                        <select
                                            style={TelaN2Styles.select}
                                            value={periodo}
                                            onChange={(e) => setPeriodo(e.target.value)}
                                        >
                                            <option value="7">Últimos 7 dias</option>
                                            <option value="15">Últimos 15 dias</option>
                                            <option value="30">Últimos 30 dias</option>
                                            <option value="90">Últimos 90 dias</option>
                                        </select>

                                        <ChevronDown size={16} />
                                    </div>

                                    <div style={TelaN2Styles.filtro}>
                                        <TriangleAlert size={20} />

                                        <div style={TelaN2Styles.filtroTexto}>
                                            <span>Prioridade</span>
                                            <strong>{prioridade || "Todas"}</strong>
                                        </div>

                                        <select
                                            style={TelaN2Styles.select}
                                            value={prioridade}
                                            onChange={(e) => setPrioridade(e.target.value)}
                                        >
                                            <option value="">Todas</option>
                                            <option value="Alta">Alta</option>
                                            <option value="Média">Média</option>
                                            <option value="Baixa">Baixa</option>
                                            <option value="Crítica">Crítica</option>
                                        </select>

                                        <ChevronDown size={16} />
                                    </div>

                                    <div style={TelaN2Styles.filtro}>
                                        <UserRound size={20} />

                                        <div style={TelaN2Styles.filtroTexto}>
                                            <span>Atendente</span>
                                            <strong>{atendente || "Todos"}</strong>
                                        </div>

                                        <select
                                            style={TelaN2Styles.select}
                                            value={atendente}
                                            onChange={(e) => setAtendente(e.target.value)}
                                        >
                                            <option value="">Todos</option>

                                            {atendentes.map((nome) => (
                                                <option key={nome} value={nome}>
                                                    {nome}
                                                </option>
                                            ))}
                                        </select>

                                        <ChevronDown size={16} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* INDICADORES */}
                        <div style={TelaN2Styles.dados}>
                            <section style={TelaN2Styles.dadosTt}>
                                <div style={{ display: "flex", height: "100%" }}>
                                    <div style={{ backgroundColor: "#0A3882", width: "6px" }} />
                                    <div style={TelaN2Styles.cardContent}>
                                        <div style={TelaN2Styles.cardMain}>
                                            <div style={TelaN2Styles.cardIcon}>
                                                <img src={iconTicket} alt="Ticket" width={80} height={80} />
                                            </div>
                                            <div style={TelaN2Styles.cardInfo}>
                                                <p style={TelaN2Styles.cardTitle}>TOTAL DE TICKETS</p>
                                                <h3 style={TelaN2Styles.cardValueT}>{totalTickets}</h3>
                                            </div>
                                        </div>
                                        <div style={TelaN2Styles.cardTrend}>
                                            <p style={TelaN2Styles.cardTrendText}>Volume registrado no período</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section style={TelaN2Styles.dadosDSla}>
                                <div style={{ display: "flex", height: "100%" }}>
                                    <div style={{ backgroundColor: "#026C60", width: "6px" }} />
                                    <div style={TelaN2Styles.cardContent}>
                                        <div style={TelaN2Styles.cardMain}>
                                            <div style={TelaN2Styles.cardIcon}>
                                                <img src={iconTicketDS} alt="Dentro do SLA" width={80} height={80} />
                                            </div>
                                            <div style={TelaN2Styles.cardInfo}>
                                                <p style={TelaN2Styles.cardTitle}>DENTRO DO SLA</p>
                                                <h3 style={TelaN2Styles.cardValueD}>{porcentagemSLA}%</h3>
                                            </div>
                                        </div>
                                        <div style={TelaN2Styles.cardTrend}>
                                            <p style={TelaN2Styles.cardTrendText}> Cumprimento dos prazos acordados</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section style={TelaN2Styles.dadosFSla}>
                                <div style={{ display: "flex", height: "100%" }}>
                                    <div style={{ backgroundColor: "#AF0025", width: "6px" }} />
                                    <div style={TelaN2Styles.cardContent}>
                                        <div style={TelaN2Styles.cardMain}>
                                            <div style={TelaN2Styles.cardIcon}>
                                                <img src={iconTicketTFS} alt="Fora do SLA" width={75} height={75} />
                                            </div>
                                            <div style={TelaN2Styles.cardInfo}>
                                                <p style={TelaN2Styles.cardTitle}>FORA DO SLA</p>
                                                <h3 style={TelaN2Styles.cardValueF}>{foraSLA}</h3>
                                            </div>
                                        </div>
                                        <div style={TelaN2Styles.cardTrend}>
                                            <p style={TelaN2Styles.cardTrendText}>Prazos de atendimento excedidos</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section style={TelaN2Styles.dadosTR}>
                                <div style={{ display: "flex", height: "100%" }}>
                                    <div style={{ backgroundColor: "#C9A801", width: "6px" }} />
                                    <div style={TelaN2Styles.cardContent}>
                                        <div style={TelaN2Styles.cardMain}>
                                            <div style={TelaN2Styles.cardIcon}>
                                                <img src={iconTicketTR} alt="Recorrentes" width={80} height={80} />
                                            </div>
                                            <div style={TelaN2Styles.cardInfo}>
                                                <p style={TelaN2Styles.cardTitle}>RECORRENTES</p>
                                                <h3 style={TelaN2Styles.cardValueR}>{totalRecorrentes}</h3>
                                            </div>
                                        </div>
                                        <div style={TelaN2Styles.cardTrend}>
                                            <p style={TelaN2Styles.cardTrendText}>Ocorrências identificadas repetidamente</p>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>

                        {/* BOTÕES DE ABAS */}
                        <div style={TelaN2Styles.buttonsContainer}>
                            <div style={TelaN2Styles.buttons}>
                                <button
                                    type="button"
                                    style={{
                                        ...TelaN2Styles.todos,
                                        ...(abaSelecionada === "Todos" ? TelaN2Styles.botaoAtivo : {})
                                    }}
                                    onClick={() => setAbaSelecionada("Todos")}
                                >
                                    Todos
                                </button>

                                <button
                                    type="button"
                                    style={{
                                        ...TelaN2Styles.recentes,
                                        ...(abaSelecionada === "Recentes" ? TelaN2Styles.botaoAtivo : {})
                                    }}
                                    onClick={() => setAbaSelecionada("Recentes")}
                                >
                                    Recentes
                                </button>

                                <button
                                    type="button"
                                    style={{
                                        ...TelaN2Styles.recorrentes,
                                        ...(abaSelecionada === "Recorrentes" ? TelaN2Styles.botaoAtivo : {})
                                    }}
                                    onClick={() => setAbaSelecionada("Recorrentes")}
                                >
                                    Recorrentes
                                </button>

                                <button
                                    type="button"
                                    style={{
                                        ...TelaN2Styles.naoAtribuidos,
                                        ...(abaSelecionada === "Não Atribuídos" ? TelaN2Styles.botaoAtivo : {})
                                    }}
                                    onClick={() => setAbaSelecionada("Não Atribuídos")}
                                >
                                    Não Atribuídos
                                </button>
                            </div>
                        </div>

                        {/* CARDS DE CATEGORIAS NA ABA RECORRENTES */}
                        {abaSelecionada === "Recorrentes" && (
                            <div style={TelaN2Styles.recorentesFiltro}>
                                <div
                                    style={TelaN2Styles.cardCadastroAcesso}
                                    onClick={() => setMostrarHistorico(true)}
                                >
                                    <div style={TelaN2Styles.pTickets}>
                                        <img src={profileAzul} alt="Cadastro" style={TelaN2Styles.iconProfile}  />
                                        <div style={TelaN2Styles.cardTexto}>
                                            <h3 style={TelaN2Styles.tituloTProfile}>Cadastro e acesso</h3>
                                            <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
                                                Recuperação de senha, acesso ao portal, atualização de dados e novos cadastros.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div
                                    style={TelaN2Styles.cardInternetConexao}
                                    onClick={() => setMostrarHistorico(true)}
                                >
                                    <div style={TelaN2Styles.pTickets}>
                                        <img src={wifiIcon} alt="Internet" style={TelaN2Styles.iconWifi} />
                                        <div style={TelaN2Styles.cardTexto}>
                                            <h3 style={TelaN2Styles.tituloTProfile}>Internet e conexão</h3>
                                            <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
                                                Problemas de rede, instabilidade de conexão e falhas de acesso à internet.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div
                                    style={TelaN2Styles.cardSegurancaBloqueios}
                                    onClick={() => setMostrarHistorico(true)}
                                >
                                    <div style={TelaN2Styles.pTickets}>
                                        <img src={ferramenta} alt="Segurança" style={TelaN2Styles.iconFerramenta} />
                                        <div style={TelaN2Styles.cardTexto}>
                                            <h3 style={TelaN2Styles.tituloTProfile}>Segurança e bloqueios</h3>
                                            <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
                                                Falhas em equipamentos, configuração de aparelhos, instalação e manutenção.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TABELA (OCULTA NA ABA RECORRENTES) */}
                        {abaSelecionada !== "Recorrentes" && (
                            <div style={TelaN2Styles.tableContainer}>
                                {erro && (
                                    <p style={{ color: "#AF0025", padding: "16px" }}>
                                        {erro}
                                    </p>
                                )}

                                {carregando ? (
                                    <p style={{ padding: "16px", margin: 0 }}>
                                        Carregando tickets...
                                    </p>
                                ) : ticketsExibidos.length === 0 ? (
                                    <p style={{ padding: "16px", margin: 0, color: "#64748B" }}>
                                        Nenhum ticket encontrado.
                                    </p>
                                ) : (
                                    <table style={TelaN2Styles.table}>
                                        <thead>
                                            <tr>
                                                <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colTicket }}>
                                                    Nº do Ticket
                                                </th>
                                                <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colDescricao, textAlign: "left", paddingLeft: "12px" }}>
                                                    Descrição
                                                </th>
                                                <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colHorario }}>
                                                    Horário
                                                </th>
                                                {abaSelecionada !== "Não Atribuídos" && (
                                                    <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colPrioridade }}>
                                                        Prioridade
                                                    </th>
                                                )}
                                                <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colPrazo }}>
                                                    {abaSelecionada === "Não Atribuídos" ? "Prazo:" : "Prazo"}
                                                </th>
                                                <th style={{ ...TelaN2Styles.titulos, ...TelaN2Styles.colStatus }}>
                                                    {abaSelecionada === "Não Atribuídos" ? "Status:" : "Status"}
                                                </th>
                                                <th style={{ ...TelaN2Styles.titulos, width: "5%" }}>
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {ticketsExibidos.map((ticket, index) => {
                                                const nomePrioridade = obterPrioridade(ticket) || "Não informado";
                                                const nomeStatus = obterStatus(ticket) || "Não informado";
                                                const indexReal = dadosTickets.findIndex(
                                                    (t) => t.idTicket === ticket.idTicket
                                                );

                                                return (
                                                    <tr key={ticket.idTicket || index} style={TelaN2Styles.linhas}>
                                                        <td style={TelaN2Styles.id}>
                                                            {formatarNumeroTicket(
                                                                ticket,
                                                                indexReal >= 0 ? indexReal : index
                                                            )}
                                                        </td>

                                                        <td style={{ padding: "12px", textAlign: "left" }}>
                                                            {obterDescricao(ticket)}
                                                        </td>

                                                        <td style={{ padding: "12px", textAlign: "center" }}>
                                                            {formatarTempoAberto(ticket.dataHora)}
                                                        </td>

                                                        {abaSelecionada !== "Não Atribuídos" && (
                                                            <td style={TelaN2Styles.prioridade}>
                                                                <span style={{
                                                                    display: "inline-block",
                                                                    backgroundColor: corPrioridade(nomePrioridade),
                                                                    color: "#FFFFFF",
                                                                    padding: "5px 22px",
                                                                    borderRadius: "12px",
                                                                    fontSize: "13px",
                                                                    fontWeight: "600",
                                                                    minWidth: "70px"
                                                                }}>
                                                                    {nomePrioridade}
                                                                </span>
                                                            </td>
                                                        )}

                                                        <td style={{ padding: "12px", textAlign: "center" }}>
                                                            {formatarPrazo(ticket)}
                                                        </td>

                                                        <td style={TelaN2Styles.prioridade}>
                                                            <span style={{
                                                                display: "inline-block",
                                                                backgroundColor: corStatus(nomeStatus),
                                                                color: "#FFFFFF",
                                                                padding: "5px 22px",
                                                                borderRadius: "12px",
                                                                fontSize: "13px",
                                                                fontWeight: "600",
                                                                minWidth: "95px"
                                                            }}>
                                                                {nomeStatus.toLowerCase() === "pendente"
                                                                    ? "Não Atribuído"
                                                                    : nomeStatus}
                                                            </span>
                                                        </td>

                                                        <td style={{ textAlign: "center" }}>
                                                            <button
                                                                type="button"
                                                                onClick={() => navigate(`/detalhes/${ticket.idTicket}`)}
                                                                style={{
                                                                    border: "none",
                                                                    background: "transparent",
                                                                    cursor: "pointer",
                                                                    color: "#233D6A",
                                                                    fontSize: "22px",
                                                                    fontWeight: "bold"
                                                                }}
                                                                title="Ver detalhes"
                                                            >
                                                                ›
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}