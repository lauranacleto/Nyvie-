
import { useEffect, useRef, useState, useContext } from "react";
import { Camera } from "lucide-react";
import { criarTicketStyles } from "./criarTicket.js";
import iconeTicket from "../assets/ticket.svg";
import api from "../../services/services";
import { gerarDescricaoEPrioridadeTicket } from "../../services/IAServices.js";
import { registrarNotificacaoTicket } from "../../services/notificacaoService.js";
import Swal from "sweetalert2";
import Header from "../components/header/header.jsx";
import Aside from "../components/aside/aside.jsx";
import { UsuarioContext } from "../context/UsuarioContext.jsx";
import { jwtDecode } from "jwt-decode";

export default function CriarTicket() {

  const [titulo, setTitulo] = useState("");
  const [departamento, setDepartamento] = useState("");
  const [cliente, setCliente] = useState("");
  const [novoCliente, setNovoCliente] = useState("");
  const [telefone, setTelefone] = useState("");
  const [descricao, setDescricao] = useState("");
  const [previa, setPrevia] = useState(null);

  const [departamentos, setDepartamentos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [statusTickets, setStatusTicket] = useState([]);

  const [idStatusPendente, setIdStatusPendente] = useState("");
  const [prioridades, setPrioridades] = useState([]);

  const [clienteSelecionado, setClienteSelecionado] = useState(null);
  const [mostrarClientes, setMostrarClientes] = useState(false);
  const [mostrarCadastroCliente, setMostrarCadastroCliente] = useState(false);
  const [arquivo, setArquivo] = useState(null);
  const [idPrioridade, setIdPrioridade] = useState("");

  const { token, setToken } = useContext(UsuarioContext);

  const clientesFiltrados = clientes.filter((item) =>
    item.nome?.toLowerCase().includes(cliente.toLowerCase())
  );

  async function buscarDepartamentos() {
    try {
      const response = await api.get("/Departamento");
      const dados = await response.data;

      setDepartamentos(dados);
    } catch (error) {
      console.log("Erro ao buscar departamentos:", error);
    }
  }

  async function buscarClientes() {
    try {
      const response = await api.get("/Cliente");
      const dados = await response.data;

      setClientes(dados);
    } catch (error) {
      console.log("Erro ao buscar clientes:", error);
    }
  }

  async function buscarPrioridades() {
    try {
      const response = await api.get("/Prioridade");
      const dados = await response.data;

      setPrioridades(dados);
    } catch (error) {
      console.log("Erro ao buscar clientes:", error);
    }
  }

  async function buscarStatus() {
    try {
      const response = await api.get("/StatusTicket");
      const dados = await response.data;

      setStatusTicket(dados);
    } catch (error) {
      console.log("Erro ao buscar clientes:", error);
    }
  }

  

async function cadastrarCliente() {
  const nomeCliente = novoCliente.trim();
  const telefoneNumeros = telefone.replace(/\D/g, "");

  if (!nomeCliente) {
    Swal.fire({
      icon: "warning",
      title: "Nome obrigatório",
      text: "Informe o nome do cliente.",
      confirmButtonColor: "#1D68BE"
    });
    return;
  }

  if (telefoneNumeros.length < 10) {
    Swal.fire({
      icon: "warning",
      title: "Telefone inválido",
      text: "Informe um telefone válido.",
      confirmButtonColor: "#1D68BE"
    });
    return;
  }

  try {
    // 1. Cadastra o cliente
    const response = await api.post("/Cliente", {
      nome: nomeCliente,
      telefone: telefoneNumeros
    });

    console.log("Resposta POST Cliente:", response.data);

    // 2. Busca novamente a lista de clientes
    const respostaClientes = await api.get("/Cliente");

    const listaClientes = Array.isArray(respostaClientes.data)
      ? respostaClientes.data
      : respostaClientes.data?.data || [];

    // 3. Procura o cliente cadastrado pelo nome e telefone
    const clienteEncontrado = listaClientes.find((item) => {
      const nome = item.nome || item.Nome || "";
      const telefoneCliente = String(
        item.telefone || item.Telefone || ""
      ).replace(/\D/g, "");

      return (
        nome.trim().toLowerCase() === nomeCliente.toLowerCase() &&
        telefoneCliente === telefoneNumeros
      );
    });

    if (!clienteEncontrado) {
      throw new Error("Cliente cadastrado, mas não encontrado na lista.");
    }

    // 4. Recupera o ID verdadeiro
    const idCliente =
      clienteEncontrado.idCliente ||
      clienteEncontrado.IdCliente ||
      clienteEncontrado.id;

    const idZerado = "00000000-0000-0000-0000-000000000000";

    if (!idCliente || idCliente === idZerado) {
      throw new Error("O cliente foi encontrado, mas o ID retornado é inválido.");
    }

    // 5. Monta o objeto com o ID recuperado
    const clienteCriado = {
      ...clienteEncontrado,
      idCliente: idCliente
    };

    // 6. Atualiza os estados
    setClientes(listaClientes);
    setCliente(clienteCriado.nome || clienteCriado.Nome);
    setClienteSelecionado(clienteCriado);

    setNovoCliente("");
    setTelefone("");
    setMostrarCadastroCliente(false);
    setMostrarClientes(false);

    Swal.fire({
      icon: "success",
      title: "Cliente cadastrado!",
      text: "Cliente cadastrado e ID recuperado com sucesso!",
      confirmButtonColor: "#1D68BE"
    });

    console.log("Cliente selecionado:", clienteCriado);

  } catch (error) {
    console.error("Erro ao cadastrar ou buscar cliente:", error);

    Swal.fire({
      icon: "error",
      title: "Erro ao cadastrar cliente",
      text: error.message || "Não foi possível cadastrar ou localizar o cliente.",
      confirmButtonColor: "#1D68BE"
    });
  }
}



  useEffect(() => {
    const buscarIdsPadrao = async () => {
      try {
        const listaPrioridades = await api.get("/Prioridade");
        const listaStatus = await api.get("/StatusTicket");

        const prioridadeBaixa = listaPrioridades.data.find(
          p => p.nome?.toLowerCase() === "baixa"
        );

        const statusPendente = listaStatus.data.find(
          s => s.nome?.toLowerCase() === "pendente"
        );

        if (prioridadeBaixa) {
          setIdPrioridade(prioridadeBaixa.idPrioridade);
        }

        if (statusPendente) {
          setIdStatusPendente(statusPendente.idStatusTicket);
        }

      } catch (error) {
        console.error("Erro ao buscar IDs:", error.response?.data || error);
      }
    };

    buscarIdsPadrao();
  }, []);

  // Formatar telefone
  function formatarTelefone(valor) {
    const numeros = valor.replace(/\D/g, "").slice(0, 11);

    if (numeros.length <= 2) return numeros;

    if (numeros.length <= 6) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
    }

    if (numeros.length <= 10) {
      return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 6)}-${numeros.slice(6)}`;
    }

    return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
  }

  const inputArquivoRef = useRef(null);

  const s = criarTicketStyles;

  // Buscar departamentos e clientes
  useEffect(() => {
    buscarDepartamentos();
    buscarClientes();
    buscarPrioridades();
    buscarStatus();
  }, []);

  // Liberar URL da imagem
  useEffect(() => {
    return () => {
      if (previa) {
        URL.revokeObjectURL(previa);
      }
    };
  }, [previa]);

  // Escolher imagem
  function escolherImagem(e) {
    const imagemSelecionada = e.target.files?.[0];

    if (!imagemSelecionada) return;

    if (!imagemSelecionada.type.startsWith("image/")) {
      Swal.fire({
        icon: "warning",
        title: "Imagem inválida",
        text: "Selecione uma imagem válida.",
        confirmButtonColor: "#1D68BE"
      });
      e.target.value = "";
      return;
    }

    if (imagemSelecionada.size > 5 * 1024 * 1024) {
      Swal.fire({
        icon: "warning",
        title: "Arquivo muito grande",
        text: "A imagem deve ter no máximo 5 MB.",
        confirmButtonColor: "#1D68BE"
      });
      e.target.value = "";
      return;
    }

    setArquivo(imagemSelecionada);
    setPrevia(URL.createObjectURL(imagemSelecionada));
  }

  // Verifica se o identificador é um GUID válido
  function ehGuid(valor) {
    return (
      typeof valor === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor)
    );
  }

  // Enviar ticket
  async function funcEnviar(e) {
    e.preventDefault();

    const numeroTelefone = telefone.replace(/\D/g, "");

    if (!titulo.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Título obrigatório",
        text: "Digite o título do ticket.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    if (!departamento) {
      Swal.fire({
        icon: "warning",
        title: "Departamento obrigatório",
        text: "Selecione um departamento.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    if (!cliente.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Cliente obrigatório",
        text: "Informe o nome do cliente.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    if (!clienteSelecionado) {
      Swal.fire({
        icon: "warning",
        title: "Cliente inválido",
        text: "Selecione ou cadastre um cliente válido.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    if (numeroTelefone.length < 10) {
      Swal.fire({
        icon: "warning",
        title: "Telefone inválido",
        text: "Informe um telefone válido.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    if (!descricao.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Descrição obrigatória",
        text: "Descreva o problema.",
        confirmButtonColor: "#1D68BE"
      });
      return;
    }

    try {
      const usuario = jwtDecode(localStorage.getItem("token"));

      if (!idPrioridade || !idStatusPendente) {
        Swal.fire({
          icon: "error",
          title: "Dados não carregados",
          text: "Prioridade ou status não foram carregados.",
          confirmButtonColor: "#1D68BE"
        });
        return;
      }

      // Chamada da IA
      const resultadoIA = await gerarDescricaoEPrioridadeTicket(
        { descricao: descricao.trim() },
        prioridades
      );

      const descricaoGerada = resultadoIA.descricao;
      const prioridade = resultadoIA.prioridade;

      if (!descricaoGerada || !prioridade) {
        Swal.fire({
          icon: "error",
          title: "Erro na análise da IA",
          text: "Não foi possível gerar a descrição e identificar a prioridade.",
          confirmButtonColor: "#1D68BE"
        });
        return;
      }

      const idSugerido =
        prioridade.idPrioridade ??
        prioridade.IdPrioridade ??
        prioridade.id;

      // Abre o SweetAlert
      const resultado = await Swal.fire({
        title: "Análise da Inteligência Artificial",
        text: "A IA analisou o problema e sugeriu uma prioridade.",
        input: "select",
        inputOptions: Object.fromEntries(
          prioridades.map((item) => [
            item.idPrioridade,
            item.nome
          ])
        ),
        inputValue: idSugerido,
        inputPlaceholder: "Selecione uma prioridade",
        showCancelButton: true,
        confirmButtonText: "Confirmar prioridade",
        cancelButtonText: "Cancelar",
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
        inputValidator: (value) => {
          if (!value) {
            return "Selecione uma prioridade.";
          }
        }
      });

      if (!resultado.isConfirmed) {
        return;
      }

      const prioridadeFinal = resultado.value;

      setDescricao(descricaoGerada);

      const formData = new FormData();

      formData.append("Nome", titulo.trim());
      formData.append("Descricao", descricao.trim());
      formData.append("IdCliente", clienteSelecionado.idCliente);
      formData.append("IdUsuario", usuario.jti);
      formData.append("IdPrioridade", prioridadeFinal);
      formData.append("IdDepartamento", departamento);
      formData.append("IdStatusTicket", idStatusPendente);

      if (arquivo) {
        formData.append("Imagem", arquivo);
      }

      // Cadastra o ticket
      const response = await api.post("/Ticket", formData);

      console.log("Resposta do cadastro do ticket:", response.data);

      // Tenta recuperar o ID diretamente da resposta
      let idTicketCriado =
        response.data?.idTicket ||
        response.data?.IdTicket ||
        response.data?.ticket?.idTicket ||
        response.data?.ticket?.IdTicket ||
        response.data?.data?.idTicket ||
        response.data?.data?.IdTicket;

      // Só aceita a resposta se for um GUID válido
      if (!ehGuid(idTicketCriado) && ehGuid(response.data)) {
        idTicketCriado = response.data;
      }

      // Se não recebeu um GUID, procura o ticket cadastrado
      if (!ehGuid(idTicketCriado)) {
        try {
          const listaTickets = await api.get("/Ticket");

          const tickets = Array.isArray(listaTickets.data)
            ? listaTickets.data
            : Array.isArray(listaTickets.data?.data)
              ? listaTickets.data.data
              : [];

          const ticketEncontrado = tickets
            .filter((ticket) => {
              const nomeTicket = ticket.nome || ticket.Nome;

              const usuarioTicket =
                ticket.idUsuario ||
                ticket.IdUsuario ||
                ticket.idUsuarioNavigation?.idUsuario;

              const id =
                ticket.idTicket ||
                ticket.IdTicket;

              return (
                nomeTicket?.trim().toLowerCase() ===
                  titulo.trim().toLowerCase() &&
                String(usuarioTicket) === String(usuario.jti) &&
                ehGuid(id)
              );
            })
            .sort((a, b) =>
              new Date(b.dataHora || b.DataHora || 0).getTime() -
              new Date(a.dataHora || a.DataHora || 0).getTime()
            );

          idTicketCriado =
            ticketEncontrado[0]?.idTicket ||
            ticketEncontrado[0]?.IdTicket ||
            null;

        } catch (erroBuscaTicket) {
          console.error(
            "Não foi possível localizar o ID do ticket:",
            erroBuscaTicket.response?.data || erroBuscaTicket.message
          );
        }
      }

      // Envia a notificação somente se encontrou um GUID válido
      if (ehGuid(idTicketCriado)) {
        console.log("ID verdadeiro do ticket:", idTicketCriado);

        await registrarNotificacaoTicket({
          idTicket: idTicketCriado,
          idUsuario: usuario.jti,
          tipo: "Criar",
          descricao: `O ticket "${titulo.trim()}" foi criado.`
        });

      } else {
        console.error(
          "Ticket cadastrado, mas não foi possível recuperar seu GUID.",
          idTicketCriado
        );
      }

      Swal.fire({
        icon: "success",
        title: "Ticket cadastrado!",
        text: "Ticket cadastrado com sucesso!",
        confirmButtonColor: "#1D68BE"
      });

      setTitulo("");
      setDepartamento("");
      setCliente("");
      setClienteSelecionado(null);
      setMostrarClientes(false);
      setMostrarCadastroCliente(false);
      setTelefone("");
      setDescricao("");
      setPrevia(null);
      setArquivo(null);

    } catch (error) {
      console.error(
        "Erro ao cadastrar ticket:",
        error.response?.data || error.message
      );

      Swal.fire({
        icon: "error",
        title: "Erro ao cadastrar ticket",
        text: "Não foi possível cadastrar o ticket. Tente novamente.",
        confirmButtonColor: "#1D68BE"
      });
    }
  }

  return (
    <>
      <Header />
      <Aside />

      <main style={s.container}>

        <div style={s.banner}>
          <img src={iconeTicket} alt="" style={s.bannerIcone} />

          <h1 style={s.bannerTitulo}>
            Criar Ticket
          </h1>
        </div>

        <form style={s.card} onSubmit={funcEnviar}>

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
                aria-label="Adicionar foto"
              >
                <Camera size={20} color="#FFFFFF" />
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

            <div style={s.campos}>

              <div style={s.campoContainer}>
                <label htmlFor="titulo" style={s.label}>
                  Título:
                </label>

                <input
                  id="titulo"
                  type="text"
                  placeholder="Digite o título do ticket"
                  style={s.input}
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              </div>

              <div style={s.campoContainer}>
                <label htmlFor="departamento" style={s.label}>
                  Departamento:
                </label>

                <select
                  id="departamento"
                  style={s.input}
                  value={departamento}
                  onChange={(e) => setDepartamento(e.target.value)}
                >
                  <option value="">
                    Selecione o departamento
                  </option>

                  {departamentos.map((departamento) => (
                    <option
                      key={departamento.idDepartamento}
                      value={departamento.idDepartamento}
                    >
                      {departamento.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div style={s.linhaCampos}>

                <div style={{ ...s.campoCliente, position: "relative" }}>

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
                      setClienteSelecionado(null);
                      setMostrarCadastroCliente(false);
                      setMostrarClientes(valor.trim().length > 0);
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
                            onClick={() => {
                              setCliente(item.nome);
                              setClienteSelecionado(item);
                              setMostrarClientes(false);
                              setMostrarCadastroCliente(false);
                            }}
                            style={{
                              padding: "11px 12px",
                              cursor: "pointer",
                              borderBottom: "1px solid #EEEEEE"
                            }}
                          >
                            {item.nome}
                          </div>
                        ))}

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

                  {/* Mini tela de cadastro */}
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
                            value={telefone}
                            onChange={(e) =>
                              setTelefone(formatarTelefone(e.target.value))
                            }
                          />
                        </div>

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
                            style={{
                              backgroundColor: "#1D68BE",
                              border: "none",
                              borderRadius: "5px",
                              color: "#FFFFFF",
                              fontSize: "12px",
                              fontWeight: "600",
                              cursor: "pointer",
                              padding: "8px 15px"
                            }}
                          >
                            Cadastrar
                          </button>

                        </div>

                      </div>
                    )}

                </div>

                <div style={s.campoTelefone}>
                  <label htmlFor="telefone" style={s.labelMenor}>
                    Telefone:
                  </label>

                  <input
                    id="telefone"
                    type="tel"
                    placeholder="(11) 99999-9999"
                    style={s.input}
                    value={telefone}
                    onChange={(e) =>
                      setTelefone(formatarTelefone(e.target.value))
                    }
                  />
                </div>

              </div>
            </div>
          </div>

          {/* Descrição */}
          <div style={s.descricaoContainer}>
            <div style={s.descricaoBox}>

              <label htmlFor="descricao" style={s.descricaoCabecalho}>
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
                >
                  Enviar
                </button>
              </div>

            </div>
          </div>

        </form>
      </main>
    </>
  );
}
