import api from "./services";
import Swal from "sweetalert2";


const API_KEY = "";


export const gerarResumo = async (listaTickets) => {
  try {
    const ticketsParaIA = listaTickets.map((ticket) => ({
      descricao: ticket.descricao,
      idTicket: ticket.idTicket
    }));

    const resposta = await api.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "openai/gpt-oss-120b",
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `
Você é um analisador de recorrência de tickets de suporte técnico.

Sua tarefa é identificar tickets que representam o mesmo problema
ocorrido no mesmo local.

REGRAS OBRIGATÓRIAS:

1. Só considere um grupo recorrente quando houver DOIS OU MAIS tickets.
2. Os tickets precisam apresentar um problema semelhante.
3. Os tickets precisam mencionar um local proximo ou problemas muito parecidos.
4. Tickets com descrições diferentes não devem ser agrupados apenas por palavras parecidas.
5. Não considere todos os tickets recorrentes por padrão.
6. Não invente informações sobre problemas ou locais.
7. Retorne todos os tickets que pertencem a grupos que realmente atendem às regras.
8. Preserve exatamente o idTicket e a descricao originais.

RETORNE EXCLUSIVAMENTE um array JSON válido, sem Markdown,
sem explicações e sem texto adicional.

Formato:
[
  {
    "descricao": "Descrição original",
    "idTicket": "GUID original"
  }
]

Se não houver recorrências, retorne exatamente:
[]
            `
          },
          {
            role: "user",
            content: JSON.stringify(ticketsParaIA)
          }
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

    conteudo = conteudo
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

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

    // Valida os IDs retornados pela IA.
    const idsOriginais = new Set(
      ticketsParaIA.map((ticket) => String(ticket.idTicket))
    );

    const idsRetornados = new Set();

    return ticketsRecorrentes.filter((ticket) => {
      const id = String(ticket.idTicket);

      if (
        !idsOriginais.has(id) ||
        idsRetornados.has(id)
      ) {
        return false;
      }

      idsRetornados.add(id);
      return true;
    });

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

    // Pega a descrição gerada pela IA
    const descricaoGerada = resposta.data.choices[0].message.content.trim();

    // Exibe a confirmação
    return descricaoGerada;


  } catch (erro) {
    console.error(erro);
    return "Erro ao gerar descrição.";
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
    return null;
  }
};