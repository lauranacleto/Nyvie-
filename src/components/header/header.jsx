
import logo from "../../assets/logo.svg";
import notification from "../../assets/notification.svg";

import { useState } from "react";

import api from "../../../services/services.js";

import { styles } from "./headerStyleSheet.js";

import iconFinalizado from "../../assets/check.svg";
import iconAtualizacao from "../../assets/status.svg";
import iconAlerta from "../../assets/danger.svg";
import iconMensagem from "../../assets/message.svg";
import notificacaoAzul from "../../assets/notificacaoazul.svg";

const Header = () => {

    const [aberto, setAberto] = useState(false);
    const [notificacoes, setNotificacoes] = useState([]);

    // Escolhe o ícone conforme a descrição
    const obterAparenciaNotificacao = (descricao = "") => {

        const texto = descricao.toLowerCase();

        if (texto.includes("atualiz")) {
            return {
                icone: iconAtualizacao,
    
            };
        }

        if (texto.includes("atrib") || texto.includes("enviado") || texto.includes("adot")) {
            return {
                icone: iconMensagem,
            
            };
        }

        if (
            texto.includes("criad") ||
            texto.includes("feito") ||
            texto.includes("conclu")
        ) {
            return {
                icone: iconFinalizado,
            
            };
        }

        return {
            icone: iconAlerta,
            cor: "#C46E0C"
        };
    };

    // Formata a data recebida do Swagger
    const formatarDataNotificacao = (dataHora) => {

        if (!dataHora) return "";

        const data = new Date(dataHora);

        if (Number.isNaN(data.getTime())) return "";

        return data.toLocaleString("pt-BR", {
            dateStyle: "short",
            timeStyle: "short",
        });
    };

    // Busca as notificações na API
    const abrirNotificacoes = async () => {

        if (aberto) {
            setAberto(false);
            return;
        }

        setAberto(true);

        try {

            const resposta = await api.get("/Notificacao");

            const dados = Array.isArray(resposta.data)
                ? [...resposta.data]
                : [];

            // Coloca as mais recentes primeiro
            dados.sort((a, b) =>
                new Date(b.dataHora || 0).getTime() -
                new Date(a.dataHora || 0).getTime()
            );

            setNotificacoes(dados);

        } catch (error) {

            console.error(
                "Erro ao buscar notificações:",
                error.response?.data || error.message
            );

        }
    };

    return (
        <>

            {aberto && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.45)",
                        zIndex: 998
                    }}
                    onClick={() => setAberto(false)}
                />
            )}

            <header style={styles.header}>

                <h1 style={styles.logo}>
                    <img
                        src={logo}
                        alt="Logo"
                        style={{
                            width: 150,
                            height: 150,
                            marginRight: 8
                        }}
                    />
                </h1>

                <div style={styles.usuario}>

                    {/* Botão do sino */}
                    <button
                        onClick={abrirNotificacoes}
                        style={{
                            backgroundColor: "transparent",
                            border: "none",
                            padding: 0,
                            cursor: "pointer"
                        }}
                    >
                        <span style={styles.sino}>
                            <img
                                src={notification}
                                alt="Notificação"
                                style={{
                                    width: 24,
                                    height: 24
                                }}
                            />
                        </span>
                    </button>

                    {/* Painel de notificações */}
                    {aberto && (

                        <div style={styles.painelNotificacoes}>

                            <h3 style={styles.tituloNotificacoes}>

                                <img
                                    src={notificacaoAzul}
                                    alt="Notificações"
                                    style={{
                                        width: "24px",
                                        height: "24px",
                                        objectFit: "contain"
                                    }}
                                />

                                Notificações

                            </h3>

                            {notificacoes.length === 0 ? (

                                <p style={{
                                    marginLeft: 10,
                                    marginTop: 10
                                }}>
                                    Você não possui notificações.
                                </p>

                            ) : (

                                notificacoes.map((item, indice) => {

                                    const descricao =
                                        item.descricao ||
                                        "Atualização de ticket";

                                    const aparencia =
                                        obterAparenciaNotificacao(descricao);

                                    return (

                                        <div
                                            key={
                                                item.idNotificacao ||
                                                `${item.idTicket || "notificacao"}-${indice}`
                                            }
                                            style={styles.cardNotificacao}
                                        >

                                            {/* Ícone */}
                                            <div
                                                style={{
                                                    ...styles.iconeNotificacao,
                                                    backgroundColor: aparencia.cor
                                                }}
                                            >

                                                <img
                                                    src={aparencia.icone}
                                                    alt="Tipo de notificação"
                                                    style={{
                                                        width: "35px",
                                                        height: "35px",
                                                        objectFit: "contain"
                                                    }}
                                                />

                                            </div>

                                            {/* Informações */}
                                            <div style={styles.conteudoNotificacao}>

                                                <strong style={styles.tituloCard}>
                                                    {descricao}
                                                </strong>

                                                <p style={styles.mensagemNotificacao}>
                                                    {formatarDataNotificacao(item.dataHora)}
                                                </p>

                                            </div>

                                        </div>

                                    );

                                })

                            )}

                        </div>

                    )}

                    <div style={styles.avatar}></div>

                </div>

            </header>

        </>
    );
};

export default Header;
