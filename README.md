# Sistema Igreja (Node.js + MySQL + Tailwind CDN)

Sistema simples para igreja pequena (ate 500 pessoas), com:
- Login de usuarios por perfil (`admin`, `gestor`, `pastor`, `lider`, `membro`)
- Regras de permissao para criacao/edicao/exclusao de usuarios
- Cadastro de pessoas (membro, visitante, crianca)
- Agenda de visitas pastorais
- Protecao CSRF em todos os formularios

## Requisitos
- Node.js 18+
- MySQL 8+

## Configuracao
As credenciais ja estao em `src/config.js` com o banco remoto informado.

Banco de dados:
1. Execute `sql/schema.sql` no MySQL remoto.
2. Se o admin ainda nao existir, rode o INSERT final do arquivo.

## Instalar dependencias
```bash
npm install
```

## Executar
```bash
npm run start
```

Ambiente de desenvolvimento (auto-reload simples do Node):
```bash
npm run dev
```

Abra no navegador:
- http://localhost:3000

## Acesso inicial
- Email: `admin@igreja.local`
- Senha: `admin123`

Troque a senha do admin apos o primeiro login.

## Regras de permissao implementadas
- Apenas `admin` pode criar/editar/apagar usuarios `admin`, `gestor`, `pastor` e `lider`.
- `gestor`, `pastor` e `lider` podem criar/editar apenas usuarios `membro`.
- Exclusao de usuarios e restrita a `admin`.
- Cadastro de pessoas: `admin`, `gestor`, `pastor`, `lider`.
- Agenda de visitas (cadastrar/editar/apagar): `admin`, `gestor`, `pastor`, `lider`.
- Perfil `membro` pode somente visualizar visitas.

## Estrutura
- `server.js`: servidor Express e rotas
- `src/auth.js`: autenticacao e autorizacao
- `src/db.js`: pool MySQL
- `src/routes/`: rotas modulares por dominio
- `views/`: telas EJS com Tailwind CDN
- `sql/schema.sql`: tabelas e seed inicial
