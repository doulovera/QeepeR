export type Locale = 'en' | 'es'

export const LOCALE_COOKIE = 'qeeper-locale'

// Match every Spanish dialect, while falling back to English for other languages.
export function detectLocale(language?: string | null): Locale {
  return /^es(?:-|_|$)/i.test(language ?? '') ? 'es' : 'en'
}

export function resolveLocale(
  override: string | undefined,
  language?: string | null,
): Locale {
  return override === 'en' || override === 'es'
    ? override
    : detectLocale(language)
}

const en = {
  description:
    'QeepeR is a QR code keeper. It allows you to create, edit, and share QR codes.',
  login: 'Login',
  logout: 'Log out',
  profile: 'Profile',
  accountMenu: 'Account menu',
  destinationUrl: 'Destination URL',
  download: 'Download',
  listError: 'Unable to load your QR codes. Please try again.',
  disabled: 'Disabled',
  active: 'Active',
  views: 'Views',
  all: 'All',
  searchByUrl: 'Search by URL',
  filterByStatus: 'Filter by status',
  sort: 'Sort',
  sortBy: 'Sort by',
  sortStatus: 'Status',
  createFailed: 'Unable to create the QR. Please try again.',
  createEnabledLimit:
    "You've reached your limit of {limit} active QRs. Disable or delete one to create another.",
  createTotalLimit:
    "You've reached the maximum of {limit} QRs for your plan. Delete one to create another.",
  enableLimit:
    "You've reached your limit of {limit} active QRs. Disable another QR first.",
  mainNav: 'Main',
  generator: 'Generator',
  myQrCodes: 'My QR codes',
  dynamicQrs: 'Dynamic QRs',
  faq: 'FAQ',
  close: 'Close',
  heroTitle: 'Free QR code',
  heroTitleEnd: 'generator',
  heroLead: 'Turn a link or text into a static QR code.',
  heroNote: 'No sign-up. No expiration.',
  content: 'Link or text',
  contentPlaceholder: 'Paste a link or type text',
  contentRequired: 'Enter a link or some text first.',
  contentTooLong: 'Too much text for one QR code. Shorten it and try again.',
  clearInput: 'Clear input',
  downloadQr: 'Download QR code',
  downloadFormat: 'Download format',
  sampleQr: 'Sample QR code',
  contentQr: 'QR code for your input',
  scanMe: 'Scan me!',
  featuresTitle: 'More with dynamic QRs',
  featureEditTitle: 'Edit the link',
  featureEditBody:
    'Change where a printed code takes people without printing it again.',
  featureAiTitle: 'Connect your AI',
  featureAiBody:
    'Manage your codes from Claude and other MCP clients.',
  featurePauseTitle: 'Pause a code',
  featurePauseBody:
    'Turn off a link when an offer ends. Switch it back on anytime.',
  faqTitle: 'FAQ',
  faqAccountQ: 'Do I need an account?',
  faqAccountA:
    'You can create and download static QR codes here for free. Sign in to QeepeR to save and manage dynamic codes.',
  faqExpireQ: 'Will my static QR code expire?',
  faqExpireA:
    'The code itself never expires. If you encode a link, keep the destination online so people can still open it.',
  faqEditQ: 'Can I edit a QR code after printing it?',
  faqEditA:
    'Static codes store your link or text directly. If you might need to change the link later, create a dynamic code in QeepeR before you print.',
  faqFormatQ: 'Should I download PNG or SVG?',
  faqFormatA:
    'Choose PNG for documents and screens. SVG stays sharp at any size, making it useful for posters, signs and packaging.',
  backToGenerator: 'Back to generator',
  newQr: 'New QR code',
  activeUsage: '{count} of {limit} active codes',
  activeUsageUnlimited: '{count} active codes',
  savedCodes: 'Saved QR codes',
  noResults: 'No matching codes.',
  clearFilters: 'Clear filters',
  noCodes: 'No saved codes. Use New QR code to add one.',
  sortAz: 'A–Z',
  sortZa: 'Z–A',
  layout: 'Layout',
  listView: 'List view',
  gridView: 'Grid view',
  viewCount: 'views',
  viewCountOne: 'view',
  edit: 'Edit',
  previewOf: 'Preview {url}',
  editOf: 'Edit destination for {url}',
  downloadOf: 'Download {url}',
  manageOf: 'Manage {url}',
  copyLink: 'Copy short link',
  linkCopied: 'Link copied',
  copyManually: 'Copy this link manually.',
  qrPreview: 'QR preview',
  downloadPng: 'Download PNG',
  editDestination: 'Edit destination',
  invalidUrl: 'Enter a valid link, like https://example.com.',
  createHelp:
    'You can change the link at any time without reprinting the code.',
  editHelp: 'The printed QR stays the same when you change the link.',
  createQr: 'Create QR code',
  save: 'Save changes',
  updateFailed: 'Unable to update the destination. Please try again.',
  toastCreated: 'QR code created',
  toastUpdated: 'Destination updated. It can take a few seconds to apply.',
  activeLimitTitle: 'Active code limit',
  manageQr: 'Manage QR code',
  enableQr: 'Enable code',
  disableQr: 'Disable code',
  deleteQr: 'Delete code',
  confirmEnable: 'Enable this code?',
  confirmDisable: 'Disable this code?',
  confirmDelete: 'Delete this code?',
  enableHelp:
    'People can scan it again, and it counts toward your active codes.',
  disableHelp: 'Scans will stop working until you enable it again.',
  deleteHelp:
    'Printed copies of this code will stop working. This cannot be undone.',
  actionFailed: 'Something went wrong. Please try again.',
  toastEnabled: 'QR code enabled',
  toastDisabled: 'QR code disabled',
  toastDeleted: 'QR code deleted',
  apiKeys: 'API keys',
  apiKeysHelp:
    'Connect AI clients to your QRs through MCP. Each key grants access to your account’s QR codes. Revoke keys you no longer use.',
  apiKeyName: 'Key name',
  apiKeyNamePlaceholder: 'e.g. Claude Code',
  apiKeyCreate: 'Create key',
  apiKeyCopyNow: 'Copy this key now.',
  apiKeyShownOnce: 'It will only be shown once.',
  apiKeyConnect: 'Add it to your AI client',
  apiKeyCommandCopy: 'Copy command',
  apiKeyCodexHint:
    'Codex reads the key from QEEPER_API_KEY, so keep it exported in your shell profile.',
  apiKeyHermesHint:
    'Hermes asks for the key: answer yes to authentication and paste it.',
  apiKeyCopy: 'Copy key',
  apiKeyCopied: 'Copied',
  apiKeyDismiss: 'Done',
  apiKeyRefresh: 'Refresh keys',
  apiKeyEmpty: 'No API keys yet.',
  apiKeyCreated: 'Created',
  apiKeyLastUsed: 'Last used',
  apiKeyNever: 'Never',
  apiKeyRevoke: 'Revoke',
  apiKeyRevoked: 'Revoked',
  apiKeyConfirmRevoke:
    'Revoke this API key? Clients using it will immediately lose access.',
  apiKeyLimit:
    'You can have up to 10 active API keys. Revoke one to create another.',
  apiKeyInvalidName: 'Enter a key name between 1 and 80 characters.',
  apiKeyError: 'Unable to update API keys. Please try again.',
  apiKeyLoadError: 'Unable to load API keys. Use Refresh keys to try again.',
  apiKeyCopyError: 'Unable to copy. Select the key and copy it manually.',
}

export type MessageKey = keyof typeof en

const es: Record<MessageKey, string> = {
  description: 'QeepeR te permite crear, editar y compartir códigos QR.',
  login: 'Iniciar sesión',
  logout: 'Cerrar sesión',
  profile: 'Perfil',
  accountMenu: 'Menú de la cuenta',
  destinationUrl: 'URL de destino',
  download: 'Descargar',
  listError: 'No se pudieron cargar tus códigos QR. Inténtalo de nuevo.',
  disabled: 'Desactivado',
  active: 'Activo',
  views: 'Visitas',
  all: 'Todos',
  searchByUrl: 'Buscar por URL',
  filterByStatus: 'Filtrar por estado',
  sort: 'Ordenar',
  sortBy: 'Ordenar por',
  sortStatus: 'Estado',
  createFailed: 'No se pudo crear el QR. Inténtalo de nuevo.',
  createEnabledLimit:
    'Alcanzaste tu límite de {limit} QR activos. Desactiva o elimina uno para crear otro.',
  createTotalLimit:
    'Alcanzaste el máximo de {limit} QR de tu plan. Elimina uno para crear otro.',
  enableLimit:
    'Alcanzaste tu límite de {limit} QR activos. Desactiva otro QR primero.',
  mainNav: 'Principal',
  generator: 'Generador',
  myQrCodes: 'Mis códigos QR',
  dynamicQrs: 'QR dinámicos',
  faq: 'Preguntas',
  close: 'Cerrar',
  heroTitle: 'Generador de',
  heroTitleEnd: 'QR gratis',
  heroLead: 'Convierte un enlace o texto en un QR estático.',
  heroNote: 'Sin registro. Sin vencimiento.',
  content: 'Enlace o texto',
  contentPlaceholder: 'Pega un enlace o escribe texto',
  contentRequired: 'Primero escribe un enlace o un texto.',
  contentTooLong:
    'Es demasiado texto para un código QR. Acórtalo e inténtalo de nuevo.',
  clearInput: 'Borrar contenido',
  downloadQr: 'Descargar código QR',
  downloadFormat: 'Formato de descarga',
  sampleQr: 'Código QR de ejemplo',
  contentQr: 'Código QR de tu contenido',
  scanMe: '¡Escanéame!',
  featuresTitle: 'Más con los QR dinámicos',
  featureEditTitle: 'Edita el enlace',
  featureEditBody:
    'Cambia a dónde lleva un código impreso sin volver a imprimirlo.',
  featureAiTitle: 'Conecta tu IA',
  featureAiBody:
    'Administra tus códigos desde Claude y otros clientes MCP.',
  featurePauseTitle: 'Pausa un código',
  featurePauseBody:
    'Desactiva un enlace cuando termine una oferta. Vuelve a activarlo cuando quieras.',
  faqTitle: 'Preguntas frecuentes',
  faqAccountQ: '¿Necesito una cuenta?',
  faqAccountA:
    'Aquí puedes crear y descargar códigos QR estáticos gratis. Inicia sesión en QeepeR para guardar y administrar códigos dinámicos.',
  faqExpireQ: '¿Mi código QR estático vence?',
  faqExpireA:
    'El código nunca vence. Si contiene un enlace, mantén el destino en línea para que se pueda seguir abriendo.',
  faqEditQ: '¿Puedo editar un código QR después de imprimirlo?',
  faqEditA:
    'Los códigos estáticos guardan tu enlace o texto directamente. Si es posible que cambies el enlace más adelante, crea un código dinámico en QeepeR antes de imprimir.',
  faqFormatQ: '¿Descargo PNG o SVG?',
  faqFormatA:
    'Elige PNG para documentos y pantallas. SVG se ve nítido en cualquier tamaño, ideal para afiches, letreros y empaques.',
  backToGenerator: 'Volver al generador',
  newQr: 'Nuevo código QR',
  activeUsage: '{count} de {limit} códigos activos',
  activeUsageUnlimited: '{count} códigos activos',
  savedCodes: 'Códigos QR guardados',
  noResults: 'Ningún código coincide.',
  clearFilters: 'Quitar filtros',
  noCodes: 'No hay códigos guardados. Usa Nuevo código QR para agregar uno.',
  sortAz: 'A–Z',
  sortZa: 'Z–A',
  layout: 'Diseño',
  listView: 'Vista de lista',
  gridView: 'Vista de cuadrícula',
  viewCount: 'visitas',
  viewCountOne: 'visita',
  edit: 'Editar',
  previewOf: 'Vista previa de {url}',
  editOf: 'Editar destino de {url}',
  downloadOf: 'Descargar {url}',
  manageOf: 'Administrar {url}',
  copyLink: 'Copiar enlace corto',
  linkCopied: 'Enlace copiado',
  copyManually: 'Copia este enlace manualmente.',
  qrPreview: 'Vista previa del QR',
  downloadPng: 'Descargar PNG',
  editDestination: 'Editar destino',
  invalidUrl: 'Ingresa un enlace válido, como https://example.com.',
  createHelp:
    'Puedes cambiar el enlace cuando quieras sin volver a imprimir el código.',
  editHelp: 'El QR impreso no cambia al cambiar el enlace.',
  createQr: 'Crear código QR',
  save: 'Guardar cambios',
  updateFailed: 'No se pudo actualizar el destino. Inténtalo de nuevo.',
  toastCreated: 'Código QR creado',
  toastUpdated: 'Destino actualizado. El cambio puede tardar unos segundos.',
  activeLimitTitle: 'Límite de códigos activos',
  manageQr: 'Administrar código QR',
  enableQr: 'Activar código',
  disableQr: 'Desactivar código',
  deleteQr: 'Eliminar código',
  confirmEnable: '¿Activar este código?',
  confirmDisable: '¿Desactivar este código?',
  confirmDelete: '¿Eliminar este código?',
  enableHelp: 'Se podrá volver a escanear y contará como código activo.',
  disableHelp:
    'Dejará de funcionar al escanearlo hasta que lo vuelvas a activar.',
  deleteHelp:
    'Las copias impresas de este código dejarán de funcionar. No se puede deshacer.',
  actionFailed: 'Algo salió mal. Inténtalo de nuevo.',
  toastEnabled: 'Código QR activado',
  toastDisabled: 'Código QR desactivado',
  toastDeleted: 'Código QR eliminado',
  apiKeys: 'Claves de API',
  apiKeysHelp:
    'Conecta clientes de IA a tus QR mediante MCP. Cada clave da acceso a los códigos QR de tu cuenta. Revoca las claves que ya no uses.',
  apiKeyName: 'Nombre de la clave',
  apiKeyNamePlaceholder: 'p. ej. Claude Code',
  apiKeyCreate: 'Crear clave',
  apiKeyCopyNow: 'Copia esta clave ahora.',
  apiKeyShownOnce: 'Solo se mostrará una vez.',
  apiKeyConnect: 'Agrégala a tu cliente de IA',
  apiKeyCommandCopy: 'Copiar comando',
  apiKeyCodexHint:
    'Codex lee la clave de QEEPER_API_KEY, así que mantenla exportada en el perfil de tu shell.',
  apiKeyHermesHint:
    'Hermes pide la clave: responde que sí a la autenticación y pégala.',
  apiKeyCopy: 'Copiar clave',
  apiKeyCopied: 'Copiada',
  apiKeyDismiss: 'Listo',
  apiKeyRefresh: 'Actualizar claves',
  apiKeyEmpty: 'Aún no hay claves de API.',
  apiKeyCreated: 'Creada',
  apiKeyLastUsed: 'Último uso',
  apiKeyNever: 'Nunca',
  apiKeyRevoke: 'Revocar',
  apiKeyRevoked: 'Revocada',
  apiKeyConfirmRevoke:
    '¿Revocar esta clave de API? Los clientes que la usan perderán el acceso inmediatamente.',
  apiKeyLimit:
    'Puedes tener hasta 10 claves de API activas. Revoca una para crear otra.',
  apiKeyInvalidName: 'Ingresa un nombre de entre 1 y 80 caracteres.',
  apiKeyError:
    'No se pudieron actualizar las claves de API. Inténtalo de nuevo.',
  apiKeyLoadError:
    'No se pudieron cargar las claves de API. Usa Actualizar claves para volver a intentarlo.',
  apiKeyCopyError:
    'No se pudo copiar. Selecciona la clave y cópiala manualmente.',
}

export const messages = { en, es }
