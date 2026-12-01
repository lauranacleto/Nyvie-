import api from "./services";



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
              Defina se o pedido é recorrente com base na descrição dos tickets e se eles se repetem:

              Use como critério o local e a quantidade de tickets com o mesmo problema

              ${JSON.stringify(listaTickets.map(ticket => ticket.descricao, ticket => ticket.idTicket))}

              retorne com apenas os recorrentes em uma lista dos tickets com a descriação e o seu id GUID

              a estrutura json deve manter o mesmo padrão enviado acima, desde a nomenclatura de campos até o tipo de dado de cada um deles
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

    const conteudo = resposta.data.choices[0].message.content;

    const json = conteudo.match(/```json\s*([\s\S]*?)\s*```/);

    if (json) {
      const ticketsRecorrentes = JSON.parse(json[1]);

      return ticketsRecorrentes;
    }

    return resposta.data.choices[0].message.content;
  } catch (erro) {
    console.error(erro);
    console.log("Resposta:", erro.response.data);
    console.log("Status:", erro.response.status);
    return "Erro ao gerar resumo.";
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
              Com base na descrição do ticket, gere uma descrição aprimorada e resumida apenas com as informações importantes como data, local, cliente e informações relevantes. Retorne em um texto string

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