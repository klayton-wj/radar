-- =====================================================================
-- Radar · Etapa 14: pagamentos pelo Stripe (troca o Mercado Pago)
-- Pode rodar mais de uma vez.
-- =====================================================================

-- id do cliente no Stripe (criado no primeiro pagamento)
alter table public.assinaturas add column if not exists stripe_cliente text;
-- assinatura cancelada que ainda vale até o fim do período pago
alter table public.assinaturas add column if not exists cancela_fim boolean not null default false;

-- a coluna mp_preapproval_id passa a guardar o id da assinatura do Stripe (sub_...)
comment on column public.assinaturas.mp_preapproval_id is 'id da assinatura no Stripe (sub_...)';
comment on column public.extras.mp_preapproval_id is 'id da assinatura no Stripe (sub_...)';

-- garante que só o robô mexe em assinaturas (o cliente só lê a própria)
alter table public.assinaturas enable row level security;
revoke insert, update, delete on public.assinaturas from anon, authenticated;
