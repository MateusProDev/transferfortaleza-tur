# 🚀 Configuração de Variáveis de Ambiente na Vercel

## ⚠️ ANTES DE INICIAR A CAMPANHA DE ADS

Configure estas variáveis de ambiente na Vercel **antes** de iniciar sua campanha de R$70/dia.

## 🔧 Variáveis Obrigatórias (Analytics)

### Google Analytics 4
1. Crie uma conta no [Google Analytics 4](https://analytics.google.com/)
2. Crie uma propriedade "Web"
3. Copie o "Measurement ID" (formato: `G-XXXXXXXXXX`)
4. Configure na Vercel:
   - **Nome**: `NEXT_PUBLIC_GA_ID`
   - **Valor**: `G-YCGK9Q04SP` (seu ID configurado)

### Meta Pixel (Facebook/Instagram)
1. Acesse [Meta Business Suite](https://business.facebook.com/)
2. Crie um novo Pixel
3. Copie o Pixel ID (formato: números apenas)
4. Configure na Vercel:
   - **Nome**: `NEXT_PUBLIC_META_PIXEL_ID`
   - **Valor**: `1373592994356766` (seu ID configurado)

### Conta de Anúncios Facebook
- **ID da Conta**: `1014705683732131`
- Use este ID ao configurar sua campanha de anúncios no Meta Ads Manager

## 🌐 Variáveis de URL

### Domínio Principal
- **Nome**: `NEXT_PUBLIC_APP_URL`
- **Valor**: `https://seudominio.com` (seu domínio real)

### Google Search Console
1. Adicione seu site no [Google Search Console](https://search.google.com/search-console/)
2. Copie o código de verificação
3. Configure na Vercel:
   - **Nome**: `GOOGLE_SITE_VERIFICATION`
   - **Valor**: `seu_codigo_verificacao`

## 🏢 Variáveis de Negócio (Schema.org)

Essas variáveis são usadas no SEO estruturado. Use dados REAIS da sua empresa:

- **Nome**: `NEXT_PUBLIC_BUSINESS_STREET`
- **Valor**: `Rua da Sua Empresa, 123`

- **Nome**: `NEXT_PUBLIC_BUSINESS_CITY`
- **Valor**: `Sua Cidade`

- **Nome**: `NEXT_PUBLIC_BUSINESS_STATE`
- **Valor**: `SP` (seu estado)

- **Nome**: `NEXT_PUBLIC_BUSINESS_ZIP`
- **Valor**: `01234-567` (seu CEP)

- **Nome**: `NEXT_PUBLIC_BUSINESS_PHONE`
- **Valor**: `+5511999999999` (seu telefone real)

## 🔥 Firebase e Cloudinary

Essas variáveis já devem estar configuradas se o projeto está funcionando:

### Firebase
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `ADMIN_EMAILS=mateusprodev@gmail.com,contato@transferfortalezatur.com.br` (únicos e-mails autorizados; variável somente do servidor)
- `FIREBASE_ADMIN_SDK` (JSON completo da conta de serviço Firebase Admin; variável somente do servidor)

As duas últimas variáveis são necessárias para o login administrativo e para
criar/editar passeios e transfers. Configure `FIREBASE_ADMIN_SDK` como o JSON
completo da conta de serviço nas variáveis criptografadas da Vercel; não envie
esse conteúdo ao Git, ao navegador ou a conversas. Como alternativa, configure
`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` e `FIREBASE_PRIVATE_KEY` no
servidor. Use credenciais do mesmo projeto indicado por
`NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
Mantenha `ADMIN_EMAILS` com exatamente os dois endereços acima; não use
`NEXT_PUBLIC_ADMIN_EMAILS` como substituto. Depois de salvar, faça um novo
deploy. As contas também precisam existir no Firebase Authentication.

### Cloudinary
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## 📅 Sistema de reservas

As solicitações são gravadas pelo servidor na coleção Firestore `reservas`.
O cliente informa no formulário o valor da cotação recebida pelo WhatsApp; a
agência pode conferir ou corrigir esse valor no painel. O formulário não cobra
nem confirma automaticamente um pagamento. Forma e recebimento são registrados
manualmente no painel. As rotas administrativas exigem uma sessão Firebase válida e um
e-mail permitido em `ADMIN_EMAILS`.

Configure na Vercel:

| Variável | Obrigatória | Finalidade |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Sim | URL pública do site, usada nos links dos e-mails e do painel |
| `NEXT_PUBLIC_BOOKING_MIN_HOURS` | Não | Antecedência mínima; padrão `24`, intervalo permitido `0` a `720` |
| `NEXT_PUBLIC_AGENCY_TIMEZONE` | Não | Fuso horário para interpretar datas digitadas; padrão `America/Fortaleza` |
| `SMTP_HOST` | Para e-mails | Host do provedor SMTP |
| `SMTP_PORT` | Para e-mails | Porta SMTP; `465` usa TLS direto |
| `SMTP_USER` | Para e-mails | Usuário SMTP |
| `SMTP_PASS` | Para e-mails | Senha SMTP; mantenha somente como variável criptografada |
| `AGENCY_FROM` | Não | Remetente; se omitido, usa `SMTP_USER` |
| `AGENCY_REPLY_TO` | Não | Endereço de resposta; se omitido, usa `AGENCY_EMAIL` |
| `AGENCY_EMAIL` | Recomendado | E-mail de contato e destinatário de notificação alternativo |
| `AGENCY_NOTIFICATION_EMAIL` | Para e-mails | Destinatário das novas solicitações; se omitido, usa `AGENCY_EMAIL` |
| `AGENCY_BRAND` | Não | Nome da agência nos e-mails e vouchers |
| `AGENCY_PHONE_DISPLAY` | Não | Telefone exibido nos e-mails e vouchers |
| `AGENCY_PHONE_WHATS` | Recomendado | WhatsApp da agência, com DDI e DDD, somente números |

Ao enviar uma solicitação, a agência recebe um aviso e o cliente recebe um
comprovante pendente com o voucher. Quando a agência alterar o status para
**Confirmada** no painel, o cliente recebe outro e-mail com o voucher atualizado
para confirmar o serviço. A confirmação do serviço não registra pagamento.
O envio de e-mails é opcional: sem SMTP ou destinatário configurado, a
solicitação ainda é gravada e o voucher pendente pode ser baixado no site.
Configure as variáveis SMTP como **Production** e, se for validar em preview,
também nesse ambiente. Depois de salvar alterações, faça um novo deploy.
Nunca coloque senha SMTP, chave Firebase Admin ou credenciais privadas em
variáveis `NEXT_PUBLIC_*`.

## 📋 Como Configurar na Vercel

1. Acesse seu projeto na [Vercel](https://vercel.com/)
2. Vá em **Settings** → **Environment Variables**
3. Adicione cada variável uma por uma
4. Selecione os ambientes:
   - **Production**: obrigatório
   - **Preview**: recomendado
   - **Development**: opcional
5. Clique em **Save**
6. **Importante**: Faça um novo deploy após configurar as variáveis. A criação
   de conteúdo retorna erro de configuração se `ADMIN_EMAILS` ou as credenciais
   do Firebase Admin estiverem ausentes ou inválidas.

## ✅ Checklist Antes da Campanha

### 📊 Analytics e IDs
- [✅] Google Analytics 4 ID configurado: `G-YCGK9Q04SP`
- [✅] Meta Pixel ID configurado: `1373592994356766`
- [✅] Conta de Anúncios Facebook ID: `1014705683732131`

### 🔧 Configuração na Vercel
- [✅] `NEXT_PUBLIC_GA_ID=G-YCGK9Q04SP` configurado na Vercel
- [✅] `NEXT_PUBLIC_META_PIXEL_ID=1373592994356766` configurado na Vercel
- [✅] Deploy realizado após configuração

### 🧪 Testes de Funcionamento
- [✅] GA4 está recebendo dados
- [✅] Meta Pixel está registrando eventos (PageView, ViewContent)

### 🏢 Dados da Empresa
- [✅] Dados reais da empresa no Schema.org

### 🌐 Configurações Adicionais (Opcionais)
- [ ] Domínio real configurado em `NEXT_PUBLIC_APP_URL`
- [ ] Google Search Console verificado
- [✅] Imagem OG criada (1200x630px) em `public/OG.png`

## 🎯 Teste de Analytics

Após configurar e fazer deploy:

1. **Teste GA4**:
   - Acesse seu site
   - Espere 5-10 minutos
   - Verifique no GA4 em "Relatórios → Tempo real"

2. **Teste Meta Pixel**:
   - Instale a extensão "Meta Pixel Helper"
   - Acesse seu site
   - Verifique se o Pixel está ativo e registrando PageView

## � Eventos do Meta Pixel Implementados

Seu projeto já tem um utilitário para rastreamento de eventos em `src/utils/metaPixel.ts`:

- **Contact** - Cliques no WhatsApp/formulário
- **Lead** - Envio de formulários de interesse
- **InitiateCheckout** - Início do processo de reserva
- **Purchase** - Conclusão de reserva
- **Search** - Pesquisas de passeios/transfers
- **Schedule** - Agendamento de passeios

**Uso:**
```typescript
import { metaPixelEvents } from '@/utils/metaPixel';

// Para contato via WhatsApp
metaPixelEvents.contact();

// Para envio de formulário
metaPixelEvents.lead();

// Para conclusão de compra
metaPixelEvents.purchase(valor, 'BRL');
```

## �🚨 IMPORTANTE

**Sem analytics configurados, você vai queimar R$70/dia sem saber:**
- Qual anúncio está funcionando
- Qual página gera mais conversões
- Custo por aquisição
- Retorno sobre investimento

Configure TUDO antes de ligar os anúncios!