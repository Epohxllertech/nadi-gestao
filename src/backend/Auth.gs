/**
 * src/backend/Auth.gs
 * Identificação do usuário Google + validação RBAC no servidor.
 */

function getUserRecord(email) {
  if (!email) return null;
  const users = getSheetData(SHEET_NAMES.USUARIOS);
  return users.find(
    (u) => String(u.email).trim().toLowerCase() === String(email).trim().toLowerCase()
  ) || null;
}

function getCurrentUser() {
  const email = Session.getActiveUser().getEmail();
  if (!email) {
    throw new Error('Usuário não autenticado. Faça login com sua conta Google.');
  }

  const user = getUserRecord(email);
  if (!user) {
    throw new Error('Acesso negado: o e-mail ' + email + ' não está cadastrado no NADI.');
  }

  const isActive = user.ativo === true || String(user.ativo).toLowerCase() === 'true';
  if (!isActive) {
    throw new Error('Acesso negado: usuário inativo. Procure a coordenação.');
  }

  const role = String(user.role || '').trim().toLowerCase();
  const permissions = ROLES[role] || [];

  return {
    email: user.email,
    nome: user.nome || email,
    role: role,
    especialidade: user.especialidade || 'Geral',
    permissions: permissions
  };
}

function requirePermission(permission) {
  const user = getCurrentUser();
  if (!user.permissions.includes(permission)) {
    logAudit(user.email, 'ACCESS_DENIED', 'RBAC', { permission });
    throw new Error('Permissão insuficiente: ' + permission);
  }
  return user;
}

function apiGetSession() {
  return getCurrentUser();
}

function apiListUsers() {
  requirePermission(PERMISSIONS.ADMIN_USERS);
  return getSheetData(SHEET_NAMES.USUARIOS);
}

function apiSaveUser(payload) {
  const actor = requirePermission(PERMISSIONS.ADMIN_USERS);
  const email = String(payload.email || '').trim().toLowerCase();
  if (!email) throw new Error('E-mail obrigatório.');

  const existing = getUserRecord(email);
  if (existing) {
    updateRowByKey(SHEET_NAMES.USUARIOS, 'email', email, {
      nome: payload.nome || existing.nome,
      role: payload.role || existing.role,
      especialidade: payload.especialidade || existing.especialidade,
      ativo: payload.ativo !== undefined ? payload.ativo : existing.ativo
    });
    logAudit(actor.email, 'UPDATE_USER', 'Usuarios', { email, role: payload.role });
    return { status: 'updated', email };
  }

  const newUser = {
    email: email,
    nome: payload.nome || email,
    role: payload.role || 'profissional',
    especialidade: payload.especialidade || 'Geral',
    ativo: true
  };
  appendRowObject(SHEET_NAMES.USUARIOS, newUser);
  logAudit(actor.email, 'CREATE_USER', 'Usuarios', newUser);
  return { status: 'created', email };
}