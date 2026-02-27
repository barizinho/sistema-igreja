const bcrypt = require('bcrypt');
const { pool } = require('./db');

const ROLE_ADMIN = 'admin';
const ROLE_GESTOR = 'gestor';
const ROLE_PASTOR = 'pastor';
const ROLE_LIDER = 'lider';
const ROLE_MEMBRO = 'membro';

const USER_ROLES = [ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER, ROLE_MEMBRO];

function roleLabel(role) {
  const labels = {
    [ROLE_ADMIN]: 'Admin',
    [ROLE_GESTOR]: 'Gestor',
    [ROLE_PASTOR]: 'Pastor',
    [ROLE_LIDER]: 'Lider',
    [ROLE_MEMBRO]: 'Membro',
  };
  return labels[role] || role;
}

function isLoggedIn(req) {
  return !!req.session.user;
}

function requireLogin(req, res, next) {
  if (!isLoggedIn(req)) {
    return res.redirect('/login');
  }
  return next();
}

function hasRole(req, ...roles) {
  if (!isLoggedIn(req)) {
    return false;
  }
  return roles.includes(req.session.user.tipo);
}

function canManagePrivilegedUsers(req) {
  return hasRole(req, ROLE_ADMIN);
}

function canManageMemberUsers(req) {
  return hasRole(req, ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER);
}

function canManagePeople(req) {
  return hasRole(req, ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER);
}

function canScheduleVisits(req) {
  return hasRole(req, ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER);
}

async function loginUser(req, email, password) {
  const [rows] = await pool.query(
    'SELECT id, nome, email, senha_hash, tipo FROM usuarios WHERE email = ? LIMIT 1',
    [email]
  );
  const user = rows[0];
  if (!user) {
    return false;
  }

  const hash = String(user.senha_hash || '').replace(/^\$2y\$/, '$2b$');
  const valid = await bcrypt.compare(password, hash);
  if (!valid) {
    return false;
  }

  req.session.user = {
    id: Number(user.id),
    nome: user.nome,
    email: user.email,
    tipo: user.tipo,
  };
  return true;
}

function logoutUser(req) {
  req.session.destroy(() => {});
}

module.exports = {
  ROLE_ADMIN,
  ROLE_GESTOR,
  ROLE_PASTOR,
  ROLE_LIDER,
  ROLE_MEMBRO,
  USER_ROLES,
  roleLabel,
  isLoggedIn,
  requireLogin,
  loginUser,
  logoutUser,
  canManagePrivilegedUsers,
  canManageMemberUsers,
  canManagePeople,
  canScheduleVisits,
};
