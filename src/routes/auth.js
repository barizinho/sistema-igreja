const express = require('express');

const { isLoggedIn, loginUser, logoutUser } = require('../auth');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get('/', (req, res) => {
  if (isLoggedIn(req)) {
    return res.redirect('/dashboard');
  }
  return res.redirect('/login');
});

router.get('/login', (req, res) => {
  if (isLoggedIn(req)) {
    return res.redirect('/dashboard');
  }
  return res.render('login', { error: null });
});

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const email = (req.body.email || '').trim();
    const senha = req.body.senha || '';

    const ok = await loginUser(req, email, senha);
    if (!ok) {
      return res.status(401).render('login', { error: 'Email ou senha invalidos.' });
    }

    return res.redirect('/dashboard');
  })
);

router.get('/logout', (req, res) => {
  logoutUser(req);
  res.redirect('/login');
});

module.exports = router;
