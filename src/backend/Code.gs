/**
 * src/backend/Code.gs
 * Ponto de entrada do Web App no Google Apps Script.
 */

function resolveIndexTemplate_() {
  const candidates = ['index', 'frontend/index', 'src/frontend/index'];

  for (let i = 0; i < candidates.length; i++) {
    try {
      return HtmlService.createTemplateFromFile(candidates[i]);
    } catch (e) {
      // Tenta o próximo nome candidato
    }
  }

  throw new Error('Nenhum arquivo HTML de entrada (index) foi encontrado no projeto.');
}

function doGet() {
  const template = resolveIndexTemplate_();
  return template
    .evaluate()
    .setTitle('NADI Gestão — HCFMUSP')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}