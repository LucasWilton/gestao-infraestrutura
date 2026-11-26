const Armazenamento = {

  ler(chave) {
    const texto = localStorage.getItem(chave);
    if (texto === null) {
      return [];
    }
    return JSON.parse(texto);
  },

  salvar(chave, dados) {
    localStorage.setItem(chave, JSON.stringify(dados));
  }
};