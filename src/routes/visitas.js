const express = require('express');

const { pool } = require('../db');
const { requireLogin, canScheduleVisits } = require('../auth');
const { formatDateBR } = require('../utils/format');
const { asyncHandler } = require('../utils/asyncHandler');
const { setFlash } = require('../utils/flash');

const router = express.Router();

router.get(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    const editId = Number(req.query.edit || 0);
    let editing = null;

    if (editId > 0) {
      const [rows] = await pool.query('SELECT * FROM visitas WHERE id = ?', [editId]);
      editing = rows[0] || null;
    }

    const [pessoas] = await pool.query('SELECT id, nome FROM pessoas ORDER BY nome ASC');
    const [visitas] = await pool.query(
      `SELECT v.*, p.nome AS pessoa_nome, u.nome AS criado_por_nome
       FROM visitas v
       LEFT JOIN pessoas p ON p.id = v.pessoa_id
       LEFT JOIN usuarios u ON u.id = v.criado_por
       ORDER BY v.data_visita DESC`
    );

    res.render('visitas', {
      pessoas,
      visitas,
      editing,
      canManage: canScheduleVisits(req),
      formatDateBR,
    });
  })
);

router.post(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    const action = req.body.action || '';

    if ((action === 'create' || action === 'update' || action === 'delete') && !canScheduleVisits(req)) {
      setFlash(req, 'error', 'Sem permissao para gerenciar visitas.');
      return res.redirect('/visitas');
    }

    if (action === 'create' || action === 'update') {
      const id = Number(req.body.id || 0);
      const pessoaId = req.body.pessoa_id ? Number(req.body.pessoa_id) : null;
      const familiaNome = (req.body.familia_nome || '').trim();
      const dataVisita = (req.body.data_visita || '').trim();
      const status = (req.body.status || 'pendente').trim();
      const observacoes = (req.body.observacoes || '').trim();

      if ((!pessoaId && !familiaNome) || !dataVisita || !['pendente', 'concluida', 'cancelada'].includes(status)) {
        setFlash(req, 'error', 'Preencha os campos obrigatorios da visita.');
        return res.redirect('/visitas');
      }

      if (action === 'create') {
        await pool.query(
          'INSERT INTO visitas (pessoa_id, familia_nome, data_visita, status, observacoes, criado_por) VALUES (?, ?, ?, ?, ?, ?)',
          [pessoaId, familiaNome || null, dataVisita, status, observacoes, req.session.user.id]
        );
        setFlash(req, 'success', 'Visita cadastrada com sucesso.');
        return res.redirect('/visitas');
      }

      await pool.query(
        'UPDATE visitas SET pessoa_id = ?, familia_nome = ?, data_visita = ?, status = ?, observacoes = ? WHERE id = ?',
        [pessoaId, familiaNome || null, dataVisita, status, observacoes, id]
      );
      setFlash(req, 'success', 'Visita atualizada com sucesso.');
      return res.redirect('/visitas');
    }

    if (action === 'delete') {
      const id = Number(req.body.id || 0);
      await pool.query('DELETE FROM visitas WHERE id = ?', [id]);
      setFlash(req, 'success', 'Visita removida com sucesso.');
    }

    return res.redirect('/visitas');
  })
);

module.exports = router;
