
import Aside from "../aside/aside";
import Header from "../header/header";
import { TelaN3Styles } from "./telan3Styles";
import { UsuarioContext } from "../../context/UsuarioContext";

import icone from "../../assets/group.svg";
import iconTicket from "../../assets/ticket.svg";
import iconTicketDS from "../../assets/check.svg";
import iconTicketTFS from "../../assets/danger.svg";
import iconTicketTR from "../../assets/yellowTicket.svg";

import setaY from "../../assets/setai.svg";
import seta from "../../assets/seta.svg";
import setaG from "../../assets/seta.svg";
import setaR from "../../assets/setai.svg";
import graphic from "../../assets/estatistica.svg";

import {
    CalendarDays,
    TriangleAlert,
    UserRound,
    ChevronDown,
    Wrench
} from "lucide-react";

import { useState, useEffect, useContext } from "react";
import api from "../../../services/services";
import { jwtDecode } from "jwt-decode";
import { gerarResumo } from "../../../services/IAServices";

export default function TelaN3() {

    const [periodo, setPeriodo] = useState("7");
    const [prioridade, setPrioridade] = useState("");
    const [servico, setServico] = useState("");

    const [atendente, setAtendente] = useState("");
    const [listaAtendente, setListaAtendente] = useState([]);
    const [dadosTickets, setDadosTickets] = useState([]);
    const [ticketsRecorrentes, setTicketsRecorrentes] = useState([]);
    const [carregandoRecorrentes, setCarregandoRecorrentes] = useState(false);

    const { token } = useContext(UsuarioContext);

    const usuarioNome = token ? jwtDecode(token) : null;

    console.log("Dados do usuário:", usuarioNome);

    // Busca todos os tickets
    const getTickets = async () => {
        try {
            const response = await api.get("/Ticket");
            setDadosTickets(response.data);
        } catch (error) {
            console.error("Erro ao buscar tickets:", error);
            setDadosTickets([]);
        }
    };

    // Busca os atendentes
    const getAtendentes = async () => {
        try {
            const response = await api.get("/Usuario");
            setListaAtendente(response.data);
        } catch (error) {
            console.error("Erro ao buscar atendentes:", error);
        }
    };

    useEffect(() => {
        getAtendentes();
        getTickets();
    }, []);

    // Normaliza o status recebido do Backend
    function normalizarStatus(status) {
        return status
            ?.trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();
    }

    // Limite de SLA de acordo com a prioridade
    function obterLimiteSLA(item) {
        const horas = {
            "baixa": 72,
            "media": 48,
            "alta": 24,
            "critico": 4,
            "critica": 4,

            "p1.baixa": 72,
            "p2.media": 48,
            "p3.alto": 24,
            "p4.critico": 4,
            "p4.critica": 4
        };

        const prioridade = item.idPrioridadeNavigation?.nome
            ?.trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase();

        const prazo = horas[prioridade];

        if (!prazo || !item.dataHora) return null;

        const abertura = new Date(item.dataHora).getTime();

        if (isNaN(abertura)) return null;

        return abertura + prazo * 60 * 60 * 1000;
    }

    // Verifica se o ticket está dentro do SLA
    function ticketConsideradoDentroSLA(item) {
        const status = normalizarStatus(
            item.idStatusTicketNavigation?.nome
        );

        // Concluído e Em andamento sempre estão dentro
        if (
            status === "concluido" ||
            status === "em andamento"
        ) {
            return true;
        }

        // Em adoção, Pendente e demais status dependem do prazo
        const limite = obterLimiteSLA(item);

        if (!limite) return false;

        return Date.now() <= limite;
    }

    // Calcula o resultado do SLA
    function calcularSLA(item) {
        const status = normalizarStatus(
            item.idStatusTicketNavigation?.nome
        );

        // Concluído e Em andamento sempre estão dentro
        if (
            status === "concluido" ||
            status === "em andamento"
        ) {
            return "Dentro do SLA";
        }

        const limite = obterLimiteSLA(item);

        if (!limite) return "N/A";

        const restante = limite - Date.now();

        if (restante <= 0) return "Vencido";

        const h = Math.floor(restante / 3600000);
        const m = Math.floor((restante % 3600000) / 60000);

        return `${h}h ${m}min`;
    }

    // Calcula o tempo excedido do SLA
    function calcularTempoExcedido(item) {
        const status = normalizarStatus(
            item.idStatusTicketNavigation?.nome
        );

        // Esses status nunca aparecem como atrasados
        if (
            status === "concluido" ||
            status === "em andamento"
        ) {
            return "--";
        }

        const limite = obterLimiteSLA(item);

        if (!limite) return "--";

        const excedido = Date.now() - limite;

        if (excedido <= 0) return "--";

        const horas = Math.floor(excedido / 3600000);
        const minutos = Math.floor((excedido % 3600000) / 60000);

        return `${horas}h ${minutos}min`;
    }

    // Filtra os tickets de acordo com os filtros selecionados
    const ticketsFiltrados = dadosTickets.filter((ticket) => {

        const dataTicket = new Date(ticket.dataHora);
        const dataLimite = new Date();

        dataLimite.setDate(dataLimite.getDate() - Number(periodo));

        if (dataTicket < dataLimite) return false;

        if (prioridade) {
            const prioridades = {
                alta: "P3.Alto",
                média: "P2.Média",
                baixa: "P1.Baixa"
            };

            if (
                ticket.idPrioridadeNavigation?.nome !==
                prioridades[prioridade]
            ) {
                return false;
            }
        }

        if (
            atendente &&
            String(ticket.idUsuario) !== String(atendente)
        ) {
            return false;
        }

        if (servico) {
            const departamento =
                ticket.idDepartamentoNavigation?.nome || "";

            if (
                servico === "1" &&
                !departamento.includes("SOC")
            ) {
                return false;
            }

            if (
                (servico === "2" || servico === "3") &&
                !departamento.includes("NOC")
            ) {
                return false;
            }
        }

        return true;
    });

    // Busca os tickets recorrentes com auxílio da IA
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

                const dataLimite = new Date();
                dataLimite.setDate(
                    dataLimite.getDate() - Number(periodo)
                );

                const ticketsParaAnalisar = dadosTickets.filter((ticket) => {

                    const dataTicket = new Date(ticket.dataHora);

                    if (dataTicket < dataLimite) return false;

                    if (prioridade) {
                        const prioridades = {
                            alta: "P3.Alto",
                            média: "P2.Média",
                            baixa: "P1.Baixa"
                        };

                        if (
                            ticket.idPrioridadeNavigation?.nome !==
                            prioridades[prioridade]
                        ) {
                            return false;
                        }
                    }

                    if (
                        atendente &&
                        String(ticket.idUsuario) !== String(atendente)
                    ) {
                        return false;
                    }

                    if (servico) {
                        const departamento =
                            ticket.idDepartamentoNavigation?.nome || "";

                        if (
                            servico === "1" &&
                            !departamento.includes("SOC")
                        ) {
                            return false;
                        }

                        if (
                            (servico === "2" || servico === "3") &&
                            !departamento.includes("NOC")
                        ) {
                            return false;
                        }
                    }

                    return true;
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
                        (
                            item.description ||
                            item.descricao ||
                            ""
                        )
                            .trim()
                            .toLowerCase()
                    )
                    .filter(Boolean);

                const recorrentes = ticketsParaAnalisar.filter((ticket) => {

                    const descricao = (
                        ticket.descricao ||
                        ticket.descricaoTicket ||
                        ticket.nome ||
                        ""
                    )
                        .trim()
                        .toLowerCase();

                    return descricoesRecorrentes.includes(descricao);
                });

                if (ativo) {
                    setTicketsRecorrentes(recorrentes);
                }

            } catch (error) {
                console.error(
                    "Erro ao identificar recorrentes:",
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

    }, [dadosTickets, periodo, prioridade, atendente, servico]);

    // Desempenho dos atendentes
    const desempenhoAtendentes = listaAtendente.map((atendente) => {

        const ticketsDoAtendente = ticketsFiltrados.filter(
            (ticket) =>
                String(ticket.idUsuario) === String(atendente.idUsuario)
        );

        const resolvidos = ticketsDoAtendente.filter((ticket) => {

            const status = normalizarStatus(
                ticket.idStatusTicketNavigation?.nome
            );

            return status === "concluido";
        });

        const dentroSLA = ticketsDoAtendente.filter((ticket) => {
            return ticketConsideradoDentroSLA(ticket);
        });

        const slaCumprido = ticketsDoAtendente.length > 0
            ? Math.round(
                (dentroSLA.length / ticketsDoAtendente.length) * 100
            )
            : 0;

        return {
            ...atendente,
            ticketsResolvidos: resolvidos.length,
            slaCumprido
        };
    });

    // Tickets fora do SLA
    const ticketsSlaExcedido = ticketsFiltrados.filter((ticket) => {
        return calcularSLA(ticket) === "Vencido";
    });

    // Tickets dentro do SLA
    const ticketsDentroSla = ticketsFiltrados.filter((ticket) => {
        return ticketConsideradoDentroSLA(ticket);
    });

    // Conferência dos resultados do SLA no console
    console.table(
        ticketsFiltrados.map((ticket) => ({
            ticket: ticket.nome,
            dataAbertura: ticket.dataHora,
            prioridade: ticket.idPrioridadeNavigation?.nome,

            limiteSLA: obterLimiteSLA(ticket)
                ? new Date(
                    obterLimiteSLA(ticket)
                ).toLocaleString()
                : "Sem limite",

            resultadoSLA: calcularSLA(ticket),
            status: ticket.idStatusTicketNavigation?.nome
        }))
    );

    // TAXA DE CONVERSÃO

    // Tickets concluídos
    const ticketsResolvidos = ticketsFiltrados.filter((ticket) => {

        const status = normalizarStatus(
            ticket.idStatusTicketNavigation?.nome
        );

        return status === "concluido";
    });

    // Tickets que não estão concluídos
    const ticketsTransferidos = ticketsFiltrados.filter((ticket) => {

        const status = normalizarStatus(
            ticket.idStatusTicketNavigation?.nome
        );

        return status !== "concluido";
    });

    const totalTickets = ticketsFiltrados.length;

    const porcentagemTransferidos = totalTickets > 0
        ? Math.round(
            (ticketsTransferidos.length / totalTickets) * 100
        )
        : 0;

    const porcentagemResolvidos = totalTickets > 0
        ? Math.round(
            (ticketsResolvidos.length / totalTickets) * 100
        )
        : 0;

    // Cores das prioridades
    const corPrioridade = (nome) => {
        switch (nome) {
            case "P1.Baixa":
                return "#026C60";

            case "P2.Média":
                return "#C9A801";

            case "P3.Alto":
                return "#C46E0C";

            case "P4.Crítico":
                return "#AF0025";

            default:
                return "#64748B";
        }
    };

    return (
        <div style={{
            display: "flex",
            minHeight: "99vh",
            width: "100%"
        }}>

            <Aside />

            <div style={TelaN3Styles.flexgrid}>

                <div style={{
                    flex: 1,
                    minWidth: 0,
                    boxSizing: "border-box"
                }}>

                    <Header />

                    <div style={TelaN3Styles.containerFundo}>

                        <div style={TelaN3Styles.container}>

                            <div style={TelaN3Styles.banner}>

                                <div style={TelaN3Styles.group}>

                                    <div style={TelaN3Styles.iconBox}>
                                        <img
                                            src={icone}
                                            style={TelaN3Styles.imgG}
                                            alt="group"
                                        />
                                    </div>

                                    <div style={TelaN3Styles.cText}>

                                        <h2 style={TelaN3Styles.saudacao}>
                                            Olá, {
                                                usuarioNome?.nome ||
                                                usuarioNome?.Nome ||
                                                usuarioNome?.name ||
                                                "Usuário"
                                            }!
                                        </h2>

                                        <p style={TelaN3Styles.text}>
                                            Acompanhamento da Equipe
                                        </p>

                                    </div>

                                </div>

                                <div style={TelaN3Styles.filtros}>

                                    <div style={TelaN3Styles.filtro}>

                                        <CalendarDays size={20} />

                                        <div style={TelaN3Styles.filtroTexto}>
                                            <span>Período</span>

                                            <strong>
                                                {periodo === "7" ? "Últimos 7 dias" :
                                                    periodo === "15" ? "Últimos 15 dias" :
                                                        periodo === "30" ? "Últimos 30 dias" :
                                                            "Últimos 90 dias"}
                                            </strong>
                                        </div>

                                        <select
                                            id="periodo"
                                            style={TelaN3Styles.select}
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

                                    <div style={TelaN3Styles.filtro}>

                                        <TriangleAlert size={20} />

                                        <div style={TelaN3Styles.filtroTexto}>
                                            <span>Prioridade</span>
                                            <strong>{prioridade || "Todas"}</strong>
                                        </div>

                                        <select
                                            id="prioridade"
                                            style={TelaN3Styles.select}
                                            value={prioridade}
                                            onChange={(e) => setPrioridade(e.target.value)}
                                        >
                                            <option value="">Todas</option>
                                            <option value="alta">Alta</option>
                                            <option value="média">Média</option>
                                            <option value="baixa">Baixa</option>
                                        </select>

                                        <ChevronDown size={16} />

                                    </div>

                                    <div style={TelaN3Styles.filtro}>

                                        <UserRound size={20} />

                                        <div style={TelaN3Styles.filtroTexto}>
                                            <span>Atendente</span>

                                            <strong>
                                                {listaAtendente.find(
                                                    (item) => String(item.idUsuario) === atendente
                                                )?.nome || "Todos"}
                                            </strong>
                                        </div>

                                        <select
                                            id="atendente"
                                            style={TelaN3Styles.select}
                                            value={atendente}
                                            onChange={(e) => setAtendente(e.target.value)}
                                        >
                                            <option value="">Todos</option>

                                            {listaAtendente.map((item) => (
                                                <option
                                                    key={item.idUsuario}
                                                    value={item.idUsuario}
                                                >
                                                    {item.nome}
                                                </option>
                                            ))}
                                        </select>

                                        <ChevronDown size={16} />

                                    </div>

                                    <div style={TelaN3Styles.filtro}>

                                        <Wrench size={20} />

                                        <div style={TelaN3Styles.filtroTexto}>
                                            <span>Serviço</span>

                                            <strong>
                                                {servico === "1" ? "Cadastro e Acesso" :
                                                    servico === "2" ? "Internet e Conexão" :
                                                        servico === "3" ? "Suporte Técnico" :
                                                            "Todos"}
                                            </strong>
                                        </div>

                                        <select
                                            id="servico"
                                            style={TelaN3Styles.select}
                                            value={servico}
                                            onChange={(e) => setServico(e.target.value)}
                                        >
                                            <option value="">Todos</option>
                                            <option value="1">Cadastro e Acesso</option>
                                            <option value="2">Internet e Conexão</option>
                                            <option value="3">Suporte Técnico</option>
                                        </select>

                                        <ChevronDown size={16} />

                                    </div>

                                </div>

                            </div>

                        </div>

                        <div style={TelaN3Styles.areaIndicadores}>

                            <div style={TelaN3Styles.dados}>

                                {/* Total de Tickets */}
                                <section style={TelaN3Styles.dadosTt}>
                                    <div style={{
                                        display: "flex",
                                        height: "100%"
                                    }}>
                                        <div style={{
                                            backgroundColor: "#0A3882",
                                            width: "6px",
                                            flexShrink: 0
                                        }} />

                                        <div style={TelaN3Styles.cardContent}>
                                            <div style={TelaN3Styles.cardMain}>
                                                <div style={TelaN3Styles.cardIcon}>
                                                    <img
                                                        src={iconTicket}
                                                        alt="ticket"
                                                        width={80}
                                                        height={80}
                                                    />
                                                </div>

                                                <div style={TelaN3Styles.cardInfo}>
                                                    <p style={TelaN3Styles.cardTitle}>
                                                        Total de tickets
                                                    </p>

                                                    <h3 style={TelaN3Styles.cardValue}>
                                                        {ticketsFiltrados.length}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div style={TelaN3Styles.cardTrend}>
                                                <img
                                                    src={seta}
                                                    alt="seta"
                                                    width={15}
                                                    height={15}
                                                />

                                                <p style={TelaN3Styles.cardTrendText}>
                                                    Todos os tickets encontrados
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* Dentro do SLA */}
                                <section style={TelaN3Styles.dadosDSla}>
                                    <div style={{
                                        display: "flex",
                                        height: "100%"
                                    }}>
                                        <div style={{
                                            backgroundColor: "#026C60",
                                            width: "6px",
                                            flexShrink: 0
                                        }} />

                                        <div style={TelaN3Styles.cardContent}>
                                            <div style={TelaN3Styles.cardMain}>
                                                <div style={TelaN3Styles.cardIcon}>
                                                    <img
                                                        src={iconTicketDS}
                                                        alt="dentro do SLA"
                                                        width={80}
                                                        height={80}
                                                    />
                                                </div>

                                                <div style={TelaN3Styles.cardInfo}>
                                                    <p style={TelaN3Styles.cardTitle}>
                                                        Dentro do SLA
                                                    </p>

                                                    <h3 style={TelaN3Styles.cardValue}>
                                                        {ticketsDentroSla.length}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div style={TelaN3Styles.cardTrend}>
                                                <img
                                                    src={setaG}
                                                    alt="seta"
                                                    width={15}
                                                    height={15}
                                                />

                                                <p style={TelaN3Styles.cardTrendText}>
                                                    Tickets dentro do prazo de entrega
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* Fora do SLA */}
                                <section style={TelaN3Styles.dadosFSla}>
                                    <div style={{
                                        display: "flex",
                                        height: "100%"
                                    }}>
                                        <div style={{
                                            backgroundColor: "#AF0025",
                                            width: "6px",
                                            flexShrink: 0
                                        }} />

                                        <div style={TelaN3Styles.cardContent}>
                                            <div style={TelaN3Styles.cardMain}>
                                                <div style={TelaN3Styles.cardIcon}>
                                                    <img
                                                        src={iconTicketTFS}
                                                        alt="fora do SLA"
                                                        width={80}
                                                        height={80}
                                                    />
                                                </div>

                                                <div style={TelaN3Styles.cardInfo}>
                                                    <p style={TelaN3Styles.cardTitle}>
                                                        Fora do SLA
                                                    </p>

                                                    <h3 style={TelaN3Styles.cardValue}>
                                                        {ticketsSlaExcedido.length}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div style={TelaN3Styles.cardTrend}>
                                                <img
                                                    src={setaR}
                                                    alt="seta"
                                                    width={15}
                                                    height={15}
                                                />

                                                <p style={TelaN3Styles.cardTrendText}>
                                                    Tickets fora do prazo de entrega
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* Tickets Recorrentes */}
                                <section style={TelaN3Styles.dadosTR}>
                                    <div style={{
                                        display: "flex",
                                        height: "100%"
                                    }}>
                                        <div style={{
                                            backgroundColor: "#C9A801",
                                            width: "6px",
                                            flexShrink: 0
                                        }} />

                                        <div style={TelaN3Styles.cardContent}>
                                            <div style={TelaN3Styles.cardMain}>
                                                <div style={TelaN3Styles.cardIcon}>
                                                    <img
                                                        src={iconTicketTR}
                                                        alt="tickets recorrentes"
                                                        width={80}
                                                        height={80}
                                                    />
                                                </div>

                                                <div style={TelaN3Styles.cardInfo}>
                                                    <p style={TelaN3Styles.cardTitle}>
                                                        Recorrentes
                                                    </p>

                                                    <h3 style={TelaN3Styles.cardValue}>
                                                        {ticketsRecorrentes.length}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div style={TelaN3Styles.cardTrend}>
                                                <img
                                                    src={setaY}
                                                    alt="seta"
                                                    width={15}
                                                    height={15}
                                                />

                                                <p style={TelaN3Styles.cardTrendText}>
                                                    Tickets que são recorrentes
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                            </div>

                            {/* Taxa de Conversão */}
                            <div style={TelaN3Styles.quadroTaxa}>
                                <section style={TelaN3Styles.taxaDC}>
                                    <div style={{
                                        display: "flex",
                                        height: "100%"
                                    }}>
                                        <div style={TelaN3Styles.conteudoTaxa}>
                                            <h3 style={TelaN3Styles.tituloTaxa}>
                                                Taxa de conversão
                                            </h3>

                                            <div style={TelaN3Styles.dadosTaxa}>
                                                <div style={TelaN3Styles.graficoTaxa}>
                                                    <img
                                                        src={graphic}
                                                        alt="Gráfico de conversão"
                                                        style={{
                                                            width: "100%",
                                                            height: "100%",
                                                            objectFit: "contain"
                                                        }}
                                                    />
                                                </div>

                                                <div style={TelaN3Styles.indicadoresTaxa}>
                                                    <div style={TelaN3Styles.indicadorTaxa}>
                                                        <h2 style={TelaN3Styles.valorTaxa}>
                                                            {porcentagemTransferidos}%
                                                        </h2>

                                                        <p style={TelaN3Styles.descricaoTaxa}>
                                                            Transferidos para<br />
                                                            o próximo mês
                                                        </p>
                                                    </div>

                                                    <p style={TelaN3Styles.quantidadeTaxa}>
                                                        ({ticketsTransferidos.length} / {totalTickets})
                                                    </p>

                                                    <div style={TelaN3Styles.divisorTaxa} />

                                                    <div style={TelaN3Styles.indicadorTaxa}>
                                                        <h2 style={TelaN3Styles.valorTaxa}>
                                                            {porcentagemResolvidos}%
                                                        </h2>

                                                        <p style={TelaN3Styles.descricaoTaxa}>
                                                            Resolvidos no<br />
                                                            mesmo mês
                                                        </p>
                                                    </div>

                                                    <p style={TelaN3Styles.quantidadeTaxa}>
                                                        ({ticketsResolvidos.length} / {totalTickets})
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            </div>

                        </div>

                    </div>

                    {/* TABELAS */}
                    <div style={TelaN3Styles.areaTabelas}>

                        {/* Desempenho dos Atendentes */}
                        <div style={TelaN3Styles.caixaDesempenho}>
                            <h3 style={TelaN3Styles.tituloTabela}>
                                Desempenho dos atendentes
                            </h3>

                            <table style={TelaN3Styles.tabela}>
                                <thead style={TelaN3Styles.cabecalho}>
                                    <tr>
                                        <th style={TelaN3Styles.coluna}>
                                            Atendente
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            Tickets resolvidos
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            SLA cumprido
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            Departamento
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {desempenhoAtendentes.map((atendente) => (
                                        <tr
                                            key={atendente.idUsuario}
                                            style={TelaN3Styles.linhaTabela}
                                        >
                                            <td style={TelaN3Styles.celulaAtendente}>
                                                <div style={TelaN3Styles.infoAtendente}>
                                                    {atendente.foto ? (
                                                        <img
                                                            src={atendente.foto}
                                                            alt={atendente.nome}
                                                            style={TelaN3Styles.imagemAtendente}
                                                        />
                                                    ) : (
                                                        <div style={TelaN3Styles.avatarFallback}></div>
                                                    )}

                                                    <span>{atendente.nome}</span>
                                                </div>
                                            </td>

                                            <td style={TelaN3Styles.colunaDesempenho}>
                                                {atendente.ticketsResolvidos}
                                            </td>

                                            <td style={TelaN3Styles.colunaDesempenho}>
                                                {atendente.slaCumprido}%
                                            </td>

                                            <td style={TelaN3Styles.colunaDesempenho}>
                                                <span style={TelaN3Styles.departamentos}>
                                                    {atendente.idDepartamentoNavigation?.nome ?? "--"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* SLA Excedido */}
                        <div style={TelaN3Styles.caixaSla}>
                            <h3 style={TelaN3Styles.tituloTabela}>
                                SLA Excedido (últimos 7 dias)
                            </h3>

                            <table style={TelaN3Styles.tabela}>
                                <thead style={TelaN3Styles.cabecalho}>
                                    <tr>
                                        <th style={TelaN3Styles.coluna}>
                                            #Ticket
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            Cliente
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            Tempo excedido
                                        </th>

                                        <th style={TelaN3Styles.coluna}>
                                            Prioridade
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {ticketsSlaExcedido.map((ticket) => (
                                        <tr
                                            key={ticket.id}
                                            style={TelaN3Styles.linhaTabela}
                                        >
                                            <td style={TelaN3Styles.coluna}>
                                                <strong>#{ticket.nome}</strong>
                                            </td>

                                            <td style={{
                                                ...TelaN3Styles.coluna,
                                                color: "#233D6A",
                                                fontWeight: "bold"
                                            }}>
                                                {ticket.idClienteNavigation?.nome ?? "--"}
                                            </td>

                                            <td style={{
                                                ...TelaN3Styles.coluna,
                                                color: "#B50F11",
                                                fontWeight: "bold"
                                            }}>
                                                {calcularTempoExcedido(ticket)}
                                            </td>

                                            <td style={TelaN3Styles.coluna}>
                                                <span style={{
                                                    backgroundColor: corPrioridade(
                                                        ticket.idPrioridadeNavigation?.nome
                                                    ),
                                                    color: "#FFFFFF",
                                                    width: "70px",
                                                    height: "25px",
                                                    padding: "0",
                                                    borderRadius: "8px",
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    boxSizing: "border-box",
                                                    fontWeight: "bold",
                                                    fontSize: "11px",
                                                    whiteSpace: "nowrap"
                                                }}>
                                                    {ticket.idPrioridadeNavigation?.nome ?? "--"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}
