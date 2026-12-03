
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import detalhesStyles from './detalhesStyles';

import Header from '../components/header/header';
import Aside from '../components/aside/aside';

import api from '../../services/services';
import iconTicket from '../assets/ticket.svg';

// Endereço da API, sem /api
const API_ORIGIN = api.defaults.baseURL.replace(/\/api\/?$/, '');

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

  // Cores dos status
  const corStatus = (nome) => {
    switch (nome?.toLowerCase()) {
      case "pendente":
        return "#AF0025";

      case "em adoção":
      case "em adocao":
        return "#C46E0C";

      case "em andamento":
        return "#C9A801";

      case "concluído":
      case "concluido":
        return "#026C60";

      default:
        return "#64748B";
    }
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

  useEffect(() => {
    buscarTicket();
  }, [id]);

  // Navegar para edição
  function editarTicket() {
    navigate(`/editarTicket/${ticket.idTicket}`);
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
                <section style={detalhesStyles.banner}>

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
                          {ticket.idStatusTicketNavigation.nome}
                        </span>
                      )}

                    </div>


                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>

                        <p style={detalhesStyles.label}>
                          Cliente:
                        </p>

                        <p style={detalhesStyles.valor}>
                          {ticket.idClienteNavigation?.nome || 'Não informado'}
                        </p>

                      </div>


                      <div style={detalhesStyles.celulaDireita}>

                        <p style={detalhesStyles.label}>
                          Telefone:
                        </p>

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

                        <p style={detalhesStyles.label}>
                          Responsável:
                        </p>

                        <p style={detalhesStyles.valor}>
                          {ticket.idUsuarioNavigation?.nome || 'Não informado'}
                        </p>

                      </div>


                      <div style={detalhesStyles.celulaDireita}>

                        <p style={detalhesStyles.label}>
                          Categoria:
                        </p>

                        <p style={detalhesStyles.valor}>
                          {ticket.idDepartamentoNavigation?.nome || 'Não informado'}
                        </p>

                      </div>

                    </div>


                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>

                        <p style={detalhesStyles.label}>
                          Data de entrega:
                        </p>

                        <p style={detalhesStyles.valor}>
                          {ticket.dataEntrega
                            ? formatarData(ticket.dataEntrega)
                            : ticket.sla || 'Não informado'}
                        </p>

                      </div>


                      <div style={detalhesStyles.celulaDireita}>

                        <p style={detalhesStyles.label}>
                          Data Solicitação:
                        </p>

                        <p style={detalhesStyles.valor}>
                          {formatarData(ticket.dataHora)}
                        </p>

                      </div>

                    </div>


                    {/* Prioridade */}
                    <div style={detalhesStyles.linhaCelulas}>

                      <div style={detalhesStyles.celulaEsquerda}>

                        <p style={detalhesStyles.label}>
                          Prioridade:
                        </p>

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


                    {/* Botão editar */}
                    <div style={detalhesStyles.botaoArea}>

                      <button
                        type="button"
                        style={detalhesStyles.botaoEditar}
                        onClick={editarTicket}
                      >
                        Editar
                      </button>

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
