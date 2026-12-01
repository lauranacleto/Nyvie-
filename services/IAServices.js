import api from "./services";
import Swal from "sweetalert2";


const API_KEY = "";

export const gerarResumo = async (listaTickets) => {
  try {
    const resposta = await api.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "openai/gpt-oss-120b",
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: `
              Identifique os tickets recorrentes considerando o local
              e a quantidade de tickets com o mesmo problema.

              Tickets:
              ${JSON.stringify(
                listaTickets.map(ticket => ({
                  descricao: ticket.descricao,
                  idTicket: ticket.idTicket
                }))
              )}

              ${JSON.stringify(listaTickets.map(ticket => ({ descricao: ticket.descricao, idTicket: ticket.idTicket })))}

              retorne com apenas os recorrentes em uma lista dos tickets com a descriação e o seu id GUID

              a estrutura json deve manter o mesmo padrão enviado acima, desde a nomenclatura de campos até o tipo de dado de cada um deles
            `,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    let conteudo = resposta.data.choices[0].message.content;

    // Remove possíveis blocos Markdown
    conteudo = conteudo
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    // Extrai o array JSON
    const inicio = conteudo.indexOf("[");
    const fim = conteudo.lastIndexOf("]");

    if (inicio === -1 || fim === -1) {
      throw new Error("A IA não retornou um array JSON válido.");
    }

    const ticketsRecorrentes = JSON.parse(
      conteudo.substring(inicio, fim + 1)
    );

    if (!Array.isArray(ticketsRecorrentes)) {
      throw new Error("A resposta da IA não é uma lista.");
    }

    return ticketsRecorrentes;

  } catch (erro) {
    console.error("Erro ao gerar recorrentes:", erro);
    throw erro;
  }
};

export const gerarPrioridadeTicket = async (ticket, listaPrioridades) => {
  try {
    const resposta = await api.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "openai/gpt-oss-120b",
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: `
              Com base na descrição do ticket, defina a prioridade do mesmo (baixa, média, alta ou crítica) com seu id respectivo na lista de prioridades fornecida. Retorne apenas o id da prioridade correspondente.

              Lista de prioridades: ${JSON.stringify(listaPrioridades)}
              Descrição: ${ticket.descricao}
            `,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

    return resposta.data.choices[0].message.content;
  } catch (erro) {
    console.error(erro);
    return "Erro ao gerar descrição de prioridade.";
  }
};


export const gerarDescricaoTicket = async (ticket) => {
  try {
    const resposta = await api.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "openai/gpt-oss-120b",
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: `
              Com base na descrição do ticket, gere uma descrição aprimorada e resumida apenas com as informações importantes como data, local, cliente e informações relevantes. Retorne em um texto string em formato de resumo evite a construção de listas e parágrafos.
              Evite colocar dois pontos (:) e evite colocar nomes de campos como "Nome", "Descrição" ou "Data" no texto final. Apenas coloque as informações relevantes em um texto corrido.
              Também evite colocar "Resumo: " ou "Resumo do ticket: " no início do texto final. Apenas coloque as informações relevantes em um texto corrido.
              Use como base as informações do ticket abaixo:

              Nome: ${ticket.nome}
              Descrição: ${ticket.descricao}
              Data: ${ticket.dataHora}
            `,
          },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
      },
    );

<<<<<<< HEAD
    return resposta.data.choices[0].message.content;
=======
    // Pega a descrição gerada pela IA
    const descricaoGerada = resposta.data.choices[0].message.content.trim();

    // Exibe a confirmação
    const confirmacao = await Swal.fire({
      title: 'Verificação da descrição',
      html: `
        <p>Por favor, verifique se a descrição gerada está de acordo com o esperado.</p>

        <div style="
          margin-top: 15px;
          padding: 15px;
          background: #f5f5f5;
          border-radius: 8px;
          text-align: left;
        ">
          <strong>Descrição gerada:</strong>
          <p style="margin-bottom: 0; white-space: pre-wrap;">${descricaoGerada.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Aprovar descrição',
      cancelButtonText: 'Revisar descrição',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33'
    });

    // Retorna somente se o usuário aprovar
    if (confirmacao.isConfirmed) {
      return descricaoGerada;
    }

    return null;
>>>>>>> 443cf60cab5187fbb5a052f86df78a423130d123

  } catch (erro) {
    console.error(erro);
    return "Erro ao gerar descrição.";
<<<<<<< HEAD
  }
};


export const gerarDescricaoEPrioridadeTicket = async (ticket, listaPrioridades) => {
  try {
    // Gera a descrição e identifica a prioridade
    const [descricao, prioridadeResposta] = await Promise.all([
      gerarDescricaoTicket(ticket),
      gerarPrioridadeTicket(ticket, listaPrioridades)
    ]);

    // Limpa a resposta da IA
    const prioridadeId = prioridadeResposta
      .replace(/```[a-z]*|```/gi, "")
      .trim()
      .replace(/^["']|["']$/g, "");

    // Localiza a prioridade correspondente na lista
    const prioridadeSelecionada = listaPrioridades.find(
      (p) => String(p.idPrioridade ?? p.IdPrioridade ?? p.id) === prioridadeId
    );

    if (!prioridadeSelecionada) {
      throw new Error("A IA retornou um ID de prioridade inválido.");
    }

    const nomePrioridade =
      prioridadeSelecionada.nome ??
      prioridadeSelecionada.Nome ??
      prioridadeSelecionada.nomePrioridade ??
      "Prioridade não identificada";

    // Exibe a confirmação
    const confirmacao = await Swal.fire({
      title: "Verificação do ticket",

      html: `
        <div style="
          text-align: left;
          margin-top: 15px;
        ">
          <div style="
            padding: 15px;
            background: #f5f5f5;
            border-radius: 8px;
            margin-bottom: 15px;
          ">
            <strong>Descrição gerada:</strong>
            <p style="
              margin-bottom: 0;
              margin-top: 8px;
              white-space: pre-wrap;
            ">${descricao.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>
          </div>
        </div>
      `,

      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Aprovar alterações",
      cancelButtonText: "Revisar novamente",
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33"
    });

    // Retorna os dados somente após aprovação
    if (confirmacao.isConfirmed) {
      return {
        descricao,
        prioridade: prioridadeSelecionada
      };
    }

    return null;

  } catch (erro) {
    console.error("Erro ao gerar descrição e prioridade:", erro);

    Swal.fire({
      title: "Erro",
      text: "Não foi possível gerar a descrição e identificar a prioridade.",
      icon: "error"
    });

    return null;
=======
>>>>>>> 443cf60cab5187fbb5a052f86df78a423130d123
  }
};