const path = require('path');
const express = require('express');
const session = require('express-session');
const csrf = require('csurf');

const { roleLabel } = require('./src/auth');
const { escapeHtml } = require('./src/utils/format');
const { setFlash } = require('./src/utils/flash');

const authRoutes = require('./src/routes/auth');
const dashboardRoutes = require('./src/routes/dashboard');
const usuariosRoutes = require('./src/routes/usuarios');
const pessoasRoutes = require('./src/routes/pessoas');
const visitasRoutes = require('./src/routes/visitas');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'igreja-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 },
  })
);
app.use(csrf());

app.use((req, res, next) => {
  res.locals.appName = 'Sistema Igreja';
  res.locals.user = req.session.user || null;
  res.locals.roleLabel = roleLabel;
  res.locals.currentPath = req.path;
  res.locals.flash = req.session.flash || null;
  res.locals.escapeHtml = escapeHtml;
  res.locals.csrfToken = req.csrfToken();
  delete req.session.flash;
  next();
});

app.use('/', authRoutes);
app.use('/dashboard', dashboardRoutes);
app.use('/usuarios', usuariosRoutes);
app.use('/pessoas', pessoasRoutes);
app.use('/visitas', visitasRoutes);

app.use((req, res) => {
  res.status(404).send('Pagina nao encontrada.');
});

app.use((err, req, res, _next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    setFlash(req, 'error', 'Token de seguranca invalido. Atualize a pagina e tente novamente.');
    if (req.session?.user) {
      return res.status(403).redirect('/dashboard');
    }
    return res.status(403).redirect('/login');
  }

  console.error(err);
  setFlash(req, 'error', 'Ocorreu um erro interno.');
  if (req.session?.user) {
    return res.status(500).redirect('/dashboard');
  }
  return res.status(500).redirect('/login');
});

app.listen(PORT, () => {
  console.log(`Sistema Igreja rodando em http://localhost:${PORT}`);
});
