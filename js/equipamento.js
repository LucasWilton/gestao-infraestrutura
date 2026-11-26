// Um equipamento que precisa de manutenção de tempos em tempos
class Equipamento {
  constructor(nome, local, ultimaManutencao, intervaloDias) {
    this.id = Date.now();
    this.nome = nome;
    this.local = local;
    this.ultimaManutencao = ultimaManutencao; // formato "2026-11-22"
    this.intervaloDias = Number(intervaloDias);
  }

  // Confere se a manutenção já passou do prazo:
  // data da última manutenção + intervalo em dias < hoje
  estaAtrasado() {
    const prazo = new Date(this.ultimaManutencao);
    prazo.setDate(prazo.getDate() + this.intervaloDias);
    return prazo < new Date();
  }
}