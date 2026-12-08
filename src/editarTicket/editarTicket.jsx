import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Camera } from "lucide-react";
import Swal from "sweetalert2";

import {
  registrarNotificacaoTicket
} from "../../services/notificacaoService.js";

import { editarTicketStyles } from "./editarTicket.js";
import iconeTicket from "../assets/ticket.svg";
import api from "../../services/services";

import Header from "../components/header/header.jsx";
import Aside from "../components/aside/aside.jsx";

// Endereço do servidor
const API_ORIGIN = api.defaults.baseURL.replace(/\/api\/?$/, "");

// Formatar telefone
function formatarTelefone(valor) {
  const numeros = (valor || "").replace(/\D/g, "").slice(0, 11);

  if (numeros.length <= 2) return numeros;

  if (numeros.length <= 6) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  }

  if (numeros.length <= 10) {
    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
  }

  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

// Montar URL da imagem
function montarUrlImagem(imagem) {
  if (!imagem) return null;

  if (/^https?:\/\//i.test(imagem)) {
    return imagem;
  }

  return `${API_ORIGIN}/imagens/${encodeURIComponent(imagem)}`;
}

// Adicionar campos ao FormData
function adicionarCampo(formData, campo, valor) {
  if (valor !== null && valor !== undefined && valor !== "") {
    formData.append(campo, String(valor));
  }
}

// Normalizar texto para comparar status
function normalizarStatus(valor) {
  return String(valor || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export default function EditarTicket() {

  const { id } = useParams();
  const navigate = useNavigate();

  const inputArquivoRef = useRef(null);

  // Dados do ticket
  const [titulo, setTitulo] = useState("");
  const [idDepartamento, setIdDepartamento] = useState("");
  const [idCliente, setIdCliente] = useState("");
  const [descricao, setDescricao] = useState("");

  // Imagem
  const [arquivo, setArquivo] = useState(null);
  const [previa, setPrevia] = useState(null);

  // Cliente
  const [cliente, setCliente] = useState("");
  const [novoCliente, setNovoCliente] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");

  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [mostrarCadastroCliente, setMostrarCadastroCliente] = useState(false);

  // Dados originais
  const [ticketOriginal, setTicketOriginal] = useState(null);

  // Listas
  const [departamentos, setDepartamentos] = useState([]);
  const [clientes, setClientes] = useState([]);

  // Estados da tela
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [cadastrandoCliente, setCadastrandoCliente] = useState(false);
  const [erro, setErro] = useState(false);
  const [prioridades, setPrioridades] = useState([]);
  const [idPrioridade, setIdPrioridade] = useState("");
  const [statusTickets, setStatusTickets] = useState([]);
  const [idStatusTicket, setIdStatusTicket] = useState("");

  const s = editarTicketStyles;

  const nomesPrioridade = {
    baixa: "P1.Baixo",
    medio: "P2.Médio",
    médio: "P2.Médio",
    media: "P2.Médio",
    média: "P2.Médio",
    alta: "P3.Alto",
    critico: "P4.Crítico",
    crítico: "P4.Crítico",
    critica: "P4.Crítico",
    crítica: "P4.Crítico"
  };

  // Clientes filtrados pela pesquisa
  const clientesFiltrados = clientes.filter((item) =>
    item.nome?.toLowerCase().includes(cliente.toLowerCase())
  );

  // Cliente atualmente selecionado
  const clienteAtual = clientes.find(
    (c) => c.idCliente === idCliente
  );

  // Telefone do cliente selecionado
  const idClienteOriginal =
    ticketOriginal?.idCliente ||
    ticketOriginal?.idClienteNavigation?.idCliente;

  const telefoneAtual = clienteAtual?.telefone ||
    (idCliente === idClienteOriginal
      ? ticketOriginal?.idClienteNavigation?.telefone
      : "");

  // Carregar ticket, departamentos e clientes
  useEffect(() => {

    async function carregarDados() {
      try {
        setCarregando(true);
        setErro(false);

        const [
          resTicket,
          resDepartamentos,
          resClientes,
          resStatus,
          resPrioridades
        ] = await Promise.all([
          api.get(`/Ticket/${id}`),
          api.get("/Departamento"),
          api.get("/Cliente"),
          api.get("/StatusTicket"),
          api.get("/Prioridade")
        ]);

        const dados = resTicket.data;
        const listaDepartamentos = resDepartamentos.data || [];
        const listaClientes = resClientes.data || [];
        const listaPrioridades = resPrioridades.data || [];
        const listaStatus = resStatus.data || [];

        setTicketOriginal(dados);

        setDepartamentos(listaDepartamentos);
        setClientes(listaClientes);
        setStatusTickets(listaStatus);
        setPrioridades(listaPrioridades);

        // Título e descrição
        setTitulo(dados.nome || "");
        setDescricao(dados.descricao || "");

        // Departamento
        setIdDepartamento(
          dados.idDepartamento ||
          dados.idDepartamentoNavigation?.idDepartamento ||
          ""
        );

        // Prioridade
        setIdPrioridade(
          dados.idPrioridade ||
          dados.idPrioridadeNavigation?.idPrioridade ||
          ""
        );

        // Status
        setIdStatusTicket(
          dados.idStatusTicket ||
          dados.idStatusTicketNavigation?.idStatusTicket ||
          ""
        );

        // Cliente
        const clienteId =
          dados.idCliente ||
          dados.idClienteNavigation?.idCliente ||
          "";

        const clienteEncontrado = listaClientes.find(
          (c) => c.idCliente === clienteId
        );

        setIdCliente(clienteId);

        setCliente(
          dados.idClienteNavigation?.nome ||
          clienteEncontrado?.nome ||
          ""
        );

        // Imagem original
        if (dados.imagem) {
          setPrevia(montarUrlImagem(dados.imagem));
        }

      } catch (error) {
        console.error("Erro ao carregar ticket:", error);
        console.log("Resposta da API:", error.response?.data);
        setErro(true);
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();

  }, [id]);

  // Liberar URL da imagem temporária
  useEffect(() => {
    return () => {
      if (previa?.startsWith("blob:")) {
        URL.revokeObjectURL(previa);
      }
    };
  }, [previa]);

  // Selecionar cliente existente
  function selecionarCliente(item) {
    setIdCliente(item.idCliente);
    setCliente(item.nome);

    setMostrarClientes(false);
    setMostrarCadastroCliente(false);

    setNovoCliente("");
    setNovoTelefone("");
  }

  // Cadastrar novo cliente
  async function cadastrarCliente() {

    if (!novoCliente.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Campo obrigatório",
        text: "Informe o nome do cliente."
      });
      return;
    }

    const telefoneNumeros = novoTelefone.replace(/\D/g, "");

    if (telefoneNumeros.length < 10) {
      Swal.fire({
        icon: "warning",
        title: "Telefone inválido",
        text: "Informe um telefone válido."
      });
      return;
    }

    try {
      setCadastrandoCliente(true);

      // Cadastrar cliente na API
      const response = await api.post("/Cliente", {
        nome: novoCliente.trim(),
        telefone: telefoneNumeros
      });

      // Atualizar a lista de clientes
      const resClientes = await api.get("/Cliente");

      const listaAtualizada = Array.isArray(resClientes.data)
        ? resClientes.data
        : [];

      setClientes(listaAtualizada);

      // Tentar localizar o cliente cadastrado
      const clienteCriado =
        response.data?.idCliente
          ? response.data
          : listaAtualizada.find(
            (c) =>
              c.nome?.trim().toLowerCase() ===
              novoCliente.trim().toLowerCase() &&
              c.telefone?.replace(/\D/g, "") === telefoneNumeros
          );

      if (!clienteCriado?.idCliente) {
        await Swal.fire({
          icon: "warning",
          title: "Cliente cadastrado",
          text: "O cliente foi cadastrado, mas não foi possível identificá-lo na lista. Atualize a página e tente novamente."
        });
        return;
      }

      // Selecionar automaticamente o novo cliente
      setIdCliente(clienteCriado.idCliente);
      setCliente(clienteCriado.nome);

      setNovoCliente("");
      setNovoTelefone("");

      setMostrarClientes(false);
      setMostrarCadastroCliente(false);

      Swal.fire({
        icon: "success",
        title: "Sucesso!",
        text: "Cliente cadastrado com sucesso.",
        timer: 2000,
        showConfirmButton: false
      });

    } catch (error) {
      console.error("Erro ao cadastrar cliente:", error);
      console.log("Resposta da API:", error.response?.data);

      Swal.fire({
        icon: "error",
        title: "Erro ao cadastrar",
        text: "Não foi possível cadastrar o cliente."
      });

    } finally {
      setCadastrandoCliente(false);
    }
  }

  // Selecionar imagem
  function escolherImagem(e) {

    const imagemSelecionada = e.target.files?.[0];

    if (!imagemSelecionada) return;

    if (!imagemSelecionada.type.startsWith("image/")) {
      Swal.fire({
        icon: "warning",
        title: "Arquivo inválido",
        text: "Selecione uma imagem válida."
      });

      e.target.value = "";
      return;
    }

    if (imagemSelecionada.size > 5 * 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "Imagem muito grande",
        text: "A imagem deve ter no máximo 5 MB."
      });

      e.target.value = "";
      return;
    }

    setArquivo(imagemSelecionada);
    setPrevia(URL.createObjectURL(imagemSelecionada));
  }

  // Salvar alterações do ticket
  async function funcSalvar(e) {

    e.preventDefault();

    if (!titulo.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Campo obrigatório",
        text: "Digite o título do ticket."
      });
      return;
    }

    if (!idDepartamento) {
      Swal.fire({
        icon: "warning",
        title: "Campo obrigatório",
        text: "Selecione um departamento."
      });
      return;
    }

    if (!idStatusTicket) {
      Swal.fire({
        icon: "warning",
        title: "Campo obrigatório",
        text: "Selecione um status."
      });
      return;
    }

    if (!idCliente) {
      Swal.fire({
        icon: "warning",
        title: "Cliente não selecionado",
        text: "Selecione ou cadastre um cliente válido."
      });
      return;
    }

    if (!descricao.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Campo obrigatório",
        text: "Descreva o problema."
      });
      return;
    }

    try {

      setSalvando(true);

      // Identificar o status anterior
      const statusAnterior =
        ticketOriginal?.idStatusTicketNavigation?.nome ||
        statusTickets.find(
          (status) =>
            status.idStatusTicket ===
            (ticketOriginal?.idStatusTicket ||
              ticketOriginal?.idStatusTicketNavigation?.idStatusTicket)
        )?.nome ||
        "";

      // Identificar o novo status selecionado
      const novoStatus =
        statusTickets.find(
          (status) => status.idStatusTicket === idStatusTicket
        )?.nome || "";

      // Verificar se houve mudança para Concluído
      const estavaConcluido =
        normalizarStatus(statusAnterior).includes("conclu");

      const ficouConcluido =
        normalizarStatus(novoStatus).includes("conclu");

      const foiConcluidoAgora =
        !estavaConcluido && ficouConcluido;

      const formData = new FormData();

      // Dados principais
      formData.append("Nome", titulo.trim());
      formData.append("Descricao", descricao.trim());

      formData.append("IdCliente", idCliente);
      formData.append("IdDepartamento", idDepartamento);

      // Preservar responsável
      adicionarCampo(
        formData,
        "IdUsuario",
        ticketOriginal.idUsuario ||
        ticketOriginal.idUsuarioNavigation?.idUsuario
      );

      // Preservar prioridade
      adicionarCampo(
        formData,
        "IdPrioridade",
        idPrioridade
      );

      // Enviar status selecionado
      adicionarCampo(
        formData,
        "IdStatusTicket",
        idStatusTicket
      );

      // Enviar imagem somente se uma nova imagem foi escolhida
      if (arquivo) {
        formData.append("Imagem", arquivo);
      }

      // Atualizar ticket
      await api.put(`/Ticket/${id}`, formData);

      // Pega o usuário responsável pelo ticket
      const idUsuarioResponsavel =
        ticketOriginal.idUsuario ||
        ticketOriginal.idUsuarioNavigation?.idUsuario;

      // Registrar a notificação conforme a mudança de status
      await registrarNotificacaoTicket({

        idTicket: id,

        idUsuario: idUsuarioResponsavel,

        tipo: foiConcluidoAgora ? "Concluir" : "Editar",

        descricao: foiConcluidoAgora
          ? `O ticket "${titulo.trim()}" foi concluído.`
          : `O ticket "${titulo.trim()}" foi atualizado.`

      });

      // Confirmar atualização
      await Swal.fire({
        icon: "success",
        title: foiConcluidoAgora
          ? "Ticket concluído!"
          : "Ticket atualizado!",
        text: foiConcluidoAgora
          ? "O ticket foi concluído com sucesso."
          : "As alterações foram salvas com sucesso.",
        timer: 2000,
        showConfirmButton: false
      });

      // Retornar aos detalhes
      navigate(`/detalhes/${id}`, { replace: true });

    } catch (error) {

      console.error("Erro ao atualizar ticket:", error);
      console.log("Resposta da API:", error.response?.data);

      Swal.fire({
        icon: "error",
        title: "Erro ao atualizar",
        text: "Não foi possível atualizar o ticket. Tente novamente."
      });

    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Header />
      <Aside />

      <main style={s.container}>

        {carregando ? (

          <h2 style={s.bannerTitulo}>
            Carregando ticket...
          </h2>

        ) : erro ? (

          <h2 style={s.bannerTitulo}>
            Não foi possível carregar o ticket.
          </h2>

        ) : (

          <>
            {/* Banner */}
            <div style={s.banner}>

              <img
                src={iconeTicket}
                alt=""
                style={s.bannerIcone}
              />

              <h1 style={s.bannerTitulo}>
                Editar Ticket
              </h1>

            </div>

            <form style={s.card} onSubmit={funcSalvar}>

              <div style={s.topo}>

                {/* Imagem */}
                <div style={s.fotoWrapper}>

                  {previa ? (

                    <img
                      src={previa}
                      alt="Foto do problema"
                      style={s.foto}
                    />

                  ) : (

                    <div style={s.fotoVazia}>
                      Adicione uma foto do problema
                    </div>

                  )}

                  <button
                    type="button"
                    style={s.botaoCamera}
                    onClick={() => inputArquivoRef.current?.click()}
                    aria-label="Alterar foto"
                  >
                    <Camera
                      size={20}
                      color="#FFFFFF"
                    />
                  </button>

                  <input
                    ref={inputArquivoRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    style={s.inputArquivo}
                    onChange={escolherImagem}
                  />

                </div>

                {/* Campos */}
                <div style={s.campos}>

                  {/* Título */}
                  <div style={s.campoContainer}>

                    <label htmlFor="titulo" style={s.label}>
                      Título:
                    </label>

                    <input
                      id="titulo"
                      type="text"
                      maxLength={150}
                      placeholder="Digite o título do ticket"
                      style={s.input}
                      value={titulo}
                      onChange={(e) => setTitulo(e.target.value)}
                    />

                  </div>

                  {/* Departamento */}
                  <div style={s.campoContainer}>

                    <label htmlFor="departamento" style={s.label}>
                      Departamento:
                    </label>

                    <select
                      id="departamento"
                      style={s.input}
                      value={idDepartamento}
                      onChange={(e) => setIdDepartamento(e.target.value)}
                    >
                      <option value="">
                        Selecione o departamento
                      </option>

                      {departamentos.map((d) => (
                        <option
                          key={d.idDepartamento}
                          value={d.idDepartamento}
                        >
                          {d.nome}
                        </option>
                      ))}

                    </select>

                  </div>

                  {/* Cliente e telefone */}
                  <div style={s.linhaCampos}>

                    {/* Campo de cliente */}
                    <div
                      style={{
                        ...s.campoCliente,
                        position: "relative"
                      }}
                    >

                      <label htmlFor="cliente" style={s.label}>
                        Cliente:
                      </label>

                      <input
                        id="cliente"
                        type="text"
                        placeholder="Pesquise o cliente"
                        style={s.input}
                        value={cliente}
                        onChange={(e) => {

                          const valor = e.target.value;

                          setCliente(valor);
                          setIdCliente("");

                          setMostrarCadastroCliente(false);
                          setMostrarClientes(valor.trim().length > 0);

                          setNovoCliente(valor);

                        }}
                        onFocus={() => {

                          if (cliente.trim().length > 0) {
                            setMostrarClientes(true);
                          }

                        }}
                      />

                      {/* Sugestões de clientes */}
                      {mostrarClientes &&
                        cliente.trim().length > 0 &&
                        !mostrarCadastroCliente && (

                          <div style={{
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            border: "1px solid #D6E8FA",
                            borderRadius: "6px",
                            zIndex: 10,
                            maxHeight: "180px",
                            overflowY: "auto",
                            boxSizing: "border-box",
                            boxShadow: "0 3px 8px rgba(0,0,0,0.08)"
                          }}>

                            {clientesFiltrados.map((item) => (

                              <div
                                key={item.idCliente}
                                onClick={() => selecionarCliente(item)}
                                style={{
                                  padding: "11px 12px",
                                  cursor: "pointer",
                                  borderBottom: "1px solid #EEEEEE"
                                }}
                              >
                                {item.nome}
                              </div>

                            ))}

                            {/* Nenhum cliente encontrado */}
                            {clientesFiltrados.length === 0 && (

                              <>
                                <div style={{
                                  padding: "10px 12px",
                                  color: "#777777",
                                  fontSize: "13px"
                                }}>
                                  Nenhum cliente encontrado.
                                </div>

                                <div
                                  onClick={() => {

                                    setNovoCliente(cliente.trim());
                                    setMostrarClientes(false);
                                    setMostrarCadastroCliente(true);

                                  }}
                                  style={{
                                    padding: "11px 12px",
                                    cursor: "pointer",
                                    color: "#245B91",
                                    fontSize: "13px",
                                    fontWeight: "600",
                                    borderTop: "1px solid #EEEEEE"
                                  }}
                                >
                                  + Cadastrar "{cliente.trim()}" como novo cliente
                                </div>
                              </>

                            )}

                          </div>

                        )}

                      {/* Mini tela de cadastro de cliente */}
                      {mostrarCadastroCliente &&
                        cliente.trim().length > 0 &&
                        clientesFiltrados.length === 0 && (

                          <div style={{
                            position: "absolute",
                            top: "calc(100% + 6px)",
                            left: 0,
                            width: "100%",
                            backgroundColor: "#FFFFFF",
                            padding: "16px",
                            border: "1px solid #D6E8FA",
                            borderRadius: "8px",
                            zIndex: 20,
                            boxSizing: "border-box",
                            boxShadow: "0 5px 16px rgba(11, 27, 56, 0.12)"
                          }}>

                            <div style={{
                              borderBottom: "1px solid #E8EEF5",
                              paddingBottom: "10px",
                              marginBottom: "13px"
                            }}>

                              <h4 style={{
                                margin: 0,
                                color: "#1D68BE",
                                fontSize: "15px",
                                fontWeight: "600"
                              }}>
                                Cadastrar novo cliente
                              </h4>

                              <span style={{
                                fontSize: "12px",
                                color: "#233D6A"
                              }}>
                                Preencha os dados para continuar
                              </span>

                            </div>

                            {/* Nome */}
                            <div style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "6px",
                              marginBottom: "12px"
                            }}>

                              <label style={{
                                fontSize: "12px",
                                fontWeight: "600",
                                color: "#34445A"
                              }}>
                                Nome
                              </label>

                              <input
                                type="text"
                                style={{
                                  ...s.input,
                                  width: "100%",
                                  height: "36px",
                                  fontSize: "13px",
                                  boxSizing: "border-box",
                                  border: "1px solid #D5DFEA",
                                  borderRadius: "5px",
                                  padding: "0 10px"
                                }}
                                placeholder="Nome do cliente"
                                value={novoCliente}
                                onChange={(e) => setNovoCliente(e.target.value)}
                              />

                            </div>

                            {/* Telefone */}
                            <div style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "6px"
                            }}>

                              <label style={{
                                fontSize: "12px",
                                fontWeight: "600",
                                color: "#34445A"
                              }}>
                                Telefone
                              </label>

                              <input
                                type="tel"
                                style={{
                                  ...s.input,
                                  width: "100%",
                                  height: "36px",
                                  fontSize: "13px",
                                  boxSizing: "border-box",
                                  border: "1px solid #D5DFEA",
                                  borderRadius: "5px",
                                  padding: "0 10px"
                                }}
                                placeholder="(11) 99999-9999"
                                value={novoTelefone}
                                onChange={(e) =>
                                  setNovoTelefone(formatarTelefone(e.target.value))
                                }
                              />

                            </div>

                            {/* Botão cadastrar */}
                            <div style={{
                              display: "flex",
                              justifyContent: "flex-end",
                              alignItems: "center",
                              gap: "10px",
                              marginTop: "16px",
                              paddingTop: "11px",
                              borderTop: "1px solid #E8EEF5"
                            }}>

                              <button
                                type="button"
                                onClick={cadastrarCliente}
                                disabled={cadastrandoCliente}
                                style={{
                                  backgroundColor: "#1D68BE",
                                  border: "none",
                                  borderRadius: "5px",
                                  color: "#FFFFFF",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  cursor: cadastrandoCliente ? "not-allowed" : "pointer",
                                  padding: "8px 15px",
                                  opacity: cadastrandoCliente ? 0.7 : 1
                                }}
                              >
                                {cadastrandoCliente ? "Cadastrando..." : "Cadastrar"}
                              </button>

                            </div>

                          </div>

                        )}

                    </div>

                    {/* Telefone do cliente selecionado */}
                    <div style={s.campoTelefone}>

                      <label htmlFor="telefone" style={s.labelMenor}>
                        Telefone:
                      </label>

                      <input
                        id="telefone"
                        type="tel"
                        readOnly
                        placeholder="Telefone do cliente"
                        style={s.input}
                        value={formatarTelefone(telefoneAtual)}
                      />

                    </div>

                  </div>

                  {/* Prioridade e Status */}
                  <div
                    style={{
                      display: "flex",
                      gap: "24px",
                      width: "100%",
                      alignItems: "flex-start"
                    }}
                  >

                    {/* Prioridade */}
                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px"
                      }}
                    >
                      <label style={s.label}>
                        Prioridade:
                      </label>

                      <select
                        value={idPrioridade}
                        onChange={(e) => setIdPrioridade(e.target.value)}
                        style={{
                          ...s.input,
                          width: "100%",
                          boxSizing: "border-box"
                        }}
                      >
                        <option value="">Selecione</option>

                        {prioridades.map((p) => (
                          <option
                            key={p.idPrioridade}
                            value={p.idPrioridade}
                          >
                            {nomesPrioridade[p.nome?.toLowerCase()] || p.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Status */}
                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px"
                      }}
                    >
                      <label style={s.label}>
                        Status:
                      </label>

                      <select
                        value={idStatusTicket}
                        onChange={(e) => setIdStatusTicket(e.target.value)}
                        style={{
                          ...s.input,
                          width: "100%",
                          boxSizing: "border-box"
                        }}
                      >
                        <option value="">Selecione</option>

                        {statusTickets.map((status) => (
                          <option
                            key={status.idStatusTicket}
                            value={status.idStatusTicket}
                          >
                            {status.nome}
                          </option>
                        ))}
                      </select>
                    </div>

                  </div>

                </div>

              </div>

              {/* Descrição */}
              <div style={s.descricaoContainer}>

                <div style={s.descricaoBox}>

                  <label
                    htmlFor="descricao"
                    style={s.descricaoCabecalho}
                  >
                    Descrição
                  </label>

                  <div style={s.descricaoCorpo}>

                    <textarea
                      id="descricao"
                      style={s.textarea}
                      maxLength={512}
                      placeholder="Descreva o problema relatado pelo cliente"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                    />

                    <button
                      type="submit"
                      style={s.botaoEnviar}
                      disabled={salvando}
                    >
                      {salvando ? "Salvando..." : "Salvar alterações"}
                    </button>

                  </div>

                </div>

              </div>

            </form>

          </>

        )}

      </main>
    </>
  );
}