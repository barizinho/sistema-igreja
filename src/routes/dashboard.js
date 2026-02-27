const express = require('express');

const { pool } = require('../db');
const { requireLogin } = require('../auth');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get(
  '/',
  requireLogin,
  asyncHandler(async (req, res) => {
    const [[{ totalPessoas }]] = await pool.query('SELECT COUNT(*) AS totalPessoas FROM pessoas');
    const [[{ totalVisitas }]] = await pool.query('SELECT COUNT(*) AS totalVisitas FROM visitas');
    const [[{ visitasPendentes }]] = await pool.query(
      "SELECT COUNT(*) AS visitasPendentes FROM visitas WHERE status = 'pendente'"
    );

    res.render('dashboard', { totalPessoas, totalVisitas, visitasPendentes });
  })
);

module.exports = router;
