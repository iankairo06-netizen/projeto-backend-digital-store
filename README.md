# Digital Store API

[![CI](https://github.com/iankairo06-netizen/projeto-backend-digital-store/actions/workflows/ci.yml/badge.svg)](https://github.com/iankairo06-netizen/projeto-backend-digital-store/actions/workflows/ci.yml)

API REST da **Digital Store**, projeto final de Back-end da Digital College. Ela cobre usuários, categorias e produtos (com imagens, opções e categorias) e usa autenticação JWT. O projeto segue o [escopo oficial](https://github.com/digitalcollegebr/projeto-backend).

**Equipe:** Ian Kairo Lima Gonçalves (individual)

> Front-end do mesmo projeto: https://trabalho-gera-o-tech.vercel.app/

---

## Sumário

- [Tecnologias](#tecnologias)
- [Como rodar o projeto](#como-rodar-o-projeto)
- [Documentação da API (Swagger)](#documentação-da-api-swagger)
- [Endpoints](#endpoints)
- [Exemplos de uso](#exemplos-de-uso)
- [Banco de dados](#banco-de-dados)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Testes](#testes)
- [Decisões técnicas e boas práticas](#decisões-técnicas-e-boas-práticas)
- [Divergências encontradas na documentação](#divergências-encontradas-na-documentação)

---

## Tecnologias

| Tecnologia | Uso |
| --- | --- |
| **Node.js** (20+) | Executa JavaScript no servidor |
| **Express 5** | Rotas da API |
| **MySQL** | Banco de dados |
| **Sequelize** + **sequelize-cli** | ORM, migrations e seeders |
| **JWT** (jsonwebtoken) | Autenticação das rotas protegidas |
| **bcrypt** | Hash das senhas |
| **Zod** | Validação dos dados de entrada |
| **Dotenv** | Variáveis de ambiente |
| **Nodemon** | Reinicia o servidor ao salvar arquivos |
| **Jest** + **Supertest** | Testes automatizados |
| **Swagger UI** | Documentação interativa |
| **GitHub Actions** | Roda os testes a cada push |

## Como rodar o projeto

### 1. Pré-requisitos

- [Node.js](https://nodejs.org/) 20 ou superior
- MySQL 8. Instale localmente **ou** use o Docker: `docker compose up -d` sobe um MySQL já configurado.

### 2. Instalação

```bash
git clone https://github.com/iankairo06-netizen/projeto-backend-digital-store.git
cd projeto-backend-digital-store
npm install
```

### 3. Variáveis de ambiente

Copie o arquivo de exemplo e ajuste usuário e senha do MySQL:

```bash
cp .env.example .env
```

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `PORT` | Porta da API | `3000` |
| `APP_URL` | URL pública (usada nas URLs das imagens) | `http://localhost:3000` |
| `DB_HOST` / `DB_PORT` | Endereço do MySQL | `localhost` / `3306` |
| `DB_USER` / `DB_PASSWORD` | Credenciais do MySQL | `root` / `root` |
| `DB_NAME` | Nome do banco | `digital_store` |
| `JWT_SECRET` | Segredo para assinar os tokens | — |
| `JWT_EXPIRES_IN` | Validade do token | `1d` |

### 4. Banco de dados

```bash
npm run db:create    # cria o banco (pule se usou o docker compose)
npm run db:migrate   # cria as tabelas
npm run db:seed      # insere dados de exemplo
```

### 5. Subir a API

```bash
npm run dev    # desenvolvimento (reinicia ao salvar)
npm start      # produção
```

A API fica em `http://localhost:3000` e a documentação em `http://localhost:3000/docs`.

**Usuário de exemplo (seeders):** `admin@digitalstore.com` / `123@123`

### Scripts disponíveis

| Script | O que faz |
| --- | --- |
| `npm run dev` | Sobe a API com nodemon |
| `npm start` | Sobe a API |
| `npm test` | Roda os testes (SQLite em memória, não precisa de MySQL) |
| `npm run db:create` | Cria o banco definido no `.env` |
| `npm run db:migrate` | Aplica as migrations |
| `npm run db:migrate:undo` | Desfaz todas as migrations |
| `npm run db:seed` | Insere os dados de exemplo |
| `npm run db:reset` | Desfaz, recria e popula o banco |
| `npm run smoke` | Testa os principais endpoints com a API rodando |

## Documentação da API (Swagger)

Com a API rodando, acesse **http://localhost:3000/docs**.

1. Em **Usuários → POST /v1/user/token**, clique em *Try it out* e gere um token com o usuário de exemplo.
2. Clique em **Authorize** (cadeado), cole o token e confirme.
3. A partir daí as rotas protegidas podem ser testadas pelo navegador.

A especificação OpenAPI em JSON fica em `/docs.json` e pode ser importada no Postman ou no Insomnia.

## Endpoints

🔒 = exige o cabeçalho `Authorization: Bearer <token>`

| Método | Rota | Descrição | Sucesso | Erros |
| --- | --- | --- | --- | --- |
| POST | `/v1/user/token` | Gera o token JWT (login) | 200 | 400 |
| GET | `/v1/user/:id` | Busca usuário | 200 | 400, 404 |
| POST | `/v1/user` | Cadastra usuário | 201 | 400 |
| PUT | `/v1/user/:id` | 🔒 Atualiza o próprio usuário | 204 | 400, 401, 403, 404 |
| DELETE | `/v1/user/:id` | 🔒 Exclui o próprio usuário | 204 | 401, 403, 404 |
| GET | `/v1/category/search` | Lista categorias | 200 | 400 |
| GET | `/v1/category/:id` | Busca categoria | 200 | 400, 404 |
| POST | `/v1/category` | 🔒 Cadastra categoria | 201 | 400, 401 |
| PUT | `/v1/category/:id` | 🔒 Atualiza categoria | 204 | 400, 401, 404 |
| DELETE | `/v1/category/:id` | 🔒 Exclui categoria | 204 | 401, 404 |
| GET | `/v1/product/search` | Lista produtos | 200 | 400 |
| GET | `/v1/product/:id` | Busca produto | 200 | 400, 404 |
| POST | `/v1/product` | 🔒 Cadastra produto | 201 | 400, 401 |
| PUT | `/v1/product/:id` | 🔒 Atualiza produto | 204 | 400, 401, 404 |
| DELETE | `/v1/product/:id` | 🔒 Exclui produto | 204 | 401, 404 |

### Parâmetros das buscas

| Parâmetro | Categorias | Produtos | Exemplo |
| --- | :---: | :---: | --- |
| `limit` (padrão 12, `-1` = todos) | ✔ | ✔ | `limit=30` |
| `page` (padrão 1) | ✔ | ✔ | `page=2` |
| `fields` | ✔ | ✔ | `fields=name,images,price` |
| `use_in_menu` | ✔ | | `use_in_menu=true` |
| `match` (nome ou descrição) | | ✔ | `match=Tênis` |
| `category_ids` | | ✔ | `category_ids=1,6` |
| `price-range` (campo `price`) | | ✔ | `price-range=100-500` |
| `option[id ou título]` | | ✔ | `option[Tamanho]=40,41` ou `option[45]=GG,PP` |

### Formato dos erros

Todos os erros seguem o mesmo formato:

```json
{
  "message": "Dados da requisição inválidos.",
  "errors": [{ "field": "email", "message": "E-mail inválido." }]
}
```

## Exemplos de uso

```bash
# Login
curl -X POST http://localhost:3000/v1/user/token \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@digitalstore.com","password":"123@123"}'

# Busca de produtos com filtros
curl "http://localhost:3000/v1/product/search?match=Jordan&category_ids=1&price-range=500-1500&fields=name,price,images"

# Cadastro de produto (troque <TOKEN>)
curl -X POST http://localhost:3000/v1/product \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "enabled": true,
    "name": "Produto 01",
    "price": 119.90,
    "price_with_discount": 99.90,
    "category_ids": [1, 6],
    "images": [{ "type": "image/png", "content": "<base64 da imagem>" }],
    "options": [{ "title": "Tamanho", "shape": "square", "radius": "4px", "type": "text", "values": ["39", "40"] }]
  }'
```

**Atualização de imagens e opções** (`PUT /v1/product/:id`):

| Item enviado | O que acontece |
| --- | --- |
| `{ "type": "image/png", "content": "<base64>" }` (sem id) | Cria uma imagem nova |
| `{ "id": 2, "deleted": true }` | Remove a imagem 2 (e o arquivo) |
| `{ "id": 3, "content": "<base64>" }` | Substitui o arquivo da imagem 3 |
| `{ "id": 1, "content": "https://..." }` | Mantém a imagem 1 como está |
| `{ "id": 2, "radius": "10px", "values": [...] }` (opção) | Altera só os campos enviados |
| `{ "title": "Tipo", "values": [...] }` (opção sem id) | Cria uma opção nova |

## Banco de dados

```
users                         categories
─────────────                 ─────────────────
id (PK)                       id (PK)
firstname                     name
surname                       slug (único)
email (único)                 use_in_menu
password (hash bcrypt)        created_at / updated_at
created_at / updated_at              │
                                     │ N:N
products ──────────────── product_categories
─────────────────────         ─────────────────────
id (PK)                       product_id (PK, FK)
enabled                       category_id (PK, FK)
name
slug (único)
use_in_menu
stock
description
price / price_with_discount
created_at / updated_at
   │ 1:N                │ 1:N
product_images          product_options
───────────────         ─────────────────────
id (PK)                 id (PK)
product_id (FK)         product_id (FK)
enabled                 title
path                    shape  ENUM(square, circle)
                        radius
                        type   ENUM(text, color)
                        values ("P,M,G")
```

- Tudo é criado por **migrations** (`src/database/migrations`), e cada uma tem o seu `down` para desfazer.
- **Chaves estrangeiras com `ON DELETE CASCADE`**: apagar um produto apaga as imagens, as opções e as ligações com categorias. Apagar uma categoria remove só a ligação, nunca o produto.
- **Restrições únicas** em `users.email`, `categories.slug` e `products.slug`.
- A tabela `product_categories` tem **chave primária composta**, o que impede ligar o mesmo produto duas vezes à mesma categoria.
- **Índices** em `products.price` (filtro por faixa de preço) e `categories.use_in_menu`. O MySQL já cria índices para as chaves estrangeiras.

## Estrutura de pastas

```
├── .github/workflows/ci.yml   # GitHub Actions (testes a cada push)
├── public/media/seed/         # Imagens dos produtos de exemplo
├── scripts/smoke-test.js      # Teste de ponta a ponta com a API rodando
├── src/
│   ├── config/                # Variáveis de ambiente e conexão com o banco
│   ├── controllers/           # Recebem a requisição e devolvem a resposta HTTP
│   ├── database/
│   │   ├── migrations/        # Criação das tabelas
│   │   └── seeders/           # Dados de exemplo
│   ├── docs/openapi.js        # Documentação Swagger
│   ├── middleware/            # Autenticação, validação e tratamento de erros
│   ├── models/                # Models do Sequelize e relacionamentos
│   ├── routes/                # Definição das rotas
│   ├── services/              # Regras de negócio e acesso ao banco
│   ├── utils/                 # Erros, slug e armazenamento de imagens
│   ├── validators/            # Schemas de validação (Zod)
│   ├── app.js                 # Configuração do Express
│   └── server.js              # Sobe o servidor
├── tests/                     # Testes com Jest + Supertest
├── docker-compose.yml         # MySQL opcional via Docker
└── .env.example
```

**Caminho de uma requisição:** `routes` → `middleware` (token e validação) → `controller` → `service` → `model` (banco). Se algo falhar em qualquer etapa, o erro vai para o `errorHandler`, que monta a resposta.

## Testes

```bash
npm test
```

- Os testes usam **SQLite em memória**, então rodam sem MySQL e cada arquivo começa com o banco limpo.
- Cobrem os status de sucesso e de erro (400, 401, 403, 404), a paginação, todos os filtros, o upload de imagens e as operações de atualização e exclusão em cascata.
- No **GitHub Actions** os mesmos testes rodam também num **MySQL de verdade**. Depois disso o CI aplica as migrations e os seeders, desfaz e refaz as migrations e roda o smoke test com a API no ar.

## Decisões técnicas e boas práticas

- **Camadas (inspirado em MVC):** rotas, controllers, services e models separados. Cada camada tem uma responsabilidade só.
- **Tratamento de erros centralizado:** os services lançam `AppError(status, mensagem)` e o `errorHandler` monta a resposta. O Express 5 captura erros de funções `async` automaticamente, então não há `try/catch` repetido nos controllers.
- **Validação com Zod** antes de chegar no banco, com mensagens em português e a lista de campos com problema.
- **Segurança:**
  - Senhas com hash bcrypt, feito num hook do model, então nunca são salvas em texto puro.
  - A senha nunca é retornada (`defaultScope` do model).
  - O login responde a mesma mensagem para e-mail inexistente e senha errada.
  - O token é verificado a cada requisição, e um usuário excluído perde o acesso.
  - O tipo real das imagens é conferido pelos primeiros bytes do arquivo.
- **Autorização:** um usuário só pode alterar ou excluir a própria conta (403 caso contrário).
- **Transações:** criar ou atualizar um produto (dados, categorias, imagens e opções) é tudo-ou-nada. Se algo falha, o banco é desfeito e os arquivos gravados são apagados.
- **Consultas eficientes:**
  - A paginação é feita no banco (`LIMIT/OFFSET`).
  - Só são buscadas as colunas e os relacionamentos pedidos em `fields`.
  - Os relacionamentos são carregados com `separate: true`: uma consulta `IN (...)` por tabela, sem JOIN que multiplica linhas.
  - O total e a página são buscados em paralelo.
- **Imagens:** o banco guarda só o caminho relativo e a URL completa é montada na resposta. Assim, trocar o domínio não exige alterar o banco.

## Divergências encontradas na documentação

| Na documentação | Como foi resolvido |
| --- | --- |
| A seção 05 diz que POST/PUT/DELETE sem token devem retornar **400**, mas cada endpoint lista **401** | Foi usado **401 Unauthorized**, que é o correto pelo HTTP e o que aparece em todos os endpoints |
| "Todos os POST exigem token", mas cadastro e login não têm como ter token | `POST /v1/user` e `POST /v1/user/token` são públicos |
| Opções usam ora `value`, ora `values` | Os dois são aceitos |
| `radius` é INTEGER na tabela, mas o payload envia `"4px"` | Aceita número ou texto com `px`, e o valor é salvo como inteiro |
| `option[45]=GG,PP` sem definir o que é o 45 | A chave pode ser o **id** da opção ou o **título** (`option[Tamanho]=40`) |
| Requisito 06 tem o título de "opções" | É a tabela `product_categories` (ligação produto ↔ categoria) |
| `price_with_discount` é obrigatório no banco, e o exemplo de atualização usa `0` | Se não for enviado, vale `0` (sem desconto). Não pode ser maior que `price` |
| `price` como FLOAT | Mantido como pede o escopo. Num sistema real, `DECIMAL(10,2)` seria mais preciso para dinheiro |
