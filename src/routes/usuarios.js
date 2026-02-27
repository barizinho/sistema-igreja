const express = require('express');
const bcrypt = require('bcrypt');

const { pool } = require('../db');
const {
  ROLE_ADMIN,
  ROLE_GESTOR,
  ROLE_PASTOR,
  ROLE_LIDER,
  ROLE_MEMBRO,
  requireLogin,
  canManagePrivilegedUsers,
  canManageMemberUsers,
} = require('../auth');
const { formatDateBR } = require('../utils/format');
const { asyncHandler } = require('../utils/asyncHandler');
const { setFlash } = require('../utils/flash');

const router = express.Router();
const PRIVILEGED_ROLES = [ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER];
const ALL_ROLES = [ROLE_ADMIN, ROLE_GESTOR, ROLE_PASTOR, ROLE_LIDER, ROLE_MEMBRO];

router.get(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    if (!canManageMemberUsers(req)) {
      return res.status(403).send('Acesso negado.');
    }

    const editId = Number(req.query.edit || 0);
    let editing = null;
    if (editId > 0) {
      const [rows] = await pool.query('SELECT id, nome, email, tipo FROM usuarios WHERE id = ?', [editId]);
      editing = rows[0] || null;
    }

    const [usuarios] = await pool.query('SELECT id, nome, email, tipo, created_at FROM usuarios ORDER BY nome ASC');

    const allowedRoles = canManagePrivilegedUsers(req) ? ALL_ROLES : [ROLE_MEMBRO];

    res.render('usuarios', {
      usuarios,
      editing,
      allowedRoles,
      canDeleteUsers: canManagePrivilegedUsers(req),
      formatDateBR,
    });
  })
);

router.post(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    if (!canManageMemberUsers(req)) {
      return res.status(403).send('Acesso negado.');
    }

    const action = req.body.action || '';

    if (action === 'create' || action === 'update') {
      const id = Number(req.body.id || 0);
      const nome = (req.body.nome || '').trim();
      const email = (req.body.email || '').trim();
      const tipo = (req.body.tipo || ROLE_MEMBRO).trim();
      const senha = req.body.senha || '';

      if (!nome || !email || !ALL_ROLES.includes(tipo)) {
        setFlash(req, 'error', 'Preencha os campos obrigatorios corretamente.');
        return res.redirect('/usuarios');
      }

      const privileged = PRIVILEGED_ROLES.includes(tipo);
      if (privileged && !canManagePrivilegedUsers(req)) {
        setFlash(req, 'error', 'Somente admin pode criar ou editar perfis privilegiados.');
        return res.redirect('/usuarios');
      }

      if (action === 'create') {
        if (!senha) {
          setFlash(req, 'error', 'Senha obrigatoria para novo usuario.');
          return res.redirect('/usuarios');
        }

        const senhaHash = await bcrypt.hash(senha, 10);
        await pool.query('INSERT INTO usuarios (nome, email, senha_hash, tipo) VALUES (?, ?, ?, ?)', [
          nome,
          email,
          senhaHash,
          tipo,
        ]);
        setFlash(req, 'success', 'Usuario criado com sucesso.');
        return res.redirect('/usuarios');
      }

      const [targetRows] = await pool.query('SELECT tipo FROM usuarios WHERE id = ?', [id]);
      const target = targetRows[0];
      if (!target) {
        setFlash(req, 'error', 'Usuario nao encontrado.');
        return res.redirect('/usuarios');
      }

      const targetPrivileged = PRIVILEGED_ROLES.includes(target.tipo);
      if ((targetPrivileged || privileged) && !canManagePrivilegedUsers(req)) {
        setFlash(req, 'error', 'Somente admin pode alterar usuarios privilegiados.');
        return res.redirect('/usuarios');
      }

      if (senha) {
        const senhaHash = await bcrypt.hash(senha, 10);
        await pool.query('UPDATE usuarios SET nome = ?, email = ?, tipo = ?, senha_hash = ? WHERE id = ?', [
          nome,
          email,
          tipo,
          senhaHash,
          id,
        ]);
      } else {
        await pool.query('UPDATE usuarios SET nome = ?, email = ?, tipo = ? WHERE id = ?', [nome, email, tipo, id]);
      }

      setFlash(req, 'success', 'Usuario atualizado com sucesso.');
      return res.redirect('/usuarios');
    }

    if (action === 'delete') {
      if (!canManagePrivilegedUsers(req)) {
        setFlash(req, 'error', 'Somente admin pode apagar usuarios.');
        return res.redirect('/usuarios');
      }

      const id = Number(req.body.id || 0);
      if (id === Number(req.session.user.id)) {
        setFlash(req, 'error', 'Nao e permitido apagar seu proprio usuario.');
        return res.redirect('/usuarios');
      }

      await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);
      setFlash(req, 'success', 'Usuario removido com sucesso.');
    }

    return res.redirect('/usuarios');
  })
);

module.exports = router;
