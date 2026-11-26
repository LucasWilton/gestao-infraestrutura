// elementos da página
const formEquip = document.getElementById("form-equipamento");
const tabelaEquip = document.getElementById("lista-equipamentos");
const formChamado = document.getElementById("form-chamado");
const tabelaChamados = document.getElementById("lista-chamados");
const selectEquip = document.getElementById("chamado-equipamento");


// ---------- utilitários ----------

// converte "2026-11-22" (formato salvo) para "22/11/2026" (padrão Brasil)
function formatarData(dataISO) {
  const partes = dataISO.split("-");
  if (partes.length !== 3) return dataISO;
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// devolve a data de hoje no formato "2026-11-23" (usa o horário local,
// pra não virar o dia errado à noite)
function hojeISO() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  const dia = String(hoje.getDate()).padStart(2, "0");
  return ano + "-" + mes + "-" + dia;
}


// ---------- painel ----------

function atualizarPainel() {
  const equipamentos = Armazenamento.ler("equipamentos");
  const chamados = Armazenamento.ler("chamados");

  let atrasados = 0;
  for (let i = 0; i < equipamentos.length; i++) {
    const eq = Object.assign(new Equipamento(), equipamentos[i]);
    if (eq.estaAtrasado()) atrasados++;
  }

  let abertos = 0;
  let andamento = 0;
  let resolvidos = 0;
  for (let i = 0; i < chamados.length; i++) {
    const status = chamados[i].status;
    if (status === "Aberto") abertos++;
    else if (status === "Em andamento") andamento++;
    else if (status === "Resolvido") resolvidos++;
  }

  document.getElementById("total-equipamentos").textContent = equipamentos.length;
  document.getElementById("total-atrasados").textContent = atrasados;
  document.getElementById("total-abertos").textContent = abertos;
  document.getElementById("total-andamento").textContent = andamento;
  document.getElementById("total-resolvidos").textContent = resolvidos;
}


// ---------- validações ----------

function validarEquipamento(nome, local, ultima, intervalo) {
  if (nome.trim().length < 2) {
    alert("Nome do equipamento muito curto (mínimo 2 letras).");
    return false;
  }
  if (local.trim().length < 2) {
    alert("Local muito curto (mínimo 2 letras).");
    return false;
  }
  if (new Date(ultima) > new Date()) {
    alert("A data da última manutenção não pode ser no futuro.");
    return false;
  }
  if (Number(intervalo) <= 0) {
    alert("O intervalo precisa ser maior que 0 dias.");
    return false;
  }
  return true;
}

function validarChamado(equipamentoId, descricao) {
  if (equipamentoId === "") {
    alert("Escolha um equipamento.");
    return false;
  }
  if (descricao.trim().length < 5) {
    alert("Descrição muito curta (mínimo 5 letras).");
    return false;
  }
  return true;
}


// ---------- equipamentos ----------

function mostrarEquipamentos() {
  const equipamentos = Armazenamento.ler("equipamentos");
  tabelaEquip.innerHTML = "";

  for (let i = 0; i < equipamentos.length; i++) {
    // recria o objeto pra conseguir usar o método estaAtrasado()
    const eq = Object.assign(new Equipamento(), equipamentos[i]);
    const atrasado = eq.estaAtrasado();

    tabelaEquip.innerHTML += `
      <tr class="${atrasado ? "linha-atrasada" : ""}">
        <td>${eq.nome}</td>
        <td>${eq.local}</td>
        <td>${formatarData(eq.ultimaManutencao)}</td>
        <td>${atrasado ? "⚠️ Atrasada" : "✅ Em dia"}</td>
        <td><button class="btn-excluir" onclick="excluirEquipamento(${eq.id})">Excluir</button></td>
      </tr>`;
  }

  atualizarPainel();
}

function excluirEquipamento(id) {
  if (!confirm("Excluir este equipamento? Os chamados dele também serão apagados.")) {
    return;
  }

  // guarda só os que NÃO têm o id excluído
  const equipamentos = Armazenamento.ler("equipamentos").filter(function (eq) {
    return eq.id !== id;
  });
  const chamados = Armazenamento.ler("chamados").filter(function (ch) {
    return ch.equipamentoId !== id;
  });

  Armazenamento.salvar("equipamentos", equipamentos);
  Armazenamento.salvar("chamados", chamados);

  mostrarEquipamentos();
  preencherSelectEquipamentos();
  mostrarChamados();
}

formEquip.addEventListener("submit", function (e) {
  e.preventDefault(); // evita recarregar a página

  const nome = document.getElementById("nome").value;
  const local = document.getElementById("local").value;
  const ultima = document.getElementById("ultima").value;
  const intervalo = document.getElementById("intervalo").value;

  if (!validarEquipamento(nome, local, ultima, intervalo)) return;

  const equipamentos = Armazenamento.ler("equipamentos");
  equipamentos.push(new Equipamento(nome.trim(), local.trim(), ultima, intervalo));
  Armazenamento.salvar("equipamentos", equipamentos);

  formEquip.reset();
  mostrarEquipamentos();
  preencherSelectEquipamentos();
});


// ---------- chamados ----------

function preencherSelectEquipamentos() {
  const equipamentos = Armazenamento.ler("equipamentos");
  selectEquip.innerHTML = '<option value="">Selecione o equipamento</option>';

  for (let i = 0; i < equipamentos.length; i++) {
    const eq = equipamentos[i];
    selectEquip.innerHTML += `<option value="${eq.id}">${eq.nome} - ${eq.local}</option>`;
  }
}

function mostrarChamados() {
  const chamados = Armazenamento.ler("chamados");
  const equipamentos = Armazenamento.ler("equipamentos");
  tabelaChamados.innerHTML = "";

  for (let i = 0; i < chamados.length; i++) {
    const ch = chamados[i];

    // acha o equipamento ligado a esse chamado pelo id
    const eq = equipamentos.find(function (e) {
      return e.id === ch.equipamentoId;
    });
    // mostra nome + local pra diferenciar equipamentos com o mesmo nome
    const nomeEquip = eq ? eq.nome + " - " + eq.local : "(equipamento removido)";

    tabelaChamados.innerHTML += `
      <tr class="${ch.prioridade === "Alta" ? "linha-alta" : ""}">
        <td>${nomeEquip}</td>
        <td>${ch.descricao}</td>
        <td>${ch.prioridade}</td>
        <td>${ch.dataAbertura}</td>
        <td>
          <select onchange="mudarStatus(${ch.id}, this.value)">
            <option ${ch.status === "Aberto" ? "selected" : ""}>Aberto</option>
            <option ${ch.status === "Em andamento" ? "selected" : ""}>Em andamento</option>
            <option ${ch.status === "Resolvido" ? "selected" : ""}>Resolvido</option>
          </select>
        </td>
        <td><button class="btn-excluir" onclick="excluirChamado(${ch.id})">Excluir</button></td>
      </tr>`;
  }

  atualizarPainel();
}

function mudarStatus(id, novoStatus) {
  const chamados = Armazenamento.ler("chamados");
  let equipamentoId = null;

  for (let i = 0; i < chamados.length; i++) {
    if (chamados[i].id === id) {
      chamados[i].status = novoStatus;
      equipamentoId = chamados[i].equipamentoId;
    }
  }

  Armazenamento.salvar("chamados", chamados);

  // ao resolver, pergunta se o reparo conta como manutenção
  if (novoStatus === "Resolvido" && equipamentoId !== null) {
    const equipamentos = Armazenamento.ler("equipamentos");
    const eq = equipamentos.find(function (e) {
      return e.id === equipamentoId;
    });

    if (eq && confirm("Este reparo conta como manutenção?\n\nAtualizar a última manutenção de \"" + eq.nome + " - " + eq.local + "\" para hoje?")) {
      eq.ultimaManutencao = hojeISO();
      Armazenamento.salvar("equipamentos", equipamentos);
      mostrarEquipamentos(); // já atualiza o painel também
      return;
    }
  }

  atualizarPainel();
}

function excluirChamado(id) {
  if (!confirm("Excluir este chamado?")) return;

  const chamados = Armazenamento.ler("chamados").filter(function (ch) {
    return ch.id !== id;
  });
  Armazenamento.salvar("chamados", chamados);

  mostrarChamados();
}

formChamado.addEventListener("submit", function (e) {
  e.preventDefault();

  const equipamentoId = document.getElementById("chamado-equipamento").value;
  const descricao = document.getElementById("chamado-descricao").value;
  const prioridade = document.getElementById("chamado-prioridade").value;

  if (!validarChamado(equipamentoId, descricao)) return;

  const chamados = Armazenamento.ler("chamados");
  chamados.push(new Chamado(equipamentoId, descricao.trim(), prioridade));
  Armazenamento.salvar("chamados", chamados);

  formChamado.reset();
  mostrarChamados();
});


// ao abrir a página
mostrarEquipamentos();
preencherSelectEquipamentos();
mostrarChamados();