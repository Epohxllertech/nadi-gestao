/**
 * src/backend/Dashboard.gs
 * Agregações de indicadores para o painel principal do NADI.
 */

function apiGetDashboardMetrics() {
  getCurrentUser(); // Exige usuário autenticado e ativo na aba Usuarios

  const pacientes = getSheetData(SHEET_NAMES.PACIENTES);
  const visitas = getSheetData(SHEET_NAMES.VISITAS);
  const encaminhamentos = getSheetData(SHEET_NAMES.ENCAMINHAMENTOS);

  const ativos = pacientes.filter((p) => p.status === 'ativo').length;
  const altas = pacientes.filter((p) => p.status === 'alta').length;
  const totalPacientes = pacientes.length || 1;
  const taxaDesospitalizacao = Math.round((altas / totalPacientes) * 100);

  const mesAtual = new Date().toISOString().slice(0, 7); // YYYY-MM
  const visitasMes = visitas.filter(
    (v) => v.status === 'realizada' && String(v.data_realizada).startsWith(mesAtual)
  ).length;

  const pendentes = encaminhamentos.filter((e) => e.status === 'pendente').length;

  return {
    pacientesAtivos: ativos,
    visitasMes: visitasMes,
    encaminhamentosPendentes: pendentes,
    taxaDesospitalizacao: taxaDesospitalizacao,
    raioConfiguradoKm: Number(getConfigValue('RAIO_ATENDIMENTO_KM', DEFAULT_CONFIG.RAIO_ATENDIMENTO_KM)),
    recentesPacientes: pacientes.slice(-10).reverse()
  };
}