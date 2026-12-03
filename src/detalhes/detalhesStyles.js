const detalhesStyles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    minHeight: 0,
    overflow: 'hidden',
    backgroundColor: '#F2F7FF',
    width: '100%',
    fontFamily: "'Noto Sans', 'Open Sans', sans-serif",
},
  corpo: {
    flex: 1,
    display: 'flex',
    alignItems: 'stretch',
    minHeight: 0,
    minWidth: 0,
    marginTop: 65,
},

content: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflowY: 'auto',
    overflowX: 'hidden',
    backgroundColor: '#F2F7FF',
    display: 'flex',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    marginLeft: 65,
    boxSizing: 'border-box',
},

conteudoInterno: {
    margin: '20px auto',
    width: '100%',
    maxWidth: 1200,
    minHeight: 'min-content',
    display: 'flex',
    flexDirection: 'column',
    gap: 'clamp(12px, 2vh, 20px)',
    padding: '0 15px 25px',
    boxSizing: 'border-box',
    flexShrink: 0,
},

  // Banner
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    padding: 'clamp(8px, 1.5vh, 15px) 25px',
    borderRadius: 8,
    background: 'linear-gradient(90deg, #deebff 0%, #7DB8FF 100%)',
    color: '#1B3A6B',
    flexShrink: 0,
  },
  bannerIcon: {
    width: 44,
    height: 44,
    flexShrink: 0,
  },
  tituloBanner: {
    fontSize: 'clamp(20px, 4vw, 30px)',
    fontWeight: 800,
    margin: 0,
  },
  idBanner: {
    fontSize: 'clamp(16px, 3vw, 22px)',
    fontWeight: 800,
    margin: 0,
  },

  // Linha do meio: imagem + informações
  linhaMeio: {
    display: 'flex',
    alignItems: 'stretch',
    gap: 20,
    flexWrap: 'wrap',
    width: '100%',
    flexShrink: 0,
},
  imagem: {
    flex: '1 1 380px',
    minWidth: 0,
    width: '100%',
    height: 250,
    objectFit: 'cover',
    borderRadius: 4,
    border: '2px solid #24406E',
    backgroundColor: '#B8BEC7',
    boxSizing: 'border-box',
},

infoCaixa: {
    flex: '1 1 380px',
    minWidth: 0,
    border: '2px solid #24406E',
    backgroundColor: '#fff',
    boxSizing: 'border-box',
},

  // Faixa azul-escura dos títulos
  faixaTitulo: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#24406E',
    padding: '8px 12px',
  },
  faixaTexto: {
    fontSize: 20,
    fontWeight: 700,
    color: '#fff',
    margin: 0,
  },
  status: {
    backgroundColor: '#D9822B',
    color: '#fff',
    borderRadius: 10,
    padding: '2px 8px',
    fontSize: 13,
  },

  // Células de informação
  linhaCelulas: {
    display: 'flex',
    borderBottom: '1px solid #24406E',
  },
  celulaEsquerda: {
    flex: 1,
    padding: '8px 12px',
    borderRight: '1px solid #24406E',
  },
  celulaDireita: {
    flex: 1,
    padding: '8px 12px',
  },
  label: {
    fontSize: 15,
    fontWeight: 700,
    color: '#24406E',
    margin: 0,
  },
  valor: {
    fontSize: 13,
    color: '#24406E',
    margin: '4px 0 0 0',
    overflowWrap: 'anywhere',
  },

  // Descrição
 descricaoCaixa: {
    width: '100%',
    flex: '0 0 auto',
    minHeight: 250,
    display: 'flex',
    flexDirection: 'column',
    border: '2px solid #24406E',
    backgroundColor: '#fff',
    boxSizing: 'border-box',
},

descricaoCorpo: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: 180,
    padding: 16,
    boxSizing: 'border-box',
},
  descricaoTexto: {
    fontSize: 15,
    color: '#24406E',
    margin: 0,
    flex: 1,
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
    whiteSpace: 'pre-wrap',
  },
  botaoArea: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  botaoEditar: {
    width: 150,
    height: 42,
    backgroundColor: '#1D63C9',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
},

containerAtribuir: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexWrap: 'wrap',
},

selectUsuario: {
    minWidth: '210px',
    padding: '11px 14px',
    border: '1px solid #CBD5E1',
    borderRadius: '8px',
    backgroundColor: '#FFFFFF',
    color: '#24406E',
    fontSize: '14px',
    fontWeight: '500',
    outline: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
},

botaoAtribuir: {
    width: 150,
    height: 42,
    padding: 0,
    backgroundColor: '#24406E',
    color: '#FFFFFF',
    border: 'none',
    borderRadius: 8,
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    boxShadow: '0 2px 5px rgba(36, 64, 110, 0.18)',
},
};
export default detalhesStyles;