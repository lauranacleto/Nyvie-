
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

import detalhesStyles from './detalhesStyles';

import Header from '../components/header/header';
import Aside from '../components/aside/aside';

import api from '../../services/services';
import Swal from 'sweetalert2';
import { notificarTicketAtribuido } from '../../services/notificacaoService.js';

import iconTicket from '../assets/ticket.svg';
import historicoIcon from '../assets/atualização.svg';

// Endereço da API, sem /api
const API_ORIGIN = api.defaults.baseURL.replace(/\/api\/?$/, '');

// Normalizar status
function normalizarStatus(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

// Exibir Pendente como Não atribuído
function nomeStatusExibicao(nome = '') {
  if (normalizarStatus(nome) === 'pendente') {
    return 'Não atribuído';
  }

  return nome;
}

// Formatar data
function formatarData(valor) {
  if (!valor) return 'Não informado';

  const data = new Date(valor);

  if (isNaN(data.getTime())) return valor;

  return data.toLocaleDateString('pt-BR');
}

// Montar endereço da imagem
function obterImagem(imagem) {
  if (!imagem) return null;

  if (imagem.startsWith('http://') || imagem.startsWith('https://')) {
    return imagem;
  }

  return `${API_ORIGIN}/imagens/${encodeURIComponent(imagem)}`;
}

export default function Detalhes() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const [usuarios, setUsuarios] = useState([]);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState('');
  const [idStatus, setIdStatus] = useState('');

  // Identificar usuário logado
  const token = localStorage.getItem('token');

  let usuarioLogadoId = null;

  try {
    if (token) {
      usuarioLogadoId = jwtDecode(token).jti;
    }
  } catch (error) {
    console.error('Erro ao decodificar token:', error);
  }

  // Identificar usuário logado na lista
  const usuarioLogado = usuarios.find(
    usuario => usuario.idUsuario === usuarioLogadoId
  );

  const cargoLogado = usuarioLogado?.idCargoNavigation?.nome
    ?.toLowerCase();

  // Filtrar usuários disponíveis
  const usuariosDisponiveis = usuarios.filter(usuario => {
    const cargo = usuario.idCargoNavigation?.nome?.toLowerCase();

    return (
      usuario.idUsuario !== usuarioLogadoId &&
      cargo !== 'supervisor' &&
      cargo !== 'gerente'
    );
  });

  // Verificar permissão para atribuir
  const statusAtual = normalizarStatus(
    ticket?.idStatusTicketNavigation?.nome
  );

  const podeAtribuir =
    cargoLogado &&
    cargoLogado !== 'n1' &&
    cargoLogado !== 'supervisor' &&
    cargoLogado !== 'gerente' &&
    statusAtual === 'pendente';

  // Buscar usuários
  async function buscarUsuarios() {
    try {
      const response = await api.get('/Usuario');
      setUsuarios(response.data);
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
    }
  }

  // Cores dos status
  const corStatus = (nome) => {
    const status = normalizarStatus(nome);

    if (status === 'pendente' || status === 'nao atribuido') {
      return '#AF0025';
    }

    if (status === 'em adocao') {
      return '#C46B02';
    }

    if (status === 'em andamento') {
      return '#C9A801';
    }

    if (status === 'concluido') {
      return '#026C60';
    }

    return '#64748B';
  };

  // Buscar ticket atualizado
  async function buscarTicket() {
    try {
      setCarregando(true);

      const response = await api.get(`/Ticket/${id}`);

      setTicket(response.data);

      console.log('Dados do ticket:', response.data);

    } catch (error) {
      console.error('Erro ao buscar ticket:', error);
      setTicket(null);

    } finally {
      setCarregando(false);
    }
  }

  // Buscar status Em adoção
  async function buscarStatus() {
    try {
      const response = await api.get('/StatusTicket');

      const statusAdocao = response.data.find(
        status => normalizarStatus(status.nome) === 'em adocao'
      );

      if (statusAdocao) {
        setIdStatus(statusAdocao.idStatusTicket);
      } else {
        console.error('Status Em adoção não encontrado.');
      }

    } catch (error) {
      console.error('Erro ao buscar status:', error);
    }
  }

  useEffect(() => {
    buscarTicket();
    buscarUsuarios();
    buscarStatus();
  }, [id]);

  // Atribuir ticket a outro usuário
  async function atribuirTicket() {
    if (!usuarioSelecionado) {
      Swal.fire({
        icon: 'warning',
        title: 'Responsável não selecionado',
        text: 'Selecione um usuário.',
        confirmButtonColor: '#1D68BE'
      });
      return;
    }

    if (!idStatus) {
      Swal.fire({
        icon: 'error',
        title: 'Status não encontrado',
        text: 'Não foi possível encontrar o status Em adoção.',
        confirmButtonColor: '#1D68BE'
      });
      return;
    }

    try {
      const formData = new FormData();

      formData.append('IdUsuario', usuarioSelecionado);
      formData.append('IdStatusTicket', idStatus);

      console.log('Dados enviados:');
      console.log('Usuário:', usuarioSelecionado);
      console.log('Status:', idStatus);

      await api.put(`/Ticket/${id}`, formData);

      const notificacaoEnviada = await notificarTicketAtribuido({
        idTicket: ticket.idTicket || id,
        idUsuarioDestino: usuarioSelecionado,
        nomeTicket: ticket.nome,
      });

      if (notificacaoEnviada) {
        console.log('Notificação de atribuição enviada com sucesso!');
      } else {
        console.warn('Ticket atribuído, mas a notificação não foi enviada.');
      }

      Swal.fire({
        icon: 'success',
        title: 'Ticket atribuído!',
        text: 'Ticket atribuído com sucesso!',
        confirmButtonColor: '#1D68BE'
      });

      setUsuarioSelecionado('');

      await buscarTicket();

    } catch (error) {
      console.error('Erro ao atribuir ticket:', error);
      console.error('Resposta da API:', error.response?.data);

      Swal.fire({
        icon: 'error',
        title: 'Erro ao atribuir ticket',
        text: typeof error.response?.data === 'string'
          ? error.response.data
          : 'Erro ao atribuir ticket.',
        confirmButtonColor: '#1D68BE'
      });
    }
  }

  // Navegar para edição
  function editarTicket() {
    navigate(`/editarTicket/${ticket.idTicket}`);
  }

  // Navegar para o histórico
  function verHistorico() {
    if (!ticket?.idTicket) return;

    navigate(`/historicoTicket/${ticket.idTicket}`);
  }

  return (
    <div style={detalhesStyles.container}>

      <Header />

      <div style={detalhesStyles.corpo}>

        <Aside />

        <main style={detalhesStyles.content}>

          <div style={detalhesStyles.conteudoInterno}>

            {carregando ? (

              <p style={detalhesStyles.mensagem}>
                Carregando ticket...
              </p>

            ) : !ticket ? (

              <p style={detalhesStyles.mensagem}>
                Não foi possível carregar o ticket.
              </p>

            ) : (

              <>

                {/* Banner do ticket */}
                <section
                  style={{
                    ...detalhesStyles.banner,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12
                    }}
                  >

                    <img
                      src={iconTicket}
                      alt=""
                      style={detalhesStyles.bannerIcon}
                    />

                    <div>

                      <h3 style={detalhesStyles.tituloBanner}>
                        {ticket.nome || 'Sem título'}
                      </h3>

                      <p style={detalhesStyles.idBanner}>
                        #{String(ticket.idTicket).slice(0, 8).toUpperCase()}
                      </p>

                    </div>

                  </div>

                  {/* Acesso ao histórico */}
                  <button
                    type="button"
                    onClick={verHistorico}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 9,
                      padding: '10px 16px',
                      border: '1px solid #D6E3EF',
                      borderRadius: 8,
                      backgroundColor: '#FFFFFF',
                      color: '#176B9A',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#EAF4FB';
                      e.currentTarget.style.borderColor = '#176B9A';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#FFFFFF';
                      e.currentTarget.style.borderColor = '#D6E3EF';
                    }}
                  >

                    <img
                      src={historicoIcon}
                      alt=""
                      style={{
                        width: 18,
                        height: 18,
                        objectFit: 'contain'
                      }}
                    />

                    Ver histórico

                  </button>

                </section>

                {/* Imagem e informações */}
                <div style={detalhesStyles.linhaMeio}>

                  {ticket.imagem ? (

                    <img
                      src={obterImagem(ticket.imagem)}
                      alt={ticket.nome}
                      style={{
                        ...detalhesStyles.imagem,
                        height: '250px',
                        minHeight: '250px',
                        maxHeight: '250px',
                        objectFit: 'cover'
                      }}
                      onError={(e) => {
                        console.error(
                          'Erro ao carregar imagem:',
                          e.currentTarget.src
                        );
                      }}
                    />

                  ) : (

                    <div style={detalhesStyles.imagem}>
                      Imagem não disponível
                    </div>

                  )}

                  {/* Informações */}
                  <div style={detalhesStyles.infoCaixa}>

                    {/* Informações do cliente */}
                    <div style={detalhesStyles.faixaTitulo}>

                      <h4 style={detalhesStyles.faixaTexto}>
                        Info. Cliente
                      </h4>

                      {ticket.idStatusTicketNavigation?.nome && (
                        <span
                          style={{
                            ...detalhesStyles.status,
                            backgroundColor: corStatus(ticket.idStatusTicketNavigation.nome),
                            color: "#FFFFFF",
                            fontWeight: "600",
                            padding: "5px 12px",
                            borderRadius: "6px",
                            display: "inline-block"
                          }}
                        >
                          {nomeStatusExibicao(ticket.idStatusTicketNavigation.nome)}
                        </span>
                      )}

                    </div>

                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>
                        <p style={detalhesStyles.label}>Cliente:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.idClienteNavigation?.nome || 'Não informado'}
                        </p>
                      </div>

                      <div style={detalhesStyles.celulaDireita}>
                        <p style={detalhesStyles.label}>Telefone:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.idClienteNavigation?.telefone || 'Não informado'}
                        </p>
                      </div>

                    </div>

                    {/* Informações do ticket */}
                    <div style={detalhesStyles.faixaTitulo}>
                      <h4 style={detalhesStyles.faixaTexto}>
                        Info. ticket
                      </h4>
                    </div>

                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>
                        <p style={detalhesStyles.label}>Responsável:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.idUsuarioNavigation?.nome || 'Não informado'}
                        </p>
                      </div>

                      <div style={detalhesStyles.celulaDireita}>
                        <p style={detalhesStyles.label}>Categoria:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.idDepartamentoNavigation?.nome || 'Não informado'}
                        </p>
                      </div>

                    </div>

                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>
                        <p style={detalhesStyles.label}>Data de entrega:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.dataEntrega
                            ? formatarData(ticket.dataEntrega)
                            : ticket.sla || 'Não informado'}
                        </p>
                      </div>

                      <div style={detalhesStyles.celulaDireita}>
                        <p style={detalhesStyles.label}>Data Solicitação:</p>
                        <p style={detalhesStyles.valor}>
                          {formatarData(ticket.dataHora)}
                        </p>
                      </div>

                    </div>

                    {/* Prioridade */}
                    <div style={detalhesStyles.linhaCelulas}>
                      <div style={detalhesStyles.celulaEsquerda}>
                        <p style={detalhesStyles.label}>Prioridade:</p>
                        <p style={detalhesStyles.valor}>
                          {ticket.idPrioridadeNavigation?.nome || 'Não informado'}
                        </p>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Descrição */}
                <section style={detalhesStyles.descricaoCaixa}>

                  <div style={detalhesStyles.faixaTitulo}>
                    <h4 style={detalhesStyles.faixaTexto}>
                      Descrição
                    </h4>
                  </div>

                  <div style={detalhesStyles.descricaoCorpo}>

                    <p style={detalhesStyles.descricaoTexto}>
                      {ticket.descricao || 'Sem descrição.'}
                    </p>

                    {/* Botões */}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      gap: 12,
                      marginBottom: 10,
                      flexWrap: 'wrap'
                    }}>

                      {/* Atribuir ticket */}
                      {podeAtribuir && (
                        <div style={detalhesStyles.containerAtribuir}>

                          <select
                            value={usuarioSelecionado}
                            onChange={(e) => setUsuarioSelecionado(e.target.value)}
                            style={detalhesStyles.selectUsuario}
                          >
                            <option value="">Selecionar responsável</option>

                            {usuariosDisponiveis.map(usuario => (
                              <option
                                key={usuario.idUsuario}
                                value={usuario.idUsuario}
                              >
                                {usuario.nome}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            style={detalhesStyles.botaoAtribuir}
                            onClick={atribuirTicket}
                          >
                            Atribuir ticket
                          </button>

                        </div>
                      )}

                      {/* Editar ticket */}
                      {normalizarStatus(ticket.idStatusTicketNavigation?.nome) !== 'concluido' && (
                        <button
                          type="button"
                          style={detalhesStyles.botaoEditar}
                          onClick={editarTicket}
                        >
                          Editar
                        </button>
                      )}

                    </div>

                  </div>
                </section>

              </>

            )}

          </div>
        </main>
      </div>
    </div>
  );
}
