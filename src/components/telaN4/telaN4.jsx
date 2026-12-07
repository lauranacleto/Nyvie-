
import Vect from "../../assets/Vect.png";
import Group from "../../assets/Group.svg";
import tor from "../../assets/tor.png";
import Fra from "../../assets/Fra.png";
import game from "../../assets/game.png";

import Header from "../header/header.jsx";
import Aside from "../aside/aside.jsx";
import { TelaN4Styles } from "./telaN4Styles.js";

import { useContext, useEffect, useState } from "react";
import { UsuarioContext } from "../../context/UsuarioContext.jsx";
import { jwtDecode } from "jwt-decode";

import api from "../../../services/services";

import {
    CalendarDays,
    UserRound,
    TriangleAlert,
    ChevronDown,
} from "lucide-react";


function normalizarTexto(texto) {
    return texto
        ?.trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}


function normalizarStatus(status) {
    return normalizarTexto(status);
}


function obterLimiteSLA(ticket) {
    const prioridade = normalizarTexto(
        ticket.idPrioridadeNavigation?.nome
    );

    let horas = null;

    if (prioridade.includes("baixa") || prioridade.includes("p1")) {
        horas = 72;
    } else if (prioridade.includes("media") || prioridade.includes("p2")) {
        horas = 48;
    } else if (
        prioridade.includes("alta") ||
        prioridade.includes("alto") ||
        prioridade.includes("p3")
    ) {
        horas = 24;
    } else if (
        prioridade.includes("crit") ||
        prioridade.includes("p4")
    ) {
        horas = 4;
    }

    if (horas === null || !ticket.dataHora) {
        return null;
    }

    const abertura = new Date(ticket.dataHora).getTime();

    if (isNaN(abertura)) {
        return null;
    }

    return abertura + horas * 60 * 60 * 1000;
}


function ticketDentroSLA(ticket) {
    const status = normalizarStatus(
        ticket.idStatusTicketNavigation?.nome
    );

    if (
        status === "concluido" ||
        status === "em andamento"
    ) {
        return true;
    }

    const limite = obterLimiteSLA(ticket);

    if (!limite) return false;

    return Date.now() <= limite;
}


function calcularPercentual(valor, total) {
    if (!total) return 0;

    return Math.round((valor / total) * 100);
}


function obterDepartamento(ticket, usuarios) {
    const usuario = usuarios.find(
        (item) =>
            String(item.idUsuario) === String(ticket.idUsuario)
    );

    return usuario?.idDepartamentoNavigation?.nome || "Não identificado";
}


function obterPrioridade(ticket) {
    const nome = normalizarTexto(
        ticket.idPrioridadeNavigation?.nome
    );

    if (nome.includes("baixa") || nome.includes("p1")) {
        return "P1 Baixa";
    }

    if (nome.includes("media") || nome.includes("p2")) {
        return "P2 Média";
    }

    if (
        nome.includes("alta") ||
        nome.includes("alto") ||
        nome.includes("p3")
    ) {
        return "P3 Alto";
    }

    if (nome.includes("crit") || nome.includes("p4")) {
        return "P4 Crítico";
    }

    return nome || "Não identificada";
}


function obterNomeMes(data) {
    return new Date(data).toLocaleDateString("pt-BR", {
        month: "short",
    }).replace(".", "");
}


function obterDadosMensais(tickets, usuarios) {
    const agora = new Date();
    const resultado = [];

    for (let i = 6; i >= 0; i--) {
        const data = new Date(
            agora.getFullYear(),
            agora.getMonth() - i,
            1
        );

        const mes = data.getMonth();
        const ano = data.getFullYear();

        const ticketsDoMes = tickets.filter((ticket) => {
            if (!ticket.dataHora) return false;

            const abertura = new Date(ticket.dataHora);

            return (
                abertura.getMonth() === mes &&
                abertura.getFullYear() === ano
            );
        });

        const soc = ticketsDoMes.filter(
            (ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
        ).length;

        const noc = ticketsDoMes.filter(
            (ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
        ).length;

        resultado.push({
            mes: obterNomeMes(data),
            soc,
            noc,
        });
    }

    return resultado;
}


function criarPontosGrafico(dados, chave, xInicial = 55, xFinal = 565) {
    const maiorValor = Math.max(
        ...dados.map((item) => item.soc + item.noc),
        1
    );

    return dados.map((item, index) => {
        const x =
            dados.length === 1
                ? xInicial
                : xInicial + (index * (xFinal - xInicial)) / (dados.length - 1);

        const valor = item[chave];

        const y = 112 - (valor / maiorValor) * 85;

        return {
            x,
            y,
            mes: item.mes,
            valor,
        };
    });
}


function criarCaminho(pontos) {
    if (!pontos.length) return "";

    return pontos
        .map((ponto, index) =>
            `${index === 0 ? "M" : "L"} ${ponto.x},${ponto.y}`
        )
        .join(" ");
}


export default function TelaN4() {
    const { token } = useContext(UsuarioContext);

    const usuarioNome = token ? jwtDecode(token) : null;

    const [tickets, setTickets] = useState([]);
    const [usuarios, setUsuarios] = useState([]);
    const [carregando, setCarregando] = useState(true);

    const [periodo, setPeriodo] = useState("7");
    const [departamento, setDepartamento] = useState("");
    const [equipe, setEquipe] = useState("");

    const [prioridadeFiltro, setPrioridadeFiltro] = useState("Todas");
    const [dataConversao, setDataConversao] = useState("atual");

    useEffect(() => {
        async function buscarDados() {
            try {
                setCarregando(true);

                const [resTickets, resUsuarios] = await Promise.all([
                    api.get("/Ticket"),
                    api.get("/Usuario"),
                ]);

                setTickets(
                    Array.isArray(resTickets.data)
                        ? resTickets.data
                        : []
                );

                setUsuarios(
                    Array.isArray(resUsuarios.data)
                        ? resUsuarios.data
                        : []
                );
            } catch (erro) {
                console.error("Erro ao buscar dados da N4:", erro);
            } finally {
                setCarregando(false);
            }
        }

        buscarDados();
    }, []);


    // Filtro principal de período
    const dataAtual = new Date();

    const ticketsPeriodo = tickets.filter((ticket) => {
        if (!ticket.dataHora) return false;

        const dataTicket = new Date(ticket.dataHora);

        if (isNaN(dataTicket.getTime())) return false;

        const dias = Number(periodo);

        const dataInicial = new Date();
        dataInicial.setDate(dataAtual.getDate() - dias);

        return dataTicket >= dataInicial && dataTicket <= dataAtual;
    });


    // Filtro de departamento e equipe
    const ticketsFiltrados = ticketsPeriodo.filter((ticket) => {
        const departamentoTicket = normalizarTexto(
            obterDepartamento(ticket, usuarios)
        );

        if (
            departamento &&
            departamentoTicket !== normalizarTexto(departamento)
        ) {
            return false;
        }

        if (
            equipe &&
            departamentoTicket !== normalizarTexto(equipe)
        ) {
            return false;
        }

        return true;
    });


    // Indicadores gerais
    const totalTickets = ticketsFiltrados.length;

    const ticketsResolvidos = ticketsFiltrados.filter((ticket) => {
        return (
            normalizarStatus(
                ticket.idStatusTicketNavigation?.nome
            ) === "concluido"
        );
    });

    const ticketsTransferidos = ticketsFiltrados.filter((ticket) => {
        return (
            normalizarStatus(
                ticket.idStatusTicketNavigation?.nome
            ) !== "concluido"
        );
    });

    const ticketsPendentes = ticketsFiltrados.filter((ticket) => {
        return (
            normalizarStatus(
                ticket.idStatusTicketNavigation?.nome
            ) === "pendente"
        );
    });

    const ticketsDentroSLA = ticketsFiltrados.filter(ticketDentroSLA);

    // Tickets fora do SLA
    const ticketsForaSLA = ticketsFiltrados.filter((ticket) => {
        const status = normalizarStatus(
            ticket.idStatusTicketNavigation?.nome
        );

        if (
            status === "concluido" ||
            status === "em andamento"
        ) {
            return false;
        }

        const limite = obterLimiteSLA(ticket);

        return limite !== null && Date.now() > limite;
    });


    const percentualSLA = calcularPercentual(
        ticketsDentroSLA.length,
        totalTickets
    );

    const percentualResolvidos = calcularPercentual(
        ticketsResolvidos.length,
        totalTickets
    );

    const percentualTransferidos = calcularPercentual(
        ticketsTransferidos.length,
        totalTickets
    );


    // Dados do gráfico de volume
    const dadosVolume = [
        {
            nome: "Abertos",
            soc: ticketsFiltrados.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
            ).length,
            noc: ticketsFiltrados.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
            ).length,
        },
        {
            nome: "Resolvidos",
            soc: ticketsResolvidos.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
            ).length,
            noc: ticketsResolvidos.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
            ).length,
        },
        {
            nome: "Pendentes",
            soc: ticketsPendentes.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
            ).length,
            noc: ticketsPendentes.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
            ).length,
        },
        {
            nome: "SLA excedido",
            soc: ticketsForaSLA.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
            ).length,
            noc: ticketsForaSLA.filter((ticket) =>
                normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
            ).length,
        },
    ];


    // Dados do comparativo SOC x NOC
    const totalSOC = ticketsFiltrados.filter(
        (ticket) =>
            normalizarTexto(obterDepartamento(ticket, usuarios)) === "soc"
    ).length;

    const totalNOC = ticketsFiltrados.filter(
        (ticket) =>
            normalizarTexto(obterDepartamento(ticket, usuarios)) === "noc"
    ).length;

    const totalDepartamentos = totalSOC + totalNOC;

    const percentualSOC = calcularPercentual(
        totalSOC,
        totalDepartamentos
    );

    const percentualNOC = calcularPercentual(
        totalNOC,
        totalDepartamentos
    );


    // Evolução mensal
    const dadosMensais = obterDadosMensais(tickets, usuarios);

    const pontosNoc = criarPontosGrafico(dadosMensais, "noc");
    const pontosSoc = criarPontosGrafico(dadosMensais, "soc");

    const caminhoNoc = criarCaminho(pontosNoc);
    const caminhoSoc = criarCaminho(pontosSoc);


    // Filtro independente da taxa de conversão
    const ticketsConversao = tickets.filter((ticket) => {
        if (!ticket.dataHora) return false;

        const dataTicket = new Date(ticket.dataHora);

        if (isNaN(dataTicket.getTime())) return false;

        if (dataConversao === "atual") {
            return (
                dataTicket.getMonth() === dataAtual.getMonth() &&
                dataTicket.getFullYear() === dataAtual.getFullYear()
            );
        }

        const dias = Number(dataConversao);
        const dataInicial = new Date();
        dataInicial.setDate(dataAtual.getDate() - dias);

        return dataTicket >= dataInicial && dataTicket <= dataAtual;
    }).filter((ticket) => {
        const departamentoTicket = normalizarTexto(
            obterDepartamento(ticket, usuarios)
        );

        if (
            departamento &&
            departamentoTicket !== normalizarTexto(departamento)
        ) {
            return false;
        }

        if (
            equipe &&
            departamentoTicket !== normalizarTexto(equipe)
        ) {
            return false;
        }

        return true;
    });


    const ticketsConversaoFiltrados = ticketsConversao.filter((ticket) => {
        if (prioridadeFiltro === "Todas") return true;

        return obterPrioridade(ticket) === prioridadeFiltro;
    });


    const prioridades = [
        {
            nome: "P1 Baixa",
            resolvidos: 0,
            transferidos: 0,
            badgeStyle: {
                backgroundColor: "#E6F4EA",
                color: "#137333",
                border: "1px solid #34A853",
            },
        },
        {
            nome: "P2 Média",
            resolvidos: 0,
            transferidos: 0,
            badgeStyle: {
                backgroundColor: "#E8F0FE",
                color: "#1967D2",
                border: "1px solid #4285F4",
            },
        },
        {
            nome: "P3 Alto",
            resolvidos: 0,
            transferidos: 0,
            badgeStyle: {
                backgroundColor: "#FEF7E0",
                color: "#B06000",
                border: "1px solid #FBBC04",
            },
        },
        {
            nome: "P4 Crítico",
            resolvidos: 0,
            transferidos: 0,
            badgeStyle: {
                backgroundColor: "#FCE8E6",
                color: "#C5221F",
                border: "1px solid #EA4335",
            },
        },
    ];

    const dadosConversao = prioridades.map((item) => {
        const ticketsPrioridade = ticketsConversaoFiltrados.filter(
            (ticket) => obterPrioridade(ticket) === item.nome
        );

        return {
            ...item,
            resolvidos: ticketsPrioridade.filter(
                (ticket) =>
                    normalizarStatus(
                        ticket.idStatusTicketNavigation?.nome
                    ) === "concluido"
            ).length,
            transferidos: ticketsPrioridade.filter(
                (ticket) =>
                    normalizarStatus(
                        ticket.idStatusTicketNavigation?.nome
                    ) !== "concluido"
            ).length,
        };
    });


    const totalConversao = ticketsConversaoFiltrados.length;

    const resolvidosConversao = ticketsConversaoFiltrados.filter(
        (ticket) =>
            normalizarStatus(
                ticket.idStatusTicketNavigation?.nome
            ) === "concluido"
    ).length;

    const transferidosConversao = totalConversao - resolvidosConversao;

    const percentualResolvidosConversao = calcularPercentual(
        resolvidosConversao,
        totalConversao
    );

    const percentualTransferidosConversao = calcularPercentual(
        transferidosConversao,
        totalConversao
    );

    const maiorBarra = Math.max(
        ...dadosConversao.flatMap((item) => [
            item.resolvidos,
            item.transferidos,
        ]),
        1
    );


    // Dados para o gráfico horizontal quando uma prioridade é selecionada
    const prioridadeSelecionada = prioridadeFiltro !== "Todas"
        ? dadosConversao.find((item) => item.nome === prioridadeFiltro)
        : null;

    const maiorBarraHorizontal = Math.max(
        prioridadeSelecionada?.resolvidos || 0,
        prioridadeSelecionada?.transferidos || 0,
        1
    );

    /*
     * ESCALA DINÂMICA DO GRÁFICO HORIZONTAL
     *
     * Até 4 tickets, cada intervalo representa 1 ticket.
     * Acima disso, a escala aumenta automaticamente,
     * mantendo no máximo 4 intervalos.
     *
     * Exemplos:
     * 1 ticket  -> 0, 1
     * 2 tickets -> 0, 1, 2
     * 3 tickets -> 0, 1, 2, 3
     * 4 tickets -> 0, 1, 2, 3, 4
     * 5 tickets -> 0, 2, 4, 6, 8
     * 1000      -> 0, 250, 500, 750, 1000
     */

    const intervalosEixoHorizontal = Math.min(
        4,
        Math.max(1, maiorBarraHorizontal)
    );

    const passoEixoHorizontal = Math.max(
        1,
        Math.ceil(maiorBarraHorizontal / intervalosEixoHorizontal)
    );

    const limiteEixoHorizontal =
        passoEixoHorizontal * intervalosEixoHorizontal;

    const marcacoesEixoHorizontal = Array.from(
        { length: intervalosEixoHorizontal + 1 },
        (_, index) => passoEixoHorizontal * index
    );


    const card = (titulo, valor, icone, cor, detalhe) => (
        <div style={TelaN4Styles.card}>
            <div
                style={{
                    ...TelaN4Styles.cardBarra,
                    backgroundColor: cor,
                }}
            />

            <div style={TelaN4Styles.cardConteudo}>
                <div style={TelaN4Styles.cardTopo}>
                    <div
                        style={{
                            ...TelaN4Styles.cardIcone,
                            color: cor,
                        }}
                    >
                        {icone}
                    </div>

                    <div>
                        <p style={TelaN4Styles.cardTitulo}>{titulo}</p>
                        <h3 style={TelaN4Styles.cardValor}>{valor}</h3>
                    </div>
                </div>

                <p style={TelaN4Styles.cardDetalhe}>{detalhe}</p>
            </div>
        </div>
    );


    return (
        <div style={TelaN4Styles.pagina}>
            <Aside />

            <div style={TelaN4Styles.areaPrincipal}>
                <Header />

                <main style={TelaN4Styles.conteudo}>

                    <section style={TelaN4Styles.banner}>
                        <div style={TelaN4Styles.bannerIcone}>
                            <img
                                src={Group}
                                alt="Banner"
                                style={TelaN4Styles.bannerImagem}
                            />
                        </div>

                        <div style={TelaN4Styles.bannerTexto}>
                            <h2 style={TelaN4Styles.saudacao}>
                                Olá, {
                                    usuarioNome?.nome ||
                                    usuarioNome?.Nome ||
                                    usuarioNome?.name ||
                                    "Usuário"
                                }!
                            </h2>

                            <p style={TelaN4Styles.subtitulo}>
                                Visão Gerencial
                            </p>
                        </div>
                    </section>


                    {/* FILTROS PRINCIPAIS */}
                    <div style={TelaN4Styles.filtros}>

                        <div style={TelaN4Styles.filtro}>
                            <CalendarDays size={18} />

                            <div style={TelaN4Styles.filtroTexto}>
                                <span>Período</span>
                            </div>

                            <select
                                value={periodo}
                                onChange={(e) => setPeriodo(e.target.value)}
                                style={TelaN4Styles.selectFiltro}
                            >
                                <option value="7">Últimos 7 dias</option>
                                <option value="15">Últimos 15 dias</option>
                                <option value="30">Últimos 30 dias</option>
                                <option value="90">Últimos 90 dias</option>
                            </select>

                            <ChevronDown size={15} color="#204C9B" />
                        </div>


                        <div style={TelaN4Styles.filtro}>
                            <TriangleAlert size={18} />

                            <div style={TelaN4Styles.filtroTexto}>
                                <span>Departamento</span>
                            </div>

                            <select
                                value={departamento}
                                onChange={(e) => setDepartamento(e.target.value)}
                                style={TelaN4Styles.selectFiltro}
                            >
                                <option value="">Todas</option>
                                <option value="SOC">SOC</option>
                                <option value="NOC">NOC</option>
                            </select>

                            <ChevronDown size={15} color="#204C9B" />
                        </div>


                        <div style={TelaN4Styles.filtro}>
                            <UserRound size={18} />

                            <div style={TelaN4Styles.filtroTexto}>
                                <span>Equipe</span>
                            </div>

                            <select
                                value={equipe}
                                onChange={(e) => setEquipe(e.target.value)}
                                style={TelaN4Styles.selectFiltro}
                            >
                                <option value="">Todas</option>
                                <option value="SOC">SOC</option>
                                <option value="NOC">NOC</option>
                            </select>

                            <ChevronDown size={15} color="#204C9B" />
                        </div>

                    </div>


                    {carregando ? (
                        <p>Carregando dados...</p>
                    ) : (
                        <>
                            {/* CARDS */}
                            <section style={TelaN4Styles.cards}>
                                {card(
                                    "Total de tickets",
                                    totalTickets,
                                    <img
                                        src={tor}
                                        alt="Total de tickets"
                                        style={{
                                            width: 46,
                                            height: 46,
                                            objectFit: "contain",
                                        }}
                                    />,
                                    "#204C9B",
                                    `${ticketsFiltrados.length} tickets no período selecionado`
                                )}

                                {card(
                                    "Dentro do SLA",
                                    `${percentualSLA}%`,
                                    <img
                                        src={Fra}
                                        alt="Ícone de SLA"
                                        style={{
                                            width: 46,
                                            height: 46,
                                            objectFit: "contain",
                                        }}
                                    />,
                                    "#008577",
                                    `${ticketsDentroSLA.length} de ${totalTickets} tickets`
                                )}

                                {card(
                                    "Fora do SLA",
                                    ticketsForaSLA.length,
                                    <TriangleAlert size={46} strokeWidth={1.8} />,
                                    "#B00032",
                                    `${ticketsForaSLA.length} tickets com SLA excedido`
                                )}

                                <div style={TelaN4Styles.card}>
                                    <div
                                        style={{
                                            ...TelaN4Styles.cardBarra,
                                            backgroundColor: "#5145C8",
                                        }}
                                    />

                                    <div style={TelaN4Styles.cardConteudo}>
                                        <div style={TelaN4Styles.cardTopo}>
                                            <div
                                                style={{
                                                    ...TelaN4Styles.cardIcone,
                                                    height: 68,
                                                }}
                                            >
                                                <img
                                                    src={game}
                                                    alt="Ícone de conversão"
                                                    style={{
                                                        width: 46,
                                                        height: 46,
                                                        objectFit: "contain",
                                                    }}
                                                />
                                            </div>

                                            <div style={TelaN4Styles.cardConversaoDados}>
                                                <p
                                                    style={{
                                                        ...TelaN4Styles.cardTitulo,
                                                        textAlign: "center",
                                                        marginBottom: 2,
                                                    }}
                                                >
                                                    Taxa de conversão
                                                </p>

                                                <div style={TelaN4Styles.cardConversaoLinha}>
                                                    <span style={TelaN4Styles.cardConversaoPerc}>
                                                        {percentualTransferidos}%
                                                    </span>

                                                    <span style={TelaN4Styles.cardConversaoTexto}>
                                                        Transferindo ({ticketsTransferidos.length})
                                                    </span>
                                                </div>

                                                <div style={TelaN4Styles.cardConversaoDivisor} />

                                                <div style={TelaN4Styles.cardConversaoLinha}>
                                                    <span style={TelaN4Styles.cardConversaoPerc}>
                                                        {percentualResolvidos}%
                                                    </span>

                                                    <span style={TelaN4Styles.cardConversaoTexto}>
                                                        Resolvidos ({ticketsResolvidos.length})
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>


                            {/* GRÁFICOS SUPERIORES */}
                            <section style={TelaN4Styles.graficosTopo}>

                                <div style={TelaN4Styles.graficosEsquerda}>

                                    {/* VOLUME POR DEPARTAMENTO */}
                                    <div style={TelaN4Styles.painel}>
                                        <div style={TelaN4Styles.painelTitulo}>
                                            <strong>
                                                Volume de chamada por departamento
                                            </strong>

                                            <div style={TelaN4Styles.legenda}>
                                                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                    <i style={TelaN4Styles.soc} /> SOC
                                                </span>

                                                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                    <i style={TelaN4Styles.noc} /> NOC
                                                </span>
                                            </div>
                                        </div>

                                        <div style={TelaN4Styles.volumeWrapper}>
                                            <div style={TelaN4Styles.eixoYVolume}>
                                                <span>{Math.max(...dadosVolume.map((i) => Math.max(i.soc, i.noc)), 1)}</span>
                                                <span>75%</span>
                                                <span>50%</span>
                                                <span>0</span>
                                            </div>

                                            <div style={TelaN4Styles.areaBarrasVolume}>
                                                <div style={TelaN4Styles.barras}>
                                                    <div style={TelaN4Styles.linhasGradeVolume}>
                                                        <div style={TelaN4Styles.linhaGrade} />
                                                        <div style={TelaN4Styles.linhaGrade} />
                                                        <div style={TelaN4Styles.linhaGrade} />
                                                        <div
                                                            style={{
                                                                ...TelaN4Styles.linhaGrade,
                                                                backgroundColor: "transparent",
                                                            }}
                                                        />
                                                    </div>

                                                    {dadosVolume.map((item) => {
                                                        const maior = Math.max(
                                                            ...dadosVolume.map((i) =>
                                                                Math.max(i.soc, i.noc)
                                                            ),
                                                            1
                                                        );

                                                        return (
                                                            <div
                                                                style={TelaN4Styles.grupoBarras}
                                                                key={item.nome}
                                                            >
                                                                <div style={TelaN4Styles.barrasColunas}>
                                                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                                        <span style={TelaN4Styles.valorBarra}>
                                                                            {item.soc}
                                                                        </span>

                                                                        <div
                                                                            style={{
                                                                                ...TelaN4Styles.barra,
                                                                                height: `${Math.max((item.soc / maior) * 92, 3)}px`,
                                                                                backgroundColor: "#35B2A7",
                                                                            }}
                                                                        />
                                                                    </div>

                                                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                                        <span style={TelaN4Styles.valorBarra}>
                                                                            {item.noc}
                                                                        </span>

                                                                        <div
                                                                            style={{
                                                                                ...TelaN4Styles.barra,
                                                                                height: `${Math.max((item.noc / maior) * 92, 3)}px`,
                                                                                backgroundColor: "#1A5BB8",
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>

                                                <div style={TelaN4Styles.linhaNomesVolume}>
                                                    {dadosVolume.map((item) => (
                                                        <span
                                                            key={item.nome}
                                                            style={TelaN4Styles.nomeBarra}
                                                        >
                                                            {item.nome}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>


                                    {/* EVOLUÇÃO MENSAL */}
                                    <div style={TelaN4Styles.painel}>
                                        <strong style={TelaN4Styles.tituloPainel}>
                                            Evolução mensal (total de tickets abertos)
                                        </strong>

                                        <svg
                                            viewBox="0 0 600 155"
                                            style={TelaN4Styles.graficoLinha}
                                            preserveAspectRatio="none"
                                        >
                                            <line
                                                x1="45"
                                                y1="12"
                                                x2="45"
                                                y2="122"
                                                stroke="#DCE5EF"
                                                strokeWidth="1"
                                            />

                                            {[24, 52, 80, 106, 122].map((y, idx) => (
                                                <line
                                                    key={idx}
                                                    x1="45"
                                                    y1={y}
                                                    x2="585"
                                                    y2={y}
                                                    stroke="#DCE5EF"
                                                    strokeWidth="1"
                                                />
                                            ))}

                                            {pontosNoc.map((p) => (
                                                <line
                                                    key={p.mes}
                                                    x1={p.x}
                                                    y1="12"
                                                    x2={p.x}
                                                    y2="122"
                                                    stroke="#DCE5EF"
                                                    strokeWidth="1"
                                                />
                                            ))}

                                            <path
                                                d={caminhoNoc}
                                                fill="none"
                                                stroke="#1A5BB8"
                                                strokeWidth="2.5"
                                            />

                                            <path
                                                d={caminhoSoc}
                                                fill="none"
                                                stroke="#35B2A7"
                                                strokeWidth="2.5"
                                            />

                                            {pontosNoc.map((p, i) => (
                                                <circle
                                                    key={`noc-${i}`}
                                                    cx={p.x}
                                                    cy={p.y}
                                                    r="3.5"
                                                    fill="#1A5BB8"
                                                />
                                            ))}

                                            {pontosSoc.map((p, i) => (
                                                <circle
                                                    key={`soc-${i}`}
                                                    cx={p.x}
                                                    cy={p.y}
                                                    r="3.5"
                                                    fill="#35B2A7"
                                                />
                                            ))}

                                            {pontosNoc.map((p, i) => (
                                                <text
                                                    key={`valor-noc-${i}`}
                                                    x={p.x}
                                                    y={p.y - 9}
                                                    fontSize="10"
                                                    fontWeight="700"
                                                    fill="#1A5BB8"
                                                    textAnchor="middle"
                                                >
                                                    {p.valor}
                                                </text>
                                            ))}

                                            {pontosSoc.map((p, i) => (
                                                <text
                                                    key={`valor-soc-${i}`}
                                                    x={p.x}
                                                    y={p.y + 15}
                                                    fontSize="10"
                                                    fontWeight="700"
                                                    fill="#23998F"
                                                    textAnchor="middle"
                                                >
                                                    {p.valor}
                                                </text>
                                            ))}

                                            {pontosNoc.map((p) => (
                                                <text
                                                    key={`label-${p.mes}`}
                                                    x={p.x}
                                                    y="142"
                                                    fontSize="11"
                                                    fontWeight="700"
                                                    fill="#0B1B38"
                                                    textAnchor="middle"
                                                >
                                                    {p.mes}
                                                </text>
                                            ))}
                                        </svg>
                                    </div>

                                </div>


                                {/* COMPARATIVO SOC X NOC */}
                                <div style={TelaN4Styles.painel}>
                                    <strong
                                        style={{
                                            ...TelaN4Styles.tituloPainel,
                                            fontSize: 18,
                                        }}
                                    >
                                        Comparativo SOC x NOC
                                    </strong>

                                    <div style={TelaN4Styles.donutArea}>
                                        <div
                                            style={{
                                                ...TelaN4Styles.donut,
                                                background: `conic-gradient(
                                                    #35B2A7 0% ${percentualSOC}%,
                                                    #1A5BB8 ${percentualSOC}% 100%
                                                )`,
                                            }}
                                        >
                                            <div style={TelaN4Styles.donutCentro}>
                                                <strong style={{ fontSize: 22, color: "#1A5BB8" }}>
                                                    {totalDepartamentos}
                                                </strong>

                                                <span style={{ fontSize: 13, fontWeight: "600", color: "#1A5BB8" }}>
                                                    Total
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div style={TelaN4Styles.donutLegenda}>
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                                            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <div style={{ ...TelaN4Styles.soc, width: 18, height: 18 }} />
                                                SOC
                                            </span>

                                            <span style={{ flex: 1, height: 1, backgroundColor: "#4A6FA5" }} />

                                            <span>{percentualSOC}% ({totalSOC})</span>
                                        </div>

                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                                            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <div style={{ ...TelaN4Styles.noc, width: 18, height: 18 }} />
                                                NOC
                                            </span>

                                            <span style={{ flex: 1, height: 1, backgroundColor: "#4A6FA5" }} />

                                            <span>{percentualNOC}% ({totalNOC})</span>
                                        </div>
                                    </div>
                                </div>

                            </section>


                            {/* TAXA DE CONVERSÃO */}
                            <section style={TelaN4Styles.painel}>
                                <strong style={TelaN4Styles.tituloPainel}>
                                    Taxa de conversão
                                </strong>

                                <div style={TelaN4Styles.filtrosPequenos}>

                                    <div style={TelaN4Styles.filtroPequenoBox}>
                                        <span style={TelaN4Styles.filtroPequenoLabel}>
                                            Prioridade
                                        </span>

                                        <select
                                            value={prioridadeFiltro}
                                            onChange={(e) => setPrioridadeFiltro(e.target.value)}
                                            style={TelaN4Styles.selectPequeno}
                                        >
                                            <option value="Todas">Todas</option>
                                            <option value="P1 Baixa">P1 Baixa</option>
                                            <option value="P2 Média">P2 Média</option>
                                            <option value="P3 Alto">P3 Alto</option>
                                            <option value="P4 Crítico">P4 Crítico</option>
                                        </select>

                                        <ChevronDown size={14} color="#1B3B7B" />
                                    </div>


                                    <div style={TelaN4Styles.filtroPequenoBox}>
                                        <span style={TelaN4Styles.filtroPequenoLabel}>
                                            Data
                                        </span>

                                        <select
                                            value={dataConversao}
                                            onChange={(e) => setDataConversao(e.target.value)}
                                            style={TelaN4Styles.selectPequeno}
                                        >
                                            <option value="atual">Atual</option>
                                            <option value="7">Últimos 7 dias</option>
                                            <option value="30">Últimos 30 dias</option>
                                            <option value="90">Últimos 90 dias</option>
                                        </select>

                                        <ChevronDown size={14} color="#1B3B7B" />
                                    </div>

                                </div>


                                <div
                                    style={{
                                        ...TelaN4Styles.conversao,
                                        ...(prioridadeFiltro !== "Todas"
                                            ? {
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 24,
                                            }
                                            : {}),
                                    }}
                                >

                                    {/* GRÁFICO DE CONVERSÃO */}
                                    <div
                                        style={{
                                            ...TelaN4Styles.graficoConversaoWrapper,
                                            ...(prioridadeFiltro !== "Todas"
                                                ? {
                                                    flex: 1,
                                                    width: "68%",
                                                    minWidth: 0,
                                                    flexDirection: "column",
                                                    alignItems: "stretch",
                                                }
                                                : {}),
                                        }}
                                    >

                                        {prioridadeFiltro === "Todas" ? (
                                            <>
                                                {/* GRÁFICO ORIGINAL: TODAS AS PRIORIDADES */}
                                                <div style={TelaN4Styles.eixoY}>
                                                    <span>{maiorBarra}</span>
                                                    <span>75%</span>
                                                    <span>50%</span>
                                                    <span>25%</span>
                                                    <span>0</span>
                                                </div>

                                                <div style={TelaN4Styles.areaBarrasConversao}>
                                                    <div style={TelaN4Styles.graficoConversao}>
                                                        <div style={TelaN4Styles.linhasGrade}>
                                                            <div style={TelaN4Styles.linhaGrade} />
                                                            <div style={TelaN4Styles.linhaGrade} />
                                                            <div style={TelaN4Styles.linhaGrade} />
                                                            <div
                                                                style={{
                                                                    ...TelaN4Styles.linhaGrade,
                                                                    backgroundColor: "transparent",
                                                                }}
                                                            />
                                                        </div>

                                                        {dadosConversao.map((item) => (
                                                            <div
                                                                style={TelaN4Styles.grupoBarras}
                                                                key={item.nome}
                                                            >
                                                                <div
                                                                    style={{
                                                                        ...TelaN4Styles.barrasColunas,
                                                                        height: 140,
                                                                        gap: 10,
                                                                    }}
                                                                >
                                                                    {/* Resolvidos */}
                                                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                                        <span style={TelaN4Styles.valorBarra}>
                                                                            {item.resolvidos}
                                                                        </span>

                                                                        <div
                                                                            style={{
                                                                                ...TelaN4Styles.barra,
                                                                                width: 34,
                                                                                height: `${Math.max((item.resolvidos / maiorBarra) * 145, 3)}px`,
                                                                                backgroundColor: "#35B2A7",
                                                                            }}
                                                                        />
                                                                    </div>

                                                                    {/* Transferidos */}
                                                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                                                        <span style={TelaN4Styles.valorBarra}>
                                                                            {item.transferidos}
                                                                        </span>

                                                                        <div
                                                                            style={{
                                                                                ...TelaN4Styles.barra,
                                                                                width: 34,
                                                                                height: `${Math.max((item.transferidos / maiorBarra) * 145, 3)}px`,
                                                                                backgroundColor: "#1A5BB8",
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div style={TelaN4Styles.linhaBadgesConversao}>
                                                        {dadosConversao.map((item) => (
                                                            <div
                                                                key={item.nome}
                                                                style={{
                                                                    flex: 1,
                                                                    textAlign: "center",
                                                                }}
                                                            >
                                                                <span
                                                                    style={{
                                                                        ...TelaN4Styles.badgePrioridade,
                                                                        ...item.badgeStyle,
                                                                    }}
                                                                >
                                                                    {item.nome}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {/* GRÁFICO HORIZONTAL: PRIORIDADE ESPECÍFICA */}
                                                <div
                                                    style={{
                                                        width: "100%",
                                                        padding: "8px 8px 0 48px",
                                                        boxSizing: "border-box",
                                                    }}
                                                >
                                                    <span
                                                        style={{
                                                            ...TelaN4Styles.badgePrioridade,
                                                            ...prioridadeSelecionada?.badgeStyle,
                                                            display: "inline-block",
                                                            fontSize: 10,
                                                            padding: "3px 10px",
                                                            borderRadius: 20,
                                                            marginBottom: 8,
                                                        }}
                                                    >
                                                        {prioridadeFiltro}
                                                    </span>
                                                </div>

                                                <div
                                                    style={{
                                                        width: "100%",
                                                        paddingLeft: 48,
                                                        paddingRight: 12,
                                                        boxSizing: "border-box",
                                                    }}
                                                >
                                                    {/* Área das barras e linhas verticais */}
                                                    <div
                                                        style={{
                                                            position: "relative",
                                                            height: 220,
                                                            border: "1px solid #DCE2E8",
                                                            borderBottom: "none",
                                                            backgroundColor: "transparent",
                                                            boxSizing: "border-box",
                                                        }}
                                                    >
                                                        {/* Linhas verticais dinâmicas */}
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                inset: 0,
                                                                display: "grid",
                                                                gridTemplateColumns: `repeat(${intervalosEixoHorizontal}, 1fr)`,
                                                                pointerEvents: "none",
                                                            }}
                                                        >
                                                            {Array.from(
                                                                { length: intervalosEixoHorizontal },
                                                                (_, index) => (
                                                                    <div
                                                                        key={index}
                                                                        style={{
                                                                            borderLeft: "1px solid #DCE2E8",
                                                                            height: "100%",
                                                                        }}
                                                                    />
                                                                )
                                                            )}
                                                        </div>

                                                        {/* Barra de resolvidos */}
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: 32,
                                                                left: 0,
                                                                width: "100%",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 5,
                                                                zIndex: 1,
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    width: `${(prioridadeSelecionada?.resolvidos || 0) / limiteEixoHorizontal * 100}%`,
                                                                    height: 66,
                                                                    minWidth: prioridadeSelecionada?.resolvidos ? 2 : 0,
                                                                    backgroundColor: "#35B2A7",
                                                                    borderRadius: "0 4px 4px 0",
                                                                    transition: "width 0.3s ease",
                                                                }}
                                                            />

                                                            <strong
                                                                style={{
                                                                    color: "#1B3B7B",
                                                                    fontSize: 13,
                                                                    whiteSpace: "nowrap",
                                                                }}
                                                            >
                                                                {prioridadeSelecionada?.resolvidos || 0}
                                                            </strong>
                                                        </div>

                                                        {/* Barra de transferidos */}
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: 118,
                                                                left: 0,
                                                                width: "100%",
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 5,
                                                                zIndex: 1,
                                                            }}
                                                        >
                                                            <div
                                                                style={{
                                                                    width: `${(prioridadeSelecionada?.transferidos || 0) / limiteEixoHorizontal * 100}%`,
                                                                    height: 46,
                                                                    minWidth: prioridadeSelecionada?.transferidos ? 2 : 0,
                                                                    backgroundColor: "#1A5BB8",
                                                                    borderRadius: "0 4px 4px 0",
                                                                    transition: "width 0.3s ease",
                                                                }}
                                                            />

                                                            <strong
                                                                style={{
                                                                    color: "#1B3B7B",
                                                                    fontSize: 13,
                                                                    whiteSpace: "nowrap",
                                                                }}
                                                            >
                                                                {prioridadeSelecionada?.transferidos || 0}
                                                            </strong>
                                                        </div>
                                                    </div>

                                                    {/* Valores do eixo horizontal dinâmico */}
                                                    <div
                                                        style={{
                                                            display: "grid",
                                                            gridTemplateColumns: `repeat(${intervalosEixoHorizontal + 1}, 1fr)`,
                                                            marginTop: 10,
                                                            color: "#1B3B7B",
                                                            fontSize: 10,
                                                            fontWeight: 700,
                                                        }}
                                                    >
                                                        {marcacoesEixoHorizontal.map((marcacao, index) => (
                                                            <span
                                                                key={index}
                                                                style={{
                                                                    textAlign: index === 0
                                                                        ? "left"
                                                                        : index === marcacoesEixoHorizontal.length - 1
                                                                            ? "right"
                                                                            : "center",
                                                                }}
                                                            >
                                                                {Math.round(marcacao).toLocaleString("pt-BR")}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>


                                    {/* RESUMO COM DONUT */}
                                    <div
                                        style={{
                                            ...TelaN4Styles.conversaoResumo,
                                            ...(prioridadeFiltro !== "Todas"
                                                ? {
                                                    width: "30%",
                                                    minWidth: 190,
                                                    flexShrink: 0,
                                                }
                                                : {}),
                                        }}
                                    >
                                        <div
                                            style={{
                                                ...TelaN4Styles.donutPequeno,
                                                background: `conic-gradient(
                                                    #35B2A7 0% ${percentualResolvidosConversao}%,
                                                    #1A5BB8 ${percentualResolvidosConversao}% 100%
                                                )`,
                                            }}
                                        >
                                            <div style={TelaN4Styles.donutCentro}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                                    <img
                                                        src={game}
                                                        alt="Ícone Taxa de conversão"
                                                        style={{
                                                            width: 22,
                                                            height: 22,
                                                            objectFit: "contain",
                                                        }}
                                                    />

                                                    <strong style={{ fontSize: 19, color: "#0A1934" }}>
                                                        {percentualTransferidosConversao}%
                                                    </strong>
                                                </div>

                                                <span
                                                    style={{
                                                        fontSize: 9.5,
                                                        fontWeight: "700",
                                                        color: "#1B3B7B",
                                                        lineHeight: 1.2,
                                                    }}
                                                >
                                                    Transferidos para o próximo mês
                                                </span>
                                            </div>
                                        </div>


                                        <div style={TelaN4Styles.legendaConversaoLista}>
                                            <div style={TelaN4Styles.legendaConversaoItem}>
                                                <i
                                                    style={{
                                                        ...TelaN4Styles.soc,
                                                        backgroundColor: "#35B2A7",
                                                    }}
                                                />
                                                <span style={TelaN4Styles.legendaTraco} />
                                                <span>
                                                    Resolvidos no mesmo mês ({resolvidosConversao})
                                                </span>
                                            </div>

                                            <div style={TelaN4Styles.legendaConversaoItem}>
                                                <i
                                                    style={{
                                                        ...TelaN4Styles.noc,
                                                        backgroundColor: "#1A5BB8",
                                                    }}
                                                />
                                                <span style={TelaN4Styles.legendaTraco} />
                                                <span>
                                                    Transferidos para o próximo mês ({transferidosConversao})
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </section>
                        </>
                    )}

                </main>
            </div>
        </div>
    );
}
