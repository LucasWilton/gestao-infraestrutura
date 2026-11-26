// Um chamado é um problema reportado em algum equipamento
class Chamado {
  constructor(equipamentoId, descricao, prioridade) {
    this.id = Date.now();
    this.equipamentoId = Number(equipamentoId); // liga o chamado ao equipamento
    this.descricao = descricao;
    this.prioridade = prioridade; // Baixa, Média ou Alta
    this.status = "Aberto";       // todo chamado começa aberto
    this.dataAbertura = new Date().toLocaleDateString("pt-BR");
  }
}