/**
 * src/backend/Visitas.gs
 * Agenda e registro de visitas domiciliares da equipe multiprofissional.
 */

function apiListVisitas() {
  requirePermission(PERMISSIONS.VISITA_READ);
  return getSheetData(SHEET_NAMES.VISITAS);
}

function apiCreateVisita(data) {
  const user = requirePermission(PERMISSIONS.VISITA_CREATE);

  const visita = {
    id: Utilities.getUuid(),
    paciente_id: String(data.paciente_id || '').trim(),
    profissional_email: data.profissional_email || user.email,
    especialidade: data.especialidade || user.especialidade,
    data_agendada: data.data_agendada || '',
    data_realizada: '',
    status: 'agendada',
    observacoes: data.observacoes || '',
    proxima_visita: data.proxima_visita || ''
  };

  if (!visita.paciente_id || !visita.data_agendada) {
    throw new Error('Informe o ID do paciente e a data agendada da visita.');
  }

  appendRowObject(SHEET_NAMES.VISITAS, visita);
  logAudit(user.email, 'CREATE_VISITA', 'Visitas', { id: visita.id, paciente_id: visita.paciente_id });
  return visita;
}

function apiRegistrarVisitaRealizada(id, observacoes, proximaVisita) {
  const user = requirePermission(PERMISSIONS.VISITA_UPDATE);

  const ok = updateRowByKey(SHEET_NAMES.VISITAS, 'id', id, {
    status: 'realizada',
    data_realizada: new Date().toISOString(),
    observacoes: observacoes || '',
    proxima_visita: proximaVisita || ''
  });

  if (!ok) {
    throw new Error('Visita não encontrada.');
  }

  logAudit(user.email, 'COMPLETE_VISITA', 'Visitas', { id });
  return { success: true };
}