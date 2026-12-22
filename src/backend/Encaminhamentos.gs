/**
 * src/backend/Encaminhamentos.gs
 * Fluxo de solicitação, triagem, aprovação e rejeição de encaminhamentos.
 */

function apiListEncaminhamentos() {
  requirePermission(PERMISSIONS.ENCAMINHAMENTO_READ);
  return getSheetData(SHEET_NAMES.ENCAMINHAMENTOS);
}

function apiCreateEncaminhamento(data) {
  const user = requirePermission(PERMISSIONS.ENCAMINHAMENTO_CREATE);

  const item = {
    id: Utilities.getUuid(),
    paciente_id: String(data.paciente_id || '').trim(),
    solicitante_email: user.email,
    especialidade_origem: data.especialidade_origem || user.especialidade,
    motivo: String(data.motivo || '').trim(),
    status: 'pendente',
    avaliador_email: '',
    data_solicitacao: new Date().toISOString().split('T')[0],
    data_decisao: ''
  };

  if (!item.paciente_id || !item.motivo) {
    throw new Error('Informe o ID do paciente e o motivo do encaminhamento.');
  }

  appendRowObject(SHEET_NAMES.ENCAMINHAMENTOS, item);
  logAudit(user.email, 'CREATE_ENCAMINHAMENTO', 'Encaminhamentos', { id: item.id, paciente_id: item.paciente_id });
  return item;
}

function apiDecidirEncaminhamento(id, decisao) {
  if (decisao === 'aprovado') {
    requirePermission(PERMISSIONS.ENCAMINHAMENTO_APPROVE);
  } else if (decisao === 'rejeitado') {
    requirePermission(PERMISSIONS.ENCAMINHAMENTO_REJECT);
  } else {
    throw new Error('Decisão inválida. Use "aprovado" ou "rejeitado".');
  }

  const user = getCurrentUser();
  const ok = updateRowByKey(SHEET_NAMES.ENCAMINHAMENTOS, 'id', id, {
    status: decisao,
    avaliador_email: user.email,
    data_decisao: new Date().toISOString().split('T')[0]
  });

  if (!ok) {
    throw new Error('Encaminhamento não encontrado.');
  }

  logAudit(user.email, 'DECIDE_ENCAMINHAMENTO', 'Encaminhamentos', { id, decisao });
  return { success: true };
}