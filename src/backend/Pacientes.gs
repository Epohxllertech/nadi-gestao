/**
 * src/backend/Pacientes.gs
 * CRUD de pacientes com validação de raio configurável e auditoria.
 */

function apiListPacientes() {
  requirePermission(PERMISSIONS.PACIENTE_READ);
  return getSheetData(SHEET_NAMES.PACIENTES);
}

function apiCreatePaciente(data) {
  const user = requirePermission(PERMISSIONS.PACIENTE_CREATE);
  const raioMax = Number(getConfigValue('RAIO_ATENDIMENTO_KM', DEFAULT_CONFIG.RAIO_ATENDIMENTO_KM));
  const distancia = Number(data.distancia_km || 0);

  if (distancia > raioMax) {
    throw new Error(
      `Paciente fora do raio configurado (${distancia} km > ${raioMax} km). Ajuste em Configuracoes se houver exceção.`
    );
  }

  const novoPaciente = {
    id: Utilities.getUuid(),
    nome: String(data.nome || '').trim(),
    data_nascimento: data.data_nascimento || '',
    cpf: data.cpf || '',
    endereco: data.endereco || '',
    bairro: data.bairro || '',
    distancia_km: distancia,
    cuidador_nome: data.cuidador_nome || '',
    cuidador_telefone: data.cuidador_telefone || '',
    diagnostico_primario: data.diagnostico_primario || '',
    especialidade_encaminhadora: data.especialidade_encaminhadora || '',
    status: data.status || 'pendente',
    data_inclusao: new Date().toISOString().split('T')[0],
    data_alta: '',
    observacoes: data.observacoes || ''
  };

  if (!novoPaciente.nome) {
    throw new Error('Nome do paciente é obrigatório.');
  }

  appendRowObject(SHEET_NAMES.PACIENTES, novoPaciente);
  logAudit(user.email, 'CREATE_PACIENTE', 'Pacientes', { id: novoPaciente.id, nome: novoPaciente.nome });
  return novoPaciente;
}

function apiUpdatePacienteStatus(pacienteId, novoStatus) {
  const user = requirePermission(PERMISSIONS.PACIENTE_UPDATE);
  const statusValidos = ['ativo', 'alta', 'obito', 'pendente'];
  if (!statusValidos.includes(novoStatus)) {
    throw new Error('Status de paciente inválido: ' + novoStatus);
  }

  const updates = { status: novoStatus };
  if (novoStatus === 'alta' || novoStatus === 'obito') {
    updates.data_alta = new Date().toISOString().split('T')[0];
  }

  const ok = updateRowByKey(SHEET_NAMES.PACIENTES, 'id', pacienteId, updates);
  if (!ok) {
    throw new Error('Paciente não encontrado.');
  }

  logAudit(user.email, 'UPDATE_STATUS_PACIENTE', 'Pacientes', { id: pacienteId, status: novoStatus });
  return { success: true };
}

function normalizeCpf_(cpf) {
  return String(cpf || '').replace(/\D/g, '');
}

function normalizeCep_(cep) {
  return String(cep || '').replace(/\D/g, '');
}

function isValidCpf_(cpf) {
  const digits = normalizeCpf_(cpf);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits.charAt(i)) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== Number(digits.charAt(9))) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits.charAt(i)) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === Number(digits.charAt(10));
}

function apiCreatePaciente(data) {
  const user = requirePermission(PERMISSIONS.PACIENTE_CREATE);
  const raioMax = Number(getConfigValue('RAIO_ATENDIMENTO_KM', DEFAULT_CONFIG.RAIO_ATENDIMENTO_KM));
  const distancia = Number(data.distancia_km || 0);

  if (distancia > raioMax) {
    throw new Error(
      `Paciente fora do raio configurado (${distancia} km > ${raioMax} km). Ajuste em Configuracoes se houver exceção.`
    );
  }

  const nome = String(data.nome || '').trim();
  const nomeMae = String(data.nome_mae || '').trim();
  const nomePai = String(data.nome_pai || '').trim();
  const cpfLimpo = normalizeCpf_(data.cpf);
  const cepLimpo = normalizeCep_(data.cep);

  if (!nome) throw new Error('Nome do paciente é obrigatório.');
  if (!nomeMae) throw new Error('Nome da mãe é obrigatório para desambiguar homônimos.');
  if (!isValidCpf_(cpfLimpo)) {
    throw new Error('CPF inválido. Verifique os 11 dígitos antes de salvar.');
  }
  if (cepLimpo && cepLimpo.length !== 8) {
    throw new Error('CEP inválido. Informe 8 dígitos (ex.: 05403-000).');
  }

  const existentes = getSheetData(SHEET_NAMES.PACIENTES);
  const duplicado = existentes.find((p) => normalizeCpf_(p.cpf) === cpfLimpo);
  if (duplicado) {
    throw new Error(`Já existe paciente cadastrado com este CPF (${duplicado.nome}).`);
  }

  const novoPaciente = {
    id: Utilities.getUuid(),
    nome: nome,
    data_nascimento: data.data_nascimento || '',
    cpf: cpfLimpo,
    nome_mae: nomeMae,
    nome_pai: nomePai,
    cep: cepLimpo,
    endereco: data.endereco || '',
    bairro: data.bairro || '',
    distancia_km: distancia,
    cuidador_nome: data.cuidador_nome || '',
    cuidador_telefone: data.cuidador_telefone || '',
    diagnostico_primario: data.diagnostico_primario || '',
    especialidade_encaminhadora: data.especialidade_encaminhadora || '',
    status: data.status || 'pendente',
    data_inclusao: new Date().toISOString().split('T')[0],
    data_alta: '',
    observacoes: data.observacoes || ''
  };

  appendRowObject(SHEET_NAMES.PACIENTES, novoPaciente);
  logAudit(user.email, 'CREATE_PACIENTE', 'Pacientes', {
    id: novoPaciente.id,
    nome: novoPaciente.nome,
    cpf: cpfLimpo,
    cep: cepLimpo
  });
  return novoPaciente;
}