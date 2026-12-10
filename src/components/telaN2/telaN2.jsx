
import Aside from "../aside/aside";
import Header from "../header/header";
import { TelaN2Styles } from "./telaN2Styles";

import {
    CalendarDays,
    TriangleAlert,
    UserRound,
    ChevronDown
} from "lucide-react";

import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { UsuarioContext } from "../../context/UsuarioContext";
import { gerarResumo } from "../../../services/IAServices";
import { jwtDecode } from "jwt-decode";

import icone from "../../assets/group.svg";
import iconTicket from "../../assets/ticket.svg";
import iconTicketDS from "../../assets/check.svg";
import iconTicketTFS from "../../assets/danger.svg";
import iconTicketTR from "../../assets/yellowTicket.svg";

import api from "../../../services/services";

const corPrioridade = (nome = "") => {
    const p = nome.toLowerCase();

    if (p.includes("baix") || p.includes("p1")) return "#026C60";
    if (p.includes("méd") || p.includes("med") || p.includes("p2")) return "#C46B02";
    if (p.includes("alt") || p.includes("p3")) return "#C9A801";
    if (p.includes("crít") || p.includes("crit") || p.includes("p4")) return "#AF0025";

    return "#8A94A6";
};


const corStatus = (nome = "") => {
    const s = nome.toLowerCase().trim();

    if (s.includes("conclu")) return "#026C60";
    if (s.includes("andamento")) return "#C9A801";
    if (s.includes("adoção") || s.includes("adocao")) return "#C46B02";

    if (
        s.includes("pendente") ||
        s.includes("não atribuído") ||
        s.includes("nao atribuido")
    ) {
        return "#AF0025";
    }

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

    const [ticketsRecorrentes, setTicketsRecorrentes] = useState([]);
    const [carregandoRecorrentes, setCarregandoRecorrentes] = useState(false);

    const { token } = useContext(UsuarioContext);
    const usuarioNome = token ? jwtDecode(token) : null;

    // BUSCAR TICKETS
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

    // OBTER PRIORIDADE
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

    // NORMALIZAR PRIORIDADE
    const normalizarPrioridade = (valor = "") => {
        const p = String(valor)
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        if (p.includes("baix") || p.includes("p1")) return "baixa";
        if (p.includes("med") || p.includes("p2")) return "media";
        if (p.includes("alt") || p.includes("p3")) return "alta";
        if (p.includes("crit") || p.includes("p4")) return "critica";

        return p;
    };

    // OBTER ATENDENTE
    const obterAtendente = (ticket) => {
        return (
            ticket.idUsuarioNavigation?.nome ||
            ticket.idUsuarioNavigation?.nomeCompleto ||
            ticket.usuario?.nome ||
            ticket.nomeUsuario ||
            ""
        );
    };

    // OBTER STATUS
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

    // NORMALIZAR STATUS
    const normalizarStatus = (valor = "") => {
        return String(valor)
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
    };

    // VERIFICAR PERÍODO
    const estaNoPeriodo = (ticket) => {
        if (!ticket.dataHora) return false;

        const dataTicket = new Date(ticket.dataHora);

        if (isNaN(dataTicket.getTime())) return false;

        const agora = new Date();

        if (periodo === "hoje") {
            const inicioHoje = new Date();
            inicioHoje.setHours(0, 0, 0, 0);

            const fimHoje = new Date();
            fimHoje.setHours(23, 59, 59, 999);

            return dataTicket >= inicioHoje && dataTicket <= fimHoje;
        }

        const dataLimite = new Date();
        dataLimite.setDate(dataLimite.getDate() - Number(periodo));

        return dataTicket >= dataLimite && dataTicket <= agora;
    };

    // CALCULAR SLA
    const calcularSLA = (ticket) => {

        const tipo = normalizarPrioridade(
            obterPrioridade(ticket)
        );

        const status = normalizarStatus(
            obterStatus(ticket)
        );

        const horas = {
            baixa: 72,
            media: 48,
            alta: 24,
            critica: 4
        };

        // Concluído e Em andamento sempre estão dentro do SLA
        if (
            status === "concluido" ||
            status === "em andamento"
        ) {
            return {
                vencido: false,
                limite: null,
                dentroSLA: true
            };
        }

        // Em adoção, Pendente e demais status dependem do prazo
        const prazo = horas[tipo];

        if (!prazo || !ticket.dataHora) return null;

        const abertura = new Date(ticket.dataHora).getTime();

        if (isNaN(abertura)) return null;

        const limite = abertura + prazo * 60 * 60 * 1000;

        const vencido = Date.now() > limite;

        return {
            vencido,
            limite,
            dentroSLA: !vencido
        };
    };

    // FORMATAR NÚMERO DO TICKET
    const formatarNumeroTicket = (ticket, index) => {
        if (ticket.numeroTicket) {
            return `#${String(ticket.numeroTicket).padStart(4, "0")}`;
        }

        return `#${String(index + 1).padStart(4, "0")}`;
    };

    // FORMATAR TEMPO ABERTO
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

    // FORMATAR PRAZO
    const formatarPrazo = (ticket) => {
        const sla = calcularSLA(ticket);

        if (!sla) return "Não informado";

        if (sla.dentroSLA && !sla.limite) {
            return "Dentro do SLA";
        }

        return new Date(sla.limite).toLocaleDateString("pt-BR");
    };

    // OBTER DESCRIÇÃO
    const obterDescricao = (ticket) => {
        return (
            ticket.descricao ||
            ticket.descricaoTicket ||
            ticket.nome ||
            "Sem descrição"
        );
    };

    // LISTA DE ATENDENTES
    const atendentes = [
        ...new Set(
            dadosTickets
                .map((ticket) => obterAtendente(ticket))
                .filter(Boolean)
        )
    ];

    // APLICAR FILTROS
    const ticketsFiltrados = dadosTickets.filter((ticket) => {
        const periodoValido = estaNoPeriodo(ticket);

        const prioridadeValida =
            !prioridade ||
            normalizarPrioridade(obterPrioridade(ticket)) ===
            normalizarPrioridade(prioridade);

        const atendenteValido =
            !atendente ||
            obterAtendente(ticket) === atendente;

        return periodoValido && prioridadeValida && atendenteValido;
    });

    // BUSCAR TICKETS RECORRENTES
    useEffect(() => {
        let ativo = true;

        const buscarRecorrentes = async () => {
            if (dadosTickets.length === 0) {
                setTicketsRecorrentes([]);
                setCarregandoRecorrentes(false);
                return;
            }

            try {
                setCarregandoRecorrentes(true);

                const ticketsParaAnalisar = dadosTickets.filter((ticket) => {
                    const periodoValido = estaNoPeriodo(ticket);

                    const prioridadeValida =
                        !prioridade ||
                        normalizarPrioridade(obterPrioridade(ticket)) ===
                        normalizarPrioridade(prioridade);

                    const atendenteValido =
                        !atendente ||
                        obterAtendente(ticket) === atendente;

                    return periodoValido && prioridadeValida && atendenteValido;
                });

                if (ticketsParaAnalisar.length === 0) {
                    if (ativo) {
                        setTicketsRecorrentes([]);
                    }
                    return;
                }

                const resultadoIA = await gerarResumo(ticketsParaAnalisar);

                const descricoesRecorrentes = (
                    Array.isArray(resultadoIA) ? resultadoIA : []
                )
                    .map((item) =>
                        (item.description || item.descricao || "")
                            .trim()
                            .toLowerCase()
                    )
                    .filter(Boolean);

                const recorrentes = ticketsParaAnalisar.filter((ticket) => {
                    const descricao = obterDescricao(ticket)
                        .trim()
                        .toLowerCase();

                    return descricoesRecorrentes.includes(descricao);
                });

                if (ativo) {
                    setTicketsRecorrentes(recorrentes);
                }

            } catch (error) {
                console.error(
                    "Erro ao identificar tickets recorrentes pela IA:",
                    error
                );

                if (ativo) {
                    setTicketsRecorrentes([]);
                }

            } finally {
                if (ativo) {
                    setCarregandoRecorrentes(false);
                }
            }
        };

        buscarRecorrentes();

        return () => {
            ativo = false;
        };

    }, [dadosTickets, periodo, prioridade, atendente]);

    // TICKETS NÃO ATRIBUÍDOS
    const ticketsNaoAtribuidos = ticketsFiltrados.filter((ticket) => {
        const status = normalizarStatus(obterStatus(ticket));
        return status.includes("pendente");
    });

    // TICKETS RECENTES
    const ticketsRecentes = ticketsFiltrados.filter((ticket) => {
        if (!ticket.dataHora) return false;

        const data = new Date(ticket.dataHora);
        const diferenca = Date.now() - data.getTime();

        return diferenca >= 0 &&
            diferenca <= 7 * 24 * 60 * 60 * 1000;
    });

    // TICKETS EXIBIDOS
    const ticketsExibidos =
        abaSelecionada === "Recentes"
            ? ticketsRecentes
            : abaSelecionada === "Não Atribuídos"
                ? ticketsNaoAtribuidos
                : abaSelecionada === "Recorrentes"
                    ? ticketsRecorrentes
                    : ticketsFiltrados;

    // INDICADORES
    const totalTickets = ticketsFiltrados.length;

    // Considera somente tickets com SLA válido
    const ticketsComSLA = ticketsFiltrados
        .map(ticket => ({
            ticket,
            sla: calcularSLA(ticket)
        }))
        .filter(item => item.sla !== null);

    // TICKETS DENTRO DO SLA
    const dentroSLA = ticketsComSLA.filter(
        item => item.sla.dentroSLA
    ).length;

    // TICKETS FORA DO SLA
    const foraSLA = ticketsComSLA.filter(
        item => item.sla.vencido
    ).length;

    // PORCENTAGEM DO SLA
    const porcentagemSLA = ticketsComSLA.length > 0
        ? Math.round((dentroSLA / ticketsComSLA.length) * 100)
        : 0;

    const totalRecorrentes = ticketsRecorrentes.length;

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
                                            {periodo == "hoje" ? (
                                                <strong>Dia corrente</strong>
                                            ) : (
                                                <strong>Últimos {periodo} dias</strong>
                                            )}
                                        </div>

                                        <select
                                            style={TelaN2Styles.select}
                                            value={periodo}
                                            onChange={(e) => setPeriodo(e.target.value)}
                                        >
                                            <option value="hoje">Hoje</option>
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
                                                <img src={iconTicketDS} alt="Dentro do SLA" width={75} height={75} />
                                            </div>
                                            <div style={TelaN2Styles.cardInfo}>
                                                <p style={TelaN2Styles.cardTitle}>DENTRO DO SLA</p>
                                                <h3 style={TelaN2Styles.cardValueD}>{porcentagemSLA}%</h3>
                                            </div>
                                        </div>
                                        <div style={TelaN2Styles.cardTrend}>
                                            <p style={TelaN2Styles.cardTrendText}>{dentroSLA} Cumprimento dos prazos acordados</p>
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

                        {/* TABELA */}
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
                            ) : abaSelecionada === "Recorrentes" && carregandoRecorrentes ? (
                                <p style={{ padding: "16px", margin: 0 }}>
                                    A IA está analisando os tickets recorrentes...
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


                                            const statusOriginal = obterStatus(ticket);

                                            const nomeStatus = normalizarStatus(statusOriginal) === "pendente"
                                                ? "Não atribuído"
                                                : statusOriginal || "Não informado";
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

                                                    <td
                                                        style={{
                                                            padding: "12px",
                                                            textAlign: "left",
                                                            whiteSpace: "nowrap",
                                                            overflow: "hidden",
                                                            textOverflow: "ellipsis"
                                                        }}
                                                        title={obterDescricao(ticket)}
                                                    >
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
                                                            {nomeStatus}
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

                    </div>
                </div>
            </div>
        </div>
    );
}
