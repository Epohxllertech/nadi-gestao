/**
 * src/backend/Sheets.gs
 * Camada de abstração de acesso ao Google Sheets + criação automática das abas.
 */

const SPREADSHEET_ID = '1iy2XIPVuAdkBZeik0S9HfdRjmjt8kvpyvj-Le7rmWcY';

function getSpreadsheet() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID === 'SEU_SPREADSHEET_ID_AQUI') {
    throw new Error('Configure o SPREADSHEET_ID em src/backend/Sheets.gs');
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * Cria todas as abas e cabeçalhos se ainda não existirem.
 * Rode esta função UMA VEZ no editor do Apps Script após o primeiro push.
 */
function setupDatabase() {
  const ss = getSpreadsheet();

  const schemas = {
    [SHEET_NAMES.PACIENTES]: [
      'id', 'nome', 'data_nascimento', 'cpf', 'nome_mae', 'nome_pai',
      'cep', 'endereco', 'bairro', 'distancia_km', 'cuidador_nome', 'cuidador_telefone',
      'diagnostico_primario', 'especialidade_encaminhadora',
      'status', 'data_inclusao', 'data_alta', 'observacoes'
    ],
    [SHEET_NAMES.ENCAMINHAMENTOS]: [
      'id', 'paciente_id', 'solicitante_email', 'especialidade_origem',
      'motivo', 'status', 'avaliador_email', 'data_solicitacao', 'data_decisao'
    ],
    [SHEET_NAMES.VISITAS]: [
      'id', 'paciente_id', 'profissional_email', 'especialidade',
      'data_agendada', 'data_realizada', 'status', 'observacoes', 'proxima_visita'
    ],
    [SHEET_NAMES.USUARIOS]: [
      'email', 'nome', 'role', 'especialidade', 'ativo'
    ],
    [SHEET_NAMES.CONFIG]: [
      'chave', 'valor', 'descricao'
    ],
    [SHEET_NAMES.LOGS]: [
      'timestamp', 'usuario_email', 'acao', 'entidade', 'detalhes'
    ]
  };

  Object.keys(schemas).forEach((sheetName) => {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow(schemas[sheetName]);
      sheet.getRange(1, 1, 1, schemas[sheetName].length).setFontWeight('bold');
    }
  });

  // Garante o parâmetro configurável do raio de atendimento
  const cfgSheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  if (cfgSheet.getLastRow() === 1) {
    cfgSheet.appendRow([
      'RAIO_ATENDIMENTO_KM',
      DEFAULT_CONFIG.RAIO_ATENDIMENTO_KM,
      'Raio máximo de atendimento em km (parâmetro configurável)'
    ]);
  }
}

/**
 * Lê todas as linhas de uma aba e devolve um array de objetos.
 */
function getSheetData(sheetName) {
  const sheet = getSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error('Aba não encontrada: ' + sheetName);

  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];

  const headers = values[0];
  return values.slice(1).map((row) => {
    const obj = {};
    headers.forEach((header, idx) => {
      const val = row[idx];
      obj[header] = val instanceof Date ? val.toISOString() : val;
    });
    return obj;
  });
}

/**
 * Adiciona uma nova linha usando os nomes das colunas como referência.
 */
function appendRowObject(sheetName, dataObj) {
  const sheet = getSpreadsheet().getSheetByName(sheetName);
  if (!sheet) throw new Error('Aba não encontrada: ' + sheetName);

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = headers.map((h) => (dataObj[h] !== undefined ? dataObj[h] : ''));
  sheet.appendRow(row);
  return dataObj;
}

/**
 * Atualiza uma linha localizando pelo campo chave (ex.: 'id' ou 'email').
 */
function updateRowByKey(sheetName, keyField, keyValue, updatesObj) {
  const sheet = getSpreadsheet().getSheetByName(sheetName);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const keyIndex = headers.indexOf(keyField);

  if (keyIndex === -1) throw new Error('Coluna chave não encontrada: ' + keyField);

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][keyIndex]).trim().toLowerCase() === String(keyValue).trim().toLowerCase()) {
      const updated = [...values[i]];
      Object.keys(updatesObj).forEach((field) => {
        const colIdx = headers.indexOf(field);
        if (colIdx !== -1) {
          updated[colIdx] = updatesObj[field];
        }
      });
      sheet.getRange(i + 1, 1, 1, headers.length).setValues([updated]);
      return true;
    }
  }
  return false;
}

function getConfigValue(chave, fallback) {
  const configs = getSheetData(SHEET_NAMES.CONFIG);
  const found = configs.find((c) => c.chave === chave);
  return found ? found.valor : fallback;
}

function logAudit(email, acao, entidade, detalhes) {
  try {
    appendRowObject(SHEET_NAMES.LOGS, {
      timestamp: new Date().toISOString(),
      usuario_email: email || 'desconhecido',
      acao: acao,
      entidade: entidade,
      detalhes: typeof detalhes === 'string' ? detalhes : JSON.stringify(detalhes)
    });
  } catch (e) {
    console.error('Erro ao gravar log de auditoria:', e);
  }
}