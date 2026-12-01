# Radar Mouçós

Aplicação web instalável (PWA) para acompanhar notícias e eventos públicos relacionados com Mouçós, Vila Real.

## O que esta primeira versão faz
- Painel adaptado a telemóvel.
- Pesquisa e filtro de notícias por texto/categoria.
- Recolha automática de resultados do Google News RSS para termos definidos em `sources.json`.
- Atualização programada pelo GitHub Actions a cada 30 minutos.
- Notificações do navegador enquanto o painel está aberto e com permissão concedida.
- Pode ser instalada no ecrã inicial do Android através do Chrome.

## Limitações importantes
- Esta versão não faz scraping de páginas/grupos do Facebook. Resultados públicos do Facebook podem surgir se estiverem indexados em pesquisas, mas não existe garantia de cobertura.
- Para recolher publicações de páginas Facebook de forma estável, é necessário configurar a Meta Graph API, uma aplicação Meta e permissões aprovadas. Grupos privados não são monitorizados.
- As notificações desta versão são notificações locais quando o painel está aberto. Push real com a aplicação fechada exige um serviço de push e backend de subscrições; isso fica para uma segunda fase.
- O GitHub Actions pode atrasar tarefas agendadas e tem limites de utilização. Não é um serviço de monitorização em tempo real.
- Verifique sempre a publicação original; resultados automáticos podem ser irrelevantes ou duplicados.

## Publicar gratuitamente no GitHub Pages
1. Crie/entre numa conta em https://github.com.
2. Crie um repositório público chamado `radar-moucos`.
3. Carregue todos os ficheiros desta pasta para a raiz do repositório (incluindo a pasta `.github`).
4. Em Settings > Pages, escolha **GitHub Actions** como Build and deployment source.
5. Em Actions, confirme que os workflows estão ativos. Execute manualmente `Radar Mouços - recolha automática` uma vez.
6. O workflow `Publicar Radar Mouços` publica o site. O endereço será `https://SEU-UTILIZADOR.github.io/radar-moucos/`.

## Instalar no Samsung
1. Abra o endereço do site no Chrome.
2. Menu ⋮ > Adicionar ao ecrã principal / Instalar aplicação.
3. Abra o Radar Mouçós e toque em **Ativar notificações**.
4. Permita as notificações no Android e no Chrome.

## Personalizar pesquisas
Edite `sources.json` e acrescente termos específicos das aldeias, associações, escolas e coletividades. Evite consultas demasiado genéricas.

## Próxima fase recomendada
- Recolher fontes oficiais e páginas públicas concretas.
- Integrar Meta Graph API para páginas que autorizem o acesso.
- Implementar Web Push real com VAPID e armazenamento de subscrições.
- Adicionar gestão de aldeias, fontes e revisão de falsos positivos.
