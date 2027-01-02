#!/usr/bin/env python3
"""Cookie policy e privacy policy nelle quattro lingue, da un solo testo.

Ogni riga e' una quadrupla (it, en, es, pt): cosi' le lingue non possono piu'
dire cose diverse. Lo spagnolo nasce dalla pagina inglese, con testata e piede
di una pagina spagnola. Dopo questo va lanciato _build_consenso.py.
"""
import os
import re

L = ('it', 'en', 'es', 'pt')
DATA = ('2 gennaio 2027', '2 January 2027', '2 de enero de 2027', '2 de janeiro de 2027')
MAIL = '<a href="mailto:fgstrategystudio@gmail.com">fgstrategystudio@gmail.com</a>'
E = ' target="_blank" rel="noopener"'
PRE = {'it': '', 'en': '/en', 'es': '/es', 'pt': '/pt'}


def p(*t): return ('p', t)
def h(*t, id=''): return ('h', t, id)
def li(*righe): return ('ul', righe)
def tab(testa, *righe): return ('t', testa, righe)


NOMI = ('Nome|Scopo|Durata', 'Name|Purpose|Duration', 'Nombre|Finalidad|Duración', 'Nome|Finalidade|Duração')
Y1 = ('12 mesi', '12 months', '12 meses', '12 meses')
SESS = ('Finché non chiudi la scheda', 'Until you close the tab', 'Hasta que cierras la pestaña', 'Até fechar a aba')

COOKIE = [
    p('Questa pagina dice quali cookie e strumenti simili usa francescogizzi.com, a cosa servono e come cambiare idea in qualsiasi momento. Titolare del trattamento è Francesco Gizzi. Per i dati personali in generale vedi la <a href="/privacy">Privacy policy</a>.',
      'This page sets out which cookies and similar tools francescogizzi.com uses, what they are for and how to change your mind at any time. The data controller is Francesco Gizzi. For personal data in general, see the <a href="/en/privacy">Privacy policy</a>.',
      'Esta página explica qué cookies y herramientas similares usa francescogizzi.com, para qué sirven y cómo cambiar de idea en cualquier momento. El responsable del tratamiento es Francesco Gizzi. Para los datos personales en general, consulta la <a href="/es/privacy">Política de privacidad</a>.',
      'Esta página explica quais cookies e ferramentas semelhantes o francescogizzi.com usa, para que servem e como mudar de ideia a qualquer momento. O responsável pelo tratamento é Francesco Gizzi. Para os dados pessoais em geral, veja a <a href="/pt/privacy">Política de privacidade</a>.'),
    h('1. Le tue scelte', '1. Your choices', '1. Tus decisiones', '1. As suas escolhas', id='scelte'),
    p('Al primo accesso compare un banner con <strong>Accetta</strong>, <strong>Rifiuta</strong> e <strong>Personalizza</strong>, da cui accendi o spegni le singole categorie. Chiuderlo con la X equivale a rifiutare. Scorrere la pagina non vale come consenso.',
      'On your first visit a banner offers <strong>Accept</strong>, <strong>Decline</strong> and <strong>Customise</strong>, where you can switch each category on or off. Closing it with the X is the same as declining. Scrolling does not count as consent.',
      'En la primera visita aparece un banner con <strong>Aceptar</strong>, <strong>Rechazar</strong> y <strong>Personalizar</strong>, donde puedes activar o desactivar cada categoría. Cerrarlo con la X equivale a rechazar. Desplazarse por la página no vale como consentimiento.',
      'No primeiro acesso aparece um banner com <strong>Aceitar</strong>, <strong>Recusar</strong> e <strong>Personalizar</strong>, onde você pode ligar ou desligar cada categoria. Fechá-lo no X equivale a recusar. Rolar a página não vale como consentimento.'),
    p('Finché non acconsenti, gli script di Google Analytics e di ChatGPT Ads <strong>non vengono nemmeno scaricati</strong>: a Google e a OpenAI non arriva nulla. Rifiutare non limita in nessun modo l’uso del sito.',
      'Until you consent, the Google Analytics and ChatGPT Ads scripts <strong>are not even downloaded</strong>: nothing reaches Google or OpenAI. Declining does not limit your use of the site in any way.',
      'Hasta que das tu consentimiento, los scripts de Google Analytics y de ChatGPT Ads <strong>ni siquiera se descargan</strong>: a Google y a OpenAI no les llega nada. Rechazar no limita de ningún modo el uso del sitio.',
      'Enquanto você não consentir, os scripts do Google Analytics e do ChatGPT Ads <strong>nem sequer são baixados</strong>: nada chega ao Google nem à OpenAI. Recusar não limita de forma nenhuma o uso do site.'),
    p('La scelta vale <strong>12 mesi</strong>, poi te la richiediamo. Puoi cambiarla quando vuoi da qui o da “Preferenze cookie” in fondo a ogni pagina. Se togli un consenso, i cookie di quella categoria vengono cancellati dal tuo browser.',
      'Your choice lasts <strong>12 months</strong>, then we ask again. You can change it at any time here or through “Cookie preferences” at the bottom of every page. If you withdraw a consent, the cookies in that category are deleted from your browser.',
      'Tu elección vale <strong>12 meses</strong>; después volvemos a preguntarte. Puedes cambiarla cuando quieras aquí o en “Preferencias de cookies” al final de cada página. Si retiras un consentimiento, las cookies de esa categoría se borran de tu navegador.',
      'A sua escolha vale <strong>12 meses</strong>; depois perguntamos de novo. Você pode alterá-la quando quiser aqui ou em “Preferências de cookies” no fim de cada página. Se retirar um consentimento, os cookies dessa categoria são apagados do seu navegador.'),
    ('bottone', ('Gestisci le preferenze', 'Manage your preferences', 'Gestionar las preferencias', 'Gerenciar as preferências')),
    h('2. Strumenti necessari', '2. Necessary tools', '2. Herramientas necesarias', '2. Ferramentas necessárias'),
    p('Fanno funzionare il sito e ricordano la tua scelta. Non richiedono consenso. Stanno nella memoria del browser e non vengono usati per riconoscerti; solo <code>fg_notrack</code>, se attivo, è anche un cookie.',
      'They make the site work and remember your choice. They need no consent. They sit in your browser’s storage and are not used to recognise you; only <code>fg_notrack</code>, when active, is also a cookie.',
      'Hacen funcionar el sitio y recuerdan tu elección. No requieren consentimiento. Están en la memoria del navegador y no se usan para reconocerte; solo <code>fg_notrack</code>, si está activo, es también una cookie.',
      'Fazem o site funcionar e lembram a sua escolha. Não exigem consentimento. Ficam na memória do navegador e não são usados para reconhecer você; só o <code>fg_notrack</code>, se ativo, é também um cookie.'),
    tab(NOMI,
        ('fg_consent_pref', ('La tua scelta categoria per categoria, con la data', 'Your choice category by category, with its date', 'Tu elección categoría por categoría, con la fecha', 'A sua escolha categoria por categoria, com a data'), Y1),
        ('fg_notrack', ('Solo se chiedi di essere escluso dalle statistiche: tiene fuori le tue visite', 'Only if you ask to be left out of the statistics: keeps your visits out', 'Solo si pides quedar fuera de las estadísticas: excluye tus visitas', 'Só se você pedir para ficar fora das estatísticas: exclui as suas visitas'), Y1),
        ('fg_lead_inviata', ('Evita di contare due volte una richiesta inviata dal modulo', 'Prevents a request sent from the form being counted twice', 'Evita contar dos veces una solicitud enviada con el formulario', 'Evita contar duas vezes um pedido enviado pelo formulário'), SESS),
        ('exit_shown', ('Ricorda che hai già chiuso l’invito a scrivermi', 'Remembers that you already closed the invitation to write to me', 'Recuerda que ya cerraste la invitación a escribirme', 'Lembra que você já fechou o convite para me escrever'), SESS),
        ('langScrollPos', ('Ritrova il punto della pagina quando cambi lingua', 'Finds your place on the page when you switch language', 'Recupera el punto de la página al cambiar de idioma', 'Recupera o ponto da página ao mudar de idioma'), SESS)),
    h('3. Cookie analitici', '3. Analytics cookies', '3. Cookies analíticas', '3. Cookies analíticos'),
    p('Attivi <strong>solo con il tuo consenso</strong>. Servono a capire quali pagine vengono lette, da dove arriva chi visita il sito e quali visite diventano una richiesta. Le funzioni pubblicitarie di Google sono spente. Fornitore: <strong>Google Analytics 4</strong> (Google Ireland Limited, con trattamenti anche da parte di Google LLC negli Stati Uniti).',
      'Active <strong>only with your consent</strong>. They show which pages are read, where visitors come from and which visits turn into an enquiry. Google’s advertising features are switched off. Provider: <strong>Google Analytics 4</strong> (Google Ireland Limited, with processing also by Google LLC in the United States).',
      'Activas <strong>solo con tu consentimiento</strong>. Sirven para saber qué páginas se leen, de dónde llegan las visitas y cuáles se convierten en una solicitud. Las funciones publicitarias de Google están desactivadas. Proveedor: <strong>Google Analytics 4</strong> (Google Ireland Limited, con tratamientos también de Google LLC en Estados Unidos).',
      'Ativos <strong>apenas com o seu consentimento</strong>. Mostram quais páginas são lidas, de onde vêm as visitas e quais se tornam um pedido de contato. As funções publicitárias do Google estão desligadas. Fornecedor: <strong>Google Analytics 4</strong> (Google Ireland Limited, com tratamento também pela Google LLC nos Estados Unidos).'),
    tab(NOMI,
        ('_ga', ('Distingue un visitatore dall’altro', 'Tells one visitor from another', 'Distingue un visitante de otro', 'Distingue um visitante do outro'), Y1),
        ('_ga_BDW0NNT2XH', ('Stato della sessione di navigazione', 'State of the browsing session', 'Estado de la sesión de navegación', 'Estado da sessão de navegação'), Y1)),
    h('4. Cookie di marketing', '4. Marketing cookies', '4. Cookies de marketing', '4. Cookies de marketing'),
    p('Attivi <strong>solo con il tuo consenso</strong>. Il pixel di <strong>ChatGPT Ads</strong> (OpenAI) serve a capire quali visite arrivano dagli annunci e quali diventano una richiesta di contatto. Dopo il consenso il codice è caricato da <code>bzrcdn.openai.com</code> e gli eventi sono inviati a OpenAI.',
      'Active <strong>only with your consent</strong>. The <strong>ChatGPT Ads</strong> pixel (OpenAI) shows which visits come from adverts and which turn into an enquiry. After consent the code is loaded from <code>bzrcdn.openai.com</code> and events are sent to OpenAI.',
      'Activas <strong>solo con tu consentimiento</strong>. El píxel de <strong>ChatGPT Ads</strong> (OpenAI) sirve para saber qué visitas llegan de los anuncios y cuáles se convierten en una solicitud de contacto. Tras el consentimiento, el código se carga desde <code>bzrcdn.openai.com</code> y los eventos se envían a OpenAI.',
      'Ativos <strong>apenas com o seu consentimento</strong>. O pixel do <strong>ChatGPT Ads</strong> (OpenAI) mostra quais visitas vêm dos anúncios e quais se tornam um pedido de contato. Após o consentimento, o código é carregado de <code>bzrcdn.openai.com</code> e os eventos são enviados à OpenAI.'),
    tab(NOMI,
        ('__oppref', ('Ricorda l’annuncio da cui sei arrivato', 'Remembers the advert you came from', 'Recuerda el anuncio del que llegaste', 'Lembra o anúncio de onde você veio'), ('30 giorni', '30 days', '30 días', '30 dias')),
        ('__obref', ('Identificativo casuale del browser, per collegare visita e richiesta', 'Random browser identifier, to link a visit to an enquiry', 'Identificador aleatorio del navegador, para unir visita y solicitud', 'Identificador aleatório do navegador, para ligar visita e pedido'), ('365 giorni', '365 days', '365 días', '365 dias'))),
    h('5. Chi riceve i dati', '5. Who receives the data', '5. Quién recibe los datos', '5. Quem recebe os dados'),
    li(('<strong>Google</strong> (Irlanda e USA), statistiche, solo col tuo consenso. <a href="https://policies.google.com/privacy"%s>Informativa di Google</a>.' % E,
        '<strong>Google</strong> (Ireland and USA), statistics, only with your consent. <a href="https://policies.google.com/privacy"%s>Google’s privacy notice</a>.' % E,
        '<strong>Google</strong> (Irlanda y EE. UU.), estadísticas, solo con tu consentimiento. <a href="https://policies.google.com/privacy"%s>Política de Google</a>.' % E,
        '<strong>Google</strong> (Irlanda e EUA), estatísticas, só com o seu consentimento. <a href="https://policies.google.com/privacy"%s>Política do Google</a>.' % E),
       ('<strong>OpenAI</strong> (USA), misurazione delle campagne pubblicitarie, solo col tuo consenso. <a href="https://openai.com/policies/privacy-policy/"%s>Informativa di OpenAI</a>.' % E,
        '<strong>OpenAI</strong> (USA), measurement of advertising campaigns, only with your consent. <a href="https://openai.com/policies/privacy-policy/"%s>OpenAI’s privacy notice</a>.' % E,
        '<strong>OpenAI</strong> (EE. UU.), medición de campañas publicitarias, solo con tu consentimiento. <a href="https://openai.com/policies/privacy-policy/"%s>Política de OpenAI</a>.' % E,
        '<strong>OpenAI</strong> (EUA), medição das campanhas publicitárias, só com o seu consentimento. <a href="https://openai.com/policies/privacy-policy/"%s>Política da OpenAI</a>.' % E),
       ('<strong>Vercel Inc.</strong> (USA), hosting: registra indirizzo IP e tipo di browser nei log tecnici, per sicurezza e affidabilità. Non dipende dal consenso ai cookie.',
        '<strong>Vercel Inc.</strong> (USA), hosting: records IP address and browser type in technical logs, for security and reliability. This does not depend on cookie consent.',
        '<strong>Vercel Inc.</strong> (EE. UU.), alojamiento: registra la dirección IP y el tipo de navegador en los registros técnicos, por seguridad y fiabilidad. No depende del consentimiento de cookies.',
        '<strong>Vercel Inc.</strong> (EUA), hospedagem: registra o endereço IP e o tipo de navegador nos logs técnicos, por segurança e confiabilidade. Não depende do consentimento aos cookies.')),
    p('I trasferimenti fuori dall’Unione europea avvengono con le garanzie previste dal GDPR (Clausole Contrattuali Standard o decisioni di adeguatezza).',
      'Transfers outside the European Union take place under the safeguards required by the GDPR (Standard Contractual Clauses or adequacy decisions).',
      'Las transferencias fuera de la Unión Europea se realizan con las garantías previstas por el RGPD (Cláusulas Contractuales Tipo o decisiones de adecuación).',
      'As transferências para fora da União Europeia ocorrem com as garantias previstas no RGPD (Cláusulas Contratuais-Tipo ou decisões de adequação).'),
    h('6. Intervenire dal browser', '6. Acting from your browser', '6. Actuar desde el navegador', '6. Agir a partir do navegador'),
    p('Puoi cancellare o bloccare i cookie anche dalle impostazioni del browser: ', 'You can also delete or block cookies in your browser settings: ',
      'También puedes borrar o bloquear las cookies en los ajustes del navegador: ', 'Você também pode apagar ou bloquear os cookies nas configurações do navegador: '),
    h('7. Diritti e modifiche', '7. Rights and changes', '7. Derechos y cambios', '7. Direitos e alterações'),
    p('I tuoi diritti e come esercitarli sono nella <a href="/privacy">Privacy policy</a>. Questa pagina cambia quando cambiano gli strumenti del sito o le norme; la data in cima è quella dell’ultima modifica. Per qualsiasi domanda: %s.' % MAIL,
      'Your rights and how to exercise them are in the <a href="/en/privacy">Privacy policy</a>. This page changes when the site’s tools or the rules change; the date at the top is that of the last change. Any questions: %s.' % MAIL,
      'Tus derechos y cómo ejercerlos están en la <a href="/es/privacy">Política de privacidad</a>. Esta página cambia cuando cambian las herramientas del sitio o las normas; la fecha de arriba es la del último cambio. Para cualquier pregunta: %s.' % MAIL,
      'Os seus direitos e como exercê-los estão na <a href="/pt/privacy">Política de privacidade</a>. Esta página muda quando mudam as ferramentas do site ou as normas; a data no topo é a da última alteração. Para qualquer dúvida: %s.' % MAIL),
]
BROWSER = ', '.join('<a href="%s"%s>%s</a>' % (u, E, n) for n, u in [
    ('Chrome', 'https://support.google.com/chrome/answer/95647'), ('Safari', 'https://support.apple.com/guide/safari/sfri11471/mac'),
    ('Firefox', 'https://support.mozilla.org/kb/enhanced-tracking-protection-firefox-desktop'), ('Edge', 'https://support.microsoft.com/microsoft-edge')]) + '.'


def base(b, c, r=('', '', '', '')):
    """Riga Base giuridica / Conservazione / Revoca."""
    T = (('Base giuridica', 'Conservazione', 'Revoca'), ('Legal basis', 'Retention', 'Withdrawal'),
         ('Base jurídica', 'Conservación', 'Revocación'), ('Base legal', 'Retenção', 'Revogação'))
    return ('p', tuple('<strong>%s:</strong> %s<br>\n<strong>%s:</strong> %s' % (T[i][0], b[i], T[i][1], c[i]) +
                       ('<br>\n<strong>%s:</strong> %s' % (T[i][2], r[i]) if r[i] else '') for i in range(4)))


CONS = ('consenso (art. 6.1.a GDPR)', 'consent (Art. 6.1.a GDPR)', 'consentimiento (art. 6.1.a RGPD)', 'consentimento (art. 6.1.a do RGPD)')
REV = ('in qualsiasi momento da “Preferenze cookie” in fondo a ogni pagina', 'at any time through “Cookie preferences” at the bottom of every page',
       'en cualquier momento desde “Preferencias de cookies” al final de cada página', 'a qualquer momento em “Preferências de cookies” no fim de cada página')

PRIVACY = [
    h('1. Titolare del trattamento', '1. Data controller', '1. Responsable del tratamiento', '1. Responsável pelo tratamento'),
    p(*['<strong>Francesco Gizzi</strong><br>\n%s: francescogizzi.com<br>\nEmail: %s' % (w, MAIL) for w in ('Sito web', 'Website', 'Sitio web', 'Site')]),
    h('2. Quali dati e perché', '2. Which data and why', '2. Qué datos y para qué', '2. Quais dados e por quê'),
    p('<strong>Modulo di contatto</strong><br>\nRaccogliamo nome, cognome, azienda, email e servizio richiesto e, se li inserisci, città, telefono e messaggio. Servono solo a rispondere alla tua richiesta e non vengono ceduti a terzi a fini commerciali. Senza i campi obbligatori non possiamo risponderti. Per recapitarceli vengono trasmessi ai fornitori del punto 3.',
      '<strong>Contact form</strong><br>\nWe collect your first name, last name, company, email and requested service and, if you enter them, city, phone and message. They are used only to answer your request and are not passed to third parties for commercial purposes. Without the required fields we cannot reply. To reach us they are sent to the providers in section 3.',
      '<strong>Formulario de contacto</strong><br>\nRecogemos nombre, apellido, empresa, email y servicio solicitado y, si los indicas, ciudad, teléfono y mensaje. Solo sirven para responder a tu solicitud y no se ceden a terceros con fines comerciales. Sin los campos obligatorios no podemos responderte. Para que nos lleguen se transmiten a los proveedores del punto 3.',
      '<strong>Formulário de contato</strong><br>\nColetamos nome, sobrenome, empresa, email e serviço solicitado e, se você os informar, cidade, telefone e mensagem. Servem apenas para responder ao seu pedido e não são cedidos a terceiros para fins comerciais. Sem os campos obrigatórios não podemos responder. Para chegar até nós, são transmitidos aos fornecedores do ponto 3.'),
    base(('misure precontrattuali su tua richiesta (art. 6.1.b GDPR)', 'pre-contractual steps at your request (Art. 6.1.b GDPR)', 'medidas precontractuales a petición tuya (art. 6.1.b RGPD)', 'medidas pré-contratuais a seu pedido (art. 6.1.b do RGPD)'),
         ('fino a 2 anni dalla richiesta, salvo che nasca un rapporto contrattuale', 'up to 2 years from your request, unless a contract follows', 'hasta 2 años desde la solicitud, salvo que nazca una relación contractual', 'até 2 anos após o pedido, salvo se nascer uma relação contratual')),
    p('<strong>Newsletter del blog</strong><br>\nSe ti iscrivi usiamo la tua email solo per mandarti la newsletter.',
      '<strong>Blog newsletter</strong> (Italian blog)<br>\nIf you subscribe, we use your email only to send you the newsletter.',
      '<strong>Newsletter del blog</strong> (blog en italiano)<br>\nSi te suscribes, usamos tu email solo para enviarte la newsletter.',
      '<strong>Newsletter do blog</strong> (blog em italiano)<br>\nSe você se inscrever, usamos o seu email apenas para enviar a newsletter.'),
    base(CONS, ('finché non ti cancelli', 'until you unsubscribe', 'hasta que te des de baja', 'até você cancelar a inscrição'),
         tuple('%s %s' % (x, MAIL) for x in ('scrivendo a', 'by writing to', 'escribiendo a', 'escrevendo para'))),
    p('<strong>Statistiche (Google Analytics 4)</strong><br>\nSolo col tuo consenso: pagine visitate, durata della visita, provenienza, tipo di dispositivo e invio del modulo. Senza consenso non viene inviato nulla a Google.',
      '<strong>Statistics (Google Analytics 4)</strong><br>\nOnly with your consent: pages visited, length of visit, source, type of device and form submission. Without consent nothing is sent to Google.',
      '<strong>Estadísticas (Google Analytics 4)</strong><br>\nSolo con tu consentimiento: páginas visitadas, duración de la visita, procedencia, tipo de dispositivo y envío del formulario. Sin consentimiento no se envía nada a Google.',
      '<strong>Estatísticas (Google Analytics 4)</strong><br>\nSó com o seu consentimento: páginas visitadas, duração da visita, origem, tipo de dispositivo e envio do formulário. Sem consentimento nada é enviado ao Google.'),
    base(CONS, ('al massimo 14 mesi per i dati legati al singolo visitatore', 'at most 14 months for data tied to an individual visitor', 'como máximo 14 meses para los datos vinculados a cada visitante', 'no máximo 14 meses para os dados ligados a cada visitante'), REV),
    p('<strong>Marketing (ChatGPT Ads)</strong><br>\nSolo col tuo consenso il pixel di OpenAI misura quali visite arrivano dagli annunci e quali diventano una richiesta di contatto.',
      '<strong>Marketing (ChatGPT Ads)</strong><br>\nOnly with your consent, OpenAI’s pixel measures which visits come from adverts and which turn into an enquiry.',
      '<strong>Marketing (ChatGPT Ads)</strong><br>\nSolo con tu consentimiento, el píxel de OpenAI mide qué visitas llegan de los anuncios y cuáles se convierten en una solicitud de contacto.',
      '<strong>Marketing (ChatGPT Ads)</strong><br>\nSó com o seu consentimento, o pixel da OpenAI mede quais visitas vêm dos anúncios e quais se tornam um pedido de contato.'),
    base(CONS, ('le durate dei cookie sono nella <a href="/cookie-policy">Cookie policy</a>', 'cookie durations are in the <a href="/en/cookie-policy">Cookie policy</a>', 'la duración de las cookies está en la <a href="/es/cookie-policy">Política de cookies</a>', 'a duração dos cookies está na <a href="/pt/cookie-policy">Política de cookies</a>'), REV),
    h('3. Chi riceve i dati', '3. Who receives the data', '3. Quién recibe los datos', '3. Quem recebe os dados'),
    li(('<strong>Web3Forms</strong>, riceve i dati dei moduli e li inoltra alla nostra email.', '<strong>Web3Forms</strong>, receives the form data and forwards it to our email.', '<strong>Web3Forms</strong>, recibe los datos de los formularios y los reenvía a nuestro email.', '<strong>Web3Forms</strong>, recebe os dados dos formulários e os encaminha ao nosso email.'),
       ('<strong>Telegram</strong> e <strong>Resend</strong>, ci recapitano la notifica di una nuova richiesta, con i dati che hai scritto nel modulo.', '<strong>Telegram</strong> and <strong>Resend</strong>, deliver the new-enquiry notification to us, with what you typed into the form.', '<strong>Telegram</strong> y <strong>Resend</strong>, nos entregan el aviso de una nueva solicitud, con los datos que escribiste en el formulario.', '<strong>Telegram</strong> e <strong>Resend</strong>, nos entregam o aviso de um novo pedido, com os dados que você escreveu no formulário.'),
       ('<strong>Google</strong> (Irlanda e USA), posta elettronica e, solo col tuo consenso, statistiche. <a href="https://policies.google.com/privacy"%s>Informativa di Google</a>.' % E, '<strong>Google</strong> (Ireland and USA), email and, only with your consent, statistics. <a href="https://policies.google.com/privacy"%s>Google’s privacy notice</a>.' % E, '<strong>Google</strong> (Irlanda y EE. UU.), correo electrónico y, solo con tu consentimiento, estadísticas. <a href="https://policies.google.com/privacy"%s>Política de Google</a>.' % E, '<strong>Google</strong> (Irlanda e EUA), email e, só com o seu consentimento, estatísticas. <a href="https://policies.google.com/privacy"%s>Política do Google</a>.' % E),
       ('<strong>OpenAI</strong> (USA), pixel di ChatGPT Ads, solo col tuo consenso. <a href="https://openai.com/policies/privacy-policy/"%s>Informativa di OpenAI</a>.' % E, '<strong>OpenAI</strong> (USA), ChatGPT Ads pixel, only with your consent. <a href="https://openai.com/policies/privacy-policy/"%s>OpenAI’s privacy notice</a>.' % E, '<strong>OpenAI</strong> (EE. UU.), píxel de ChatGPT Ads, solo con tu consentimiento. <a href="https://openai.com/policies/privacy-policy/"%s>Política de OpenAI</a>.' % E, '<strong>OpenAI</strong> (EUA), pixel do ChatGPT Ads, só com o seu consentimento. <a href="https://openai.com/policies/privacy-policy/"%s>Política da OpenAI</a>.' % E),
       ('<strong>Vercel Inc.</strong> (USA), hosting: può registrare indirizzo IP e tipo di browser nei log di sistema, per sicurezza e affidabilità (legittimo interesse, art. 6.1.f GDPR).', '<strong>Vercel Inc.</strong> (USA), hosting: may log IP address and browser type in system logs, for security and reliability (legitimate interest, Art. 6.1.f GDPR).', '<strong>Vercel Inc.</strong> (EE. UU.), alojamiento: puede registrar la dirección IP y el tipo de navegador en los registros del sistema, por seguridad y fiabilidad (interés legítimo, art. 6.1.f RGPD).', '<strong>Vercel Inc.</strong> (EUA), hospedagem: pode registrar o endereço IP e o tipo de navegador nos logs do sistema, por segurança e confiabilidade (interesse legítimo, art. 6.1.f do RGPD).')),
    h('4. Trasferimento dei dati fuori dall’UE', '4. Transfers outside the EU', '4. Transferencias fuera de la UE', '4. Transferências para fora da UE'),
    p('Alcuni di questi fornitori trattano dati fuori dall’Unione europea, anche negli Stati Uniti. Il trasferimento avviene con le garanzie previste dal GDPR (Clausole Contrattuali Standard o decisioni di adeguatezza).',
      'Some of these providers process data outside the European Union, including in the United States. Transfers take place under the safeguards required by the GDPR (Standard Contractual Clauses or adequacy decisions).',
      'Algunos de estos proveedores tratan datos fuera de la Unión Europea, también en Estados Unidos. La transferencia se realiza con las garantías previstas por el RGPD (Cláusulas Contractuales Tipo o decisiones de adecuación).',
      'Alguns destes fornecedores tratam dados fora da União Europeia, inclusive nos Estados Unidos. A transferência ocorre com as garantias previstas no RGPD (Cláusulas Contratuais-Tipo ou decisões de adequação).'),
    h('5. I tuoi diritti', '5. Your rights', '5. Tus derechos', '5. Os seus direitos'),
    p('Puoi chiedere accesso, rettifica, cancellazione, limitazione e portabilità dei tuoi dati, opporti al trattamento e revocare un consenso in qualsiasi momento, senza effetti su quanto fatto prima. Scrivi a %s: rispondiamo entro un mese. Non prendiamo decisioni automatizzate su di te.' % MAIL,
      'You can ask for access, rectification, erasure, restriction and portability of your data, object to processing and withdraw a consent at any time, without affecting what was done before. Write to %s: we reply within one month. We take no automated decisions about you.' % MAIL,
      'Puedes pedir el acceso, la rectificación, la supresión, la limitación y la portabilidad de tus datos, oponerte al tratamiento y retirar un consentimiento en cualquier momento, sin efectos sobre lo anterior. Escribe a %s: respondemos en un mes. No tomamos decisiones automatizadas sobre ti.' % MAIL,
      'Você pode pedir acesso, retificação, exclusão, limitação e portabilidade dos seus dados, opor-se ao tratamento e retirar um consentimento a qualquer momento, sem efeito sobre o que foi feito antes. Escreva para %s: respondemos em até um mês. Não tomamos decisões automatizadas sobre você.' % MAIL),
    p('Puoi anche presentare reclamo al <a href="https://www.garanteprivacy.it"%s>Garante per la protezione dei dati personali</a>.' % E,
      'You can also lodge a complaint with the <a href="https://www.garanteprivacy.it"%s>Italian data protection authority</a> or with the one in your country.' % E,
      'También puedes presentar una reclamación ante la <a href="https://www.garanteprivacy.it"%s>autoridad italiana de protección de datos</a> o la de tu país.' % E,
      'Você também pode apresentar uma reclamação à <a href="https://www.garanteprivacy.it"%s>autoridade italiana de proteção de dados</a> ou à do seu país.' % E),
    h('6. Cookie', '6. Cookies', '6. Cookies', '6. Cookies'),
    p('Senza il tuo consenso usiamo solo strumenti necessari. L’elenco completo, con le durate, e il tasto per cambiare la tua scelta sono nella <a href="/cookie-policy">Cookie policy</a>.',
      'Without your consent we use necessary tools only. The full list, with durations, and the button to change your choice are in the <a href="/en/cookie-policy">Cookie policy</a>.',
      'Sin tu consentimiento usamos solo herramientas necesarias. La lista completa, con la duración, y el botón para cambiar tu elección están en la <a href="/es/cookie-policy">Política de cookies</a>.',
      'Sem o seu consentimento usamos apenas ferramentas necessárias. A lista completa, com as durações, e o botão para mudar a sua escolha estão na <a href="/pt/cookie-policy">Política de cookies</a>.'),
    h('7. Sicurezza e modifiche', '7. Security and changes', '7. Seguridad y cambios', '7. Segurança e alterações'),
    p('Il sito usa solo connessioni cifrate (HTTPS). Se cambiano le norme o gli strumenti aggiorniamo questa pagina: la data in cima è quella dell’ultima modifica.',
      'The site uses encrypted connections only (HTTPS). If the rules or the tools change we update this page: the date at the top is that of the last change.',
      'El sitio usa solo conexiones cifradas (HTTPS). Si cambian las normas o las herramientas actualizamos esta página: la fecha de arriba es la del último cambio.',
      'O site usa apenas conexões criptografadas (HTTPS). Se as normas ou as ferramentas mudarem, atualizamos esta página: a data no topo é a da última alteração.'),
]

TITOLI = {'cookie-policy': ('Cookie Policy', 'Cookie Policy', 'Política de cookies', 'Política de cookies'),
          'privacy': ('Privacy Policy', 'Privacy Policy', 'Política de privacidad', 'Política de privacidade')}
DESCR_ES = {'cookie-policy': 'Qué cookies usa francescogizzi.com, para qué sirven y cómo cambiar de idea.',
            'privacy': 'Cómo trata Francesco Gizzi los datos personales de quien visita el sitio o escribe.'}
AGG = ('Ultimo aggiornamento', 'Last updated', 'Última actualización', 'Última atualização')


def corpo(blocchi, i):
    o = []
    for b in blocchi:
        t = b[1][i] if b[0] not in ('ul', 't') else None
        if b[0] == 'p':
            o.append('  <p>%s</p>' % (t + (BROWSER if t.endswith(': ') else '')))
        elif b[0] == 'h':
            o.append('\n  <h2%s>%s</h2>' % (' id="%s"' % b[2] if b[2] else '', t))
        elif b[0] == 'bottone':
            o.append('  <p><button type="button" class="cookie-gestisci" data-cookie-prefs>%s</button></p>\n  <p class="cookie-nota" data-cookie-stato></p>' % t)
        elif b[0] == 'ul':
            o.append('  <ul>\n' + '\n'.join('    <li>%s</li>' % r[i] for r in b[1]) + '\n  </ul>')
        else:
            o.append('  <table class="privacy-table">\n    <thead><tr>' + ''.join('<th>%s</th>' % x for x in b[1][i].split('|')) + '</tr></thead>\n    <tbody>\n' +
                     '\n'.join('      <tr><td>%s</td><td>%s</td><td>%s</td></tr>' % (n, s[i], d[i]) for n, s, d in b[2]) + '\n    </tbody>\n  </table>')
    return '\n'.join(o)


def main():
    guscio = open('es/servizi-data.html', encoding='utf-8').read()
    for nome, blocchi in (('cookie-policy', COOKIE), ('privacy', PRIVACY)):
        for i, l in enumerate(L):
            f = (l + '/' if l != 'it' else '') + nome + '.html'
            s = open(f if os.path.exists(f) else 'en/%s.html' % nome, encoding='utf-8').read()
            if l == 'es':
                s = s.replace('<html lang="en"', '<html lang="es"')
                for tag in (r'<header class="topbar">.*?</header>', r'<footer class="sitefoot">.*?</footer>'):
                    nuovo = re.search(tag, guscio, re.S).group(0)
                    s = re.sub(tag, lambda m: nuovo, s, flags=re.S)
                s = re.sub(r'<title>.*?</title>', '<title>%s, Francesco Gizzi</title>' % TITOLI[nome][2], s)
                s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + DESCR_ES[nome], s)
                s = re.sub(r'(<link rel="canonical" href=")[^"]*', r'\g<1>https://francescogizzi.com/es/' + nome, s)
            s = re.sub(r'\s*<link rel="alternate" hreflang="es"[^>]*>', '', s)
            s = re.sub(r'(<link rel="alternate" hreflang="en"[^>]*>)', r'\1\n  <link rel="alternate" hreflang="es" href="https://francescogizzi.com/es/%s" />' % nome, s, count=1)
            langs = ''.join('<a href="%s/%s" hreflang="%s" lang="%s"%s>%s</a>' % (PRE[x], nome, x, x, ' aria-current="true"' if x == l else '', x.upper()) for x in ('it', 'en', 'pt', 'es'))
            s = re.sub(r'<div class="tb-langs">.*?</div>', '<div class="tb-langs">%s</div>' % langs, s, flags=re.S)
            m = ('<main id="main-content">\n<div class="container">\n<div class="privacy-wrap">\n\n  <h1>%s</h1>\n  <p class="privacy-date">%s: %s</p>\n\n%s\n\n</div>\n</div>\n</main>'
                 % (TITOLI[nome][i], AGG[i], DATA[i], corpo(blocchi, i)))
            s = re.sub(r'<main.*?</main>', lambda _: m, s, flags=re.S)
            s = re.sub(r'<script>\s*//[^<]*?gestisci-cookie.*?</script>\n?', '', s, flags=re.S)
            s = s.replace('font:500 15px/1 inherit;', 'font:inherit;font-size:15px;font-weight:500;line-height:1;')
            open(f, 'w', encoding='utf-8').write(s)
            print(f, len(re.findall('<h2', s)), 'sezioni')


if __name__ == '__main__':
    main()
