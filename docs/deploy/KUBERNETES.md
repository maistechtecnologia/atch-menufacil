# MenuFácil no Kubernetes MaisTech

- URL: https://menufacil.maistechtecnologia.com.br
- Cluster: do-nyc1-alphatech-k8s; namespace: menufacil.
- GitOps privado: https://github.com/maistechtecnologia/menufacil-gitops
- Aplicação ArgoCD: menufacil; sincronização manual.
- Frontend React em `/`; API Java 21 em `/api`; TLS via letsencrypt-prod. Probes: liveness em `/api/actuator/health/liveness`; readiness em `/api/actuator/health/readiness`, incluindo banco.
- Banco `menufacil`, usuário `menufacil`, no servidor compartilhado `db-alphatechia`; TLS verify-full com CA montada em `/db-ca/ca.crt`. Credenciais somente no Secret `menufacil-runtime`. Pool máximo 2 e mínimo ocioso 0; atualização Recreate evita sobreposição de conexões entre versões da API.

## Estado inicial

Esta instalação contém os dados demonstrativos locais já compatibilizados com Java. Não contém migração dos dados do servidor legado. As senhas remotas de demonstração foram trocadas e o acesso está em `.env.kubernetes-access` (ignorado pelo Git). Uploads S3, e-mail SES e WhatsApp ainda não estão configurados.

Flyway e alteração automática de schema estão desligados. Antes de habilitar migrações futuras, corrigir e validar a transição do schema Node/Java; não executar o seed Node no banco remoto. O script `scripts/local-java-demo-compat.sql` documenta os ajustes usados na cópia local antes da transferência.

## Imagens da primeira publicação

- API: `docker.io/alphatechia/menufacil-api@sha256:6b52119aab4be677119386b76b7e0c4841ed8ac758646ec3583db48f92704e93`
- Web: `docker.io/alphatechia/menufacil-web@sha256:ec2e89f62a402421aefbc4f39f468d7ff7d6f26521a90999ac3fa8b0cdc73822`

Fonte: branch `redesign/screens-verde-fresco`, HEAD `8393011`, com correção do perfil Garçom no seed e ajustes locais de build. O Dockerfile.runtime usa o JAR produzido por `mvn package` com Java 21. Validação: 436 testes Java aprovados, incluindo regressão de acesso anônimo somente às duas probes e build TypeScript/Vite aprovado. Publicações seguintes devem gerar nova tag e atualizar os digests no GitOps.

## Operação

```sh
kubectl get deployment,pods,ingress,certificate -n menufacil
kubectl logs -n menufacil deployment/menufacil-api --tail=100
kubectl get application menufacil -n argocd
```

Rollback: restaurar os digests anteriores no GitOps e sincronizar a aplicação manualmente, preservando os dados. Não aplicar rollback de schema sem analisar compatibilidade.

Modo claro: tokens semânticos inline para respeitar o escopo escuro da barra lateral; contraste reforçado em navegação, campos e superfícies. Build TypeScript/Vite aprovado; dashboard e PDV conferidos no navegador publicado, com alternância claro/escuro e menu móvel a 390 px.

## DeepSeek

Modelo fixado no ConfigMap como `DEEPSEEK_MODEL=deepseek-flash`. Chave armazenada somente no Secret `menufacil-runtime`, key `DEEPSEEK_API_KEY`; arquivo local de entrada `.env.deepseek` ignorado pelo Git. Os workflows CD legados passaram a acionamento manual, pois ainda publicam na estrutura antiga; CI de testes segue automática e o ambiente atual continua gerenciado pelo GitOps privado.
