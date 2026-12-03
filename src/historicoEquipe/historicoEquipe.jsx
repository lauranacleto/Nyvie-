
import { useState, useEffect } from 'react';

import historicoStyles from '../historicoEquipe/historicoEquipe';

import Header from '../components/header/header';
import Aside from '../components/aside/aside';

import perfilAzul from '../assets/perfilAzul.svg';

import api, { apiPort } from '../../services/services';

function montarFuncionarios(usuarios) {
  return usuarios.map((usuario) => ({
    id: usuario.idUsuario,
    nome: usuario.nome,
    email: usuario.email,
    cargo: usuario.idCargoNavigation?.nome ?? '',
    imagem: usuario.imagem,
  }));
}

function montarHistorico(tickets) {
  const formatarNumero = (indice) => '#' + String(indice + 1).padStart(5, '0');
  const formatarData = (data) => new Date(data).toLocaleDateString('pt-BR');

  return tickets
    .map((ticket, indice) => ({ ticket, numero: formatarNumero(indice) }))
    .filter(({ ticket }) => ticket.idUsuario)
    .map(({ ticket, numero }) => {
      const nome = ticket.idUsuarioNavigation?.nome ?? 'Atendente';
      const concluido = ticket.idStatusTicketNavigation?.nome === 'Concluído';

      return concluido
        ? {
            id: ticket.idTicket,
            funcionarioId: ticket.idUsuario,
            tipo: 'concluido',
            titulo: `${nome} concluiu o ticket ${numero}`,
            detalhe: `O ticket ${numero} foi concluído e finalizado com sucesso.`,
            data: `Concluído em: ${formatarData(ticket.dataHora)}`,
            dataHora: ticket.dataHora,
          }
        : {
            id: ticket.idTicket,
            funcionarioId: ticket.idUsuario,
            tipo: 'atribuido',
            titulo: `O ticket ${numero} foi atribuído a ${nome}`,
            detalhe: `${nome} é responsável por este atendimento.`,
            data: `Atribuído em: ${formatarData(ticket.dataHora)}`,
            dataHora: ticket.dataHora,
          };
    })
    .sort((a, b) => new Date(b.dataHora) - new Date(a.dataHora));
}

export default function Historico() {

  const [selecionado, setSelecionado] = useState('todos');

  const [funcionarios, setFuncionarios] = useState([]);
  const [historico, setHistorico] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [ordemData, setOrdemData] = useState('recentes');
  const [menuAberto, setMenuAberto] = useState(null);

  async function buscarFuncionarios() {
    try {
      const response = await api.get('/Usuario');
      setFuncionarios(montarFuncionarios(response.data));
    } catch (error) {
      console.error('Erro ao buscar funcionários:', error);
      setErro('Não foi possível carregar os funcionários.');
    }
  }

  async function buscarHistorico() {
    try {
      const response = await api.get('/Ticket');
      setHistorico(montarHistorico(response.data));
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
      setErro('Não foi possível carregar o histórico.');
    }
  }

  useEffect(() => {
    async function carregarDados() {
      setCarregando(true);
      setErro('');

      try {
        const [responseFuncionarios, responseHistorico] =
          await Promise.all([
            api.get('/Usuario'),
            api.get('/Ticket')
          ]);

        setFuncionarios(montarFuncionarios(responseFuncionarios.data));
        setHistorico(montarHistorico(responseHistorico.data));

      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        setErro('Erro ao carregar os dados do histórico.');
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

  const funcionarioAtual = funcionarios.find(
    (func) => String(func.id) === String(selecionado)
  );

  const eventosDoFuncionario = selecionado === 'todos'
    ? historico
    : historico.filter(
        (evento) =>
          String(evento.funcionarioId) === String(selecionado)
      );

  const eventos = eventosDoFuncionario
    .filter((evento) => filtroTipo === 'todos' || evento.tipo === filtroTipo)
    .sort((a, b) =>
      ordemData === 'recentes'
        ? new Date(b.dataHora) - new Date(a.dataHora)
        : new Date(a.dataHora) - new Date(b.dataHora)
    );

  const menuEstilo = {
    position: 'absolute',
    top: '110%',
    right: 0,
    zIndex: 10,
    minWidth: 160,
    backgroundColor: '#FFFFFF',
    border: '1px solid #CBD5E1',
    borderRadius: 8,
    boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
    overflow: 'hidden',
  };

  const opcaoEstilo = (ativa) => ({
    display: 'block',
    width: '100%',
    padding: '10px 14px',
    border: 'none',
    textAlign: 'left',
    fontSize: 13,
    cursor: 'pointer',
    color: '#0F1E36',
    fontWeight: ativa ? '700' : '400',
    backgroundColor: ativa ? '#E8F0FB' : '#FFFFFF',
  });

  return (
    <div style={historicoStyles.container}>

      <Header />

      <div style={historicoStyles.corpo}>

        <Aside />

        <main style={historicoStyles.content}>

<<<<<<< HEAD
          <h2 style={historicoStyles.pageTitle}>
             Histórico da equipe
          </h2>
=======
         
>>>>>>> tti

          <div style={historicoStyles.painel}>

            <section style={historicoStyles.colunaEsquerda}>

              <div
                style={
                  selecionado === 'todos'
                    ? historicoStyles.cardSelecionado
                    : historicoStyles.card
                }
                onClick={() => setSelecionado('todos')}
              >
                <img
                  src={perfilAzul}
                  alt="Todos"
                  style={historicoStyles.foto}
                />

                <p style={historicoStyles.nomeTodos}>
                  Todos
                </p>
              </div>

              {funcionarios.map((func) => (

                <div
                  key={func.id}
                  style={
                    String(selecionado) === String(func.id)
                      ? historicoStyles.cardSelecionado
                      : historicoStyles.card
                  }
                  onClick={() => setSelecionado(func.id)}
                >

                  <div style={historicoStyles.foto}>
                    {func.imagem && (
                      <img
                        src={`https://localhost:${apiPort}/imagens/${func.imagem}`}
                        alt={func.nome}
                        style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                      />
                    )}
                  </div>

                  <div>
                    <p style={historicoStyles.nome}>
                      {func.nome}
                    </p>

                    <p style={historicoStyles.cargo}>
                      {func.cargo}
                    </p>
                  </div>

                </div>

              ))}

            </section>

            <section style={historicoStyles.colunaDireita}>

              <div style={historicoStyles.topoDireita}>

                <div>

                  {funcionarioAtual ? (

                    <div>
                      <p style={historicoStyles.nome}>
                        {funcionarioAtual.nome}
                      </p>

                      <p style={historicoStyles.cargo}>
                        {funcionarioAtual.email}
                      </p>
                    </div>

                  ) : (

                    <div>
                      <p style={historicoStyles.nome}>
                        Todos
                      </p>

                      <p style={historicoStyles.cargo}>
                        Histórico de toda a equipe
                      </p>
                    </div>

                  )}

                </div>

                <div style={historicoStyles.botoes}>

                  <div style={{ position: 'relative' }}>
                    <button
                      style={historicoStyles.botao}
                      onClick={() => setMenuAberto(menuAberto === 'filtrar' ? null : 'filtrar')}
                    >
                      Filtrar
                    </button>

                    {menuAberto === 'filtrar' && (
                      <div style={menuEstilo}>
                        {[
                          { valor: 'todos', rotulo: 'Todas as atividades' },
                          { valor: 'atribuido', rotulo: 'Atribuídos' },
                          { valor: 'concluido', rotulo: 'Concluídos' },
                        ].map((opcao) => (
                          <button
                            key={opcao.valor}
                            style={opcaoEstilo(filtroTipo === opcao.valor)}
                            onClick={() => {
                              setFiltroTipo(opcao.valor);
                              setMenuAberto(null);
                            }}
                          >
                            {opcao.rotulo}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div style={{ position: 'relative' }}>
                    <button
                      style={historicoStyles.botao}
                      onClick={() => setMenuAberto(menuAberto === 'data' ? null : 'data')}
                    >
                      Data
                    </button>

                    {menuAberto === 'data' && (
                      <div style={menuEstilo}>
                        {[
                          { valor: 'recentes', rotulo: 'Mais recentes' },
                          { valor: 'antigas', rotulo: 'Mais antigas' },
                        ].map((opcao) => (
                          <button
                            key={opcao.valor}
                            style={opcaoEstilo(ordemData === opcao.valor)}
                            onClick={() => {
                              setOrdemData(opcao.valor);
                              setMenuAberto(null);
                            }}
                          >
                            {opcao.rotulo}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

              </div>

              <div style={historicoStyles.lista}>

                {carregando ? (

                  <p style={historicoStyles.vazio}>
                    Carregando histórico...
                  </p>

                ) : erro ? (

                  <p style={historicoStyles.vazio}>
                    {erro}
                  </p>

                ) : eventos.length === 0 ? (

                  <p style={historicoStyles.vazio}>
                    Nenhuma atividade encontrada.
                  </p>

                ) : (

                  eventos.map((evento) => (

                    <div
                      key={evento.id}
                      style={
                        evento.tipo === 'atribuido'
                          ? historicoStyles.eventoAtribuido
                          : evento.tipo === 'concluido'
                          ? historicoStyles.eventoConcluido
                          : evento.tipo === 'atualizado'
                          ? historicoStyles.eventoAtualizado
                          : historicoStyles.eventoPrazo
                      }
                    >

                      <div>
                        <p style={historicoStyles.eventoTitulo}>
                          {evento.titulo}
                        </p>

                        <p style={historicoStyles.eventoDetalhe}>
                          {evento.detalhe}
                        </p>
                      </div>

                      <span style={historicoStyles.eventoData}>
                        {evento.data}
                      </span>

                    </div>

                  ))

                )}

              </div>

            </section>

          </div>

        </main>

      </div>

    </div>
  );
}
