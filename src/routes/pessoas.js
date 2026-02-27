const express = require('express');

const { pool } = require('../db');
const { requireLogin, canManagePeople } = require('../auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { setFlash } = require('../utils/flash');

const router = express.Router();

router.get(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    if (!canManagePeople(req)) {
      return res.status(403).send('Acesso negado.');
    }

    const editId = Number(req.query.edit || 0);
    let editing = null;
    if (editId > 0) {
      const [rows] = await pool.query('SELECT * FROM pessoas WHERE id = ?', [editId]);
      editing = rows[0] || null;
    }

    const [pessoas] = await pool.query('SELECT * FROM pessoas ORDER BY nome ASC');
    res.render('pessoas', { pessoas, editing });
  })
);

router.post(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    if (!canManagePeople(req)) {
      return res.status(403).send('Acesso negado.');
    }

    const action = req.body.action || '';

    if (action === 'create' || action === 'update') {
      const id = Number(req.body.id || 0);
      const nome = (req.body.nome || '').trim();
      const telefone = (req.body.telefone || '').trim();
      const tipo = (req.body.tipo || 'membro').trim();
      const observacoes = (req.body.observacoes || '').trim();

      if (!nome || !telefone || !['membro', 'visitante', 'crianca'].includes(tipo)) {
        setFlash(req, 'error', 'Preencha os campos obrigatorios corretamente.');
        return res.redirect('/pessoas');
      }

      if (action === 'create') {
        await pool.query('INSERT INTO pessoas (nome, telefone, tipo, observacoes) VALUES (?, ?, ?, ?)', [
          nome,
          telefone,
          tipo,
          observacoes,
        ]);
        setFlash(req, 'success', 'Pessoa cadastrada com sucesso.');
        return res.redirect('/pessoas');
      }

      await pool.query('UPDATE pessoas SET nome = ?, telefone = ?, tipo = ?, observacoes = ? WHERE id = ?', [
        nome,
        telefone,
        tipo,
        observacoes,
        id,
      ]);
      setFlash(req, 'success', 'Pessoa atualizada com sucesso.');
      return res.redirect('/pessoas');
    }

    if (action === 'delete') {
      const id = Number(req.body.id || 0);
      await pool.query('DELETE FROM pessoas WHERE id = ?', [id]);
      setFlash(req, 'success', 'Pessoa removida com sucesso.');
    }

    return res.redirect('/pessoas');
  })
);

module.exports = router;
