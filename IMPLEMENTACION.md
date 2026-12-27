# Mayner Labs 2.0 · Inventario

**183 rutas únicas en 12 categorías.** 181 flujos principales ejercitados en Chromium y dos rutas de voz con comprobación parcial. Una herramienta compartida aparece en varias categorías del panel, pero se cuenta una sola vez en esta lista. La administración, el buscador y las preferencias quedan fuera del total.

## Plataforma

- Inicio con saludo, hora local, categorías, accesos rápidos, resumen de tareas y hábitos a petición, favoritos, recientes, novedades, instalación, compartir y tres modos de apariencia.
- Búsqueda por palabras relacionadas, errores tipográficos y teclado. Menú lateral colapsable y navegación inferior. Iconos Lucide, Inter y gráficos ML locales.
- Modo visitante en IndexedDB y modo propietario con sesión privada, copia local cifrada, cola de sincronización, versiones por módulo y restauración JSON. El original v1 permanece privado e intacto.
- En `/#space` están la sesión, exportación y recuperación. `/#admin` requiere la sesión del propietario. Permite configurar el inicio, ordenar categorías, destacar y ocultar, consultar mensajes y aperturas recibidas, revisar Blobs y la disponibilidad de tasas. El envío de sugerencias y errores se hace desde `/#report`.
- PWA con iconos, manifiesto, Service Worker generado y aviso de actualización. El paquete de recursos estáticos incluye librerías para uso sin conexión. Las sesiones y las respuestas de la API no entran en Cache Storage.

## Funciones agrupadas

- **Estudios.** Promedios simple y ponderado, escalas libres (incluidas 10, 20 y 100), mínimos, parciales, asistencia y faltas. Simulación y supletorio por ponderación configurable. Pomodoro, palabras, lectura, APA y portada accesibles desde estudios.
- **Finanzas.** Ingresos y gastos, categorías propias, moneda, balance, historial, filtros, comparación de saldos mensuales mediante barras seleccionables, CSV, Excel y PDF en `/#finance`. Las cuotas y la amortización comparten `/#loan`. Las deudas, cobros, préstamos personales, pagos periódicos y suscripciones usan registros independientes.
- **Productividad.** Los registros de tareas incluyen subtareas, prioridades, fechas, porcentaje mediante barra de progreso en el resumen y conteos por estado. Kanban permite mover tareas con botones. La papelera recupera registros. Los hábitos guardan fechas y racha. Hay calendarios mensual, semanal y diario, y planificadores. Los avisos requieren consentimiento y una pestaña activa. Cerrar o suspender el navegador puede impedirlos.
- **Matemáticas.** Las calculadoras básica y científica reciben expresiones. Las funciones, derivadas e integrales definidas usan un Worker y un árbol matemático restringido. Estadística agrupa media, mediana, moda, varianza y desviación poblacionales. Las bases agrupan binario, octal, decimal y hexadecimal.
- **Documentos e imágenes.** Selección y arrastre, proceso local, vista previa y descarga. El compresor PDF rasteriza, puede perder calidad, enlaces y selección de texto. La extracción de texto requiere una capa legible. La firma es visual. El procesamiento múltiple admite JPEG, PNG y WebP. Los nombres de archivo y tamaños se muestran al procesar. La reducción puede ser negativa.
- **Escritura y digital.** Palabras, caracteres, párrafos y páginas en un contador. Notas rápidas y enriquecidas con autoguardado. El editor Markdown filtra etiquetas y la vista HTML/CSS usa un iframe aislado. El lector QR admite foto o cámara. Las contraseñas se generan localmente con Web Crypto y no se guardan.
- **Conversión.** Unidades, zonas horarias y divisas. Frankfurter aporta tasas fechadas con base USD, caché de una hora y reutilización del último valor válido si falla la consulta.
- **Negocios.** Productos y existencias iniciales se enlazan con las ventas por nombre exacto. Resumen diario y mensual, barras y descargas desde ventas. Cuentas por cobrar compartidas con finanzas. Proformas, cotizaciones y recibos en USD sin autorización tributaria del SRI.
- **Organización y utilidades.** Se reutilizan calendario, planes, avisos y cuenta regresiva. Las tallas son equivalencias aproximadas de calzado adulto.

## Verificación y alcance

- `npm test` comprueba acceso, CSRF, límites de intentos, migración, conservación del archivo v1, conflictos de escritura, buzón, estadísticas, precisión de importes, cuotas, notas, cálculos y PDFs.
- `npm run build` compila el sitio y genera la lista cerrada de recursos de la PWA. `npm audit` se ejecutó tras actualizar PDF.js.
- `npm run test:browser` ejecuta la compilación con la CSP del sitio y Blobs temporal. Para cada ruta prueba un flujo representativo con entradas, generación de salida o cambios de registro. Revisa desbordes antes y después, errores de consola, exportaciones financieras, búsqueda por los cinco ejemplos, uso de teclado, favoritos, resumen, modo oscuro, restauración de copia local, sesión privada, guardado sin red, sincronización al reconectar, cierre de sesión y caché. Verifica la portada a 320, 390, 768, 1024 y 1440 píxeles.
- **Pendientes de comprobación real.** Voz y dictado con micrófono y salida de audio, cámara física (sí se probó QR desde imagen), notificaciones nativas, compartir con otras aplicaciones, instalación en Android y iPhone y revisión en Safari, Firefox y Edge. Estas capacidades dependen del dispositivo y los permisos. No se ha certificado conformidad completa WCAG.
- **Límites funcionales.** Pruebas de recorrido, sin cobertura exhaustiva de formatos o reglas institucionales. El supletorio usa ponderación, la estadística es poblacional, el cálculo integral es numérico para funciones continuas y las ecuaciones son reales. Las plantillas usan fuentes latinas. PDF cifrado, OCR y firma digital certificada quedan fuera del flujo. Los presupuestos y registros financieros auxiliares se expresan en USD. Cambiar moneda en el panel separa saldos sin convertirlos. La recurrencia avanza por confirmación del usuario. Los datos de visitantes dependen del perfil local. El contador de aperturas es aproximado y no mide usuarios.
- **Operación.** La disponibilidad, cuotas y registros del proveedor se confirman en Netlify. Las pruebas locales se ejecutan sin datos reales ni credenciales de producción. No se requiere SQL.

## Rutas por categoría principal

### Estudios (19)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Promedio de notas | `/#average` | Superada |
| Promedio ponderado | `/#weighted` | Superada |
| Escala de calificaciones | `/#score` | Superada |
| Nota necesaria | `/#needed` | Superada |
| Simulador de examen | `/#exam` | Superada |
| Supletorio | `/#retake` | Superada |
| Porcentaje de asistencia | `/#attendance-rate` | Superada |
| Referencias APA 7 | `/#apa` | Superada |
| Materias | `/#subjects` | Superada |
| Notas por parcial | `/#grades` | Superada |
| Registro de asistencia | `/#attendance` | Superada |
| Horario semanal | `/#schedule` | Superada |
| Agenda de exámenes | `/#exams` | Superada |
| Calendario de entregas | `/#deliveries` | Superada |
| Planificador de estudios | `/#study` | Superada |
| Flashcards | `/#cards` | Superada |
| Cuestionarios personalizados | `/#quiz` | Superada |
| Organizador de apuntes | `/#notes` | Superada |
| Portada académica | `/#cover` | Superada |

### Finanzas (18)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Descuentos | `/#discount` | Superada |
| Propinas | `/#tip` | Superada |
| IVA configurable | `/#tax` | Superada |
| Porcentajes | `/#percent` | Superada |
| Interés simple | `/#simple` | Superada |
| Interés compuesto | `/#compound` | Superada |
| Calculadora de ahorro | `/#save` | Superada |
| Dividir gastos | `/#split` | Superada |
| Préstamos y cuotas | `/#loan` | Superada |
| Presupuesto mensual | `/#budget` | Superada |
| Metas de ahorro | `/#saving` | Superada |
| Deudas | `/#debts` | Superada |
| Dinero prestado | `/#loans` | Superada |
| Cuentas por cobrar | `/#receivable` | Superada |
| Recordatorios de pagos | `/#payments` | Superada |
| Gastos recurrentes | `/#recurring` | Superada |
| Suscripciones | `/#subscriptions` | Superada |
| Control de gastos | `/#finance` | Superada |

### Productividad (14)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Lista de tareas | `/#tasks` | Superada |
| Objetivos personales | `/#goals` | Superada |
| Hábitos y rachas | `/#habits` | Superada |
| Planificador diario | `/#daily` | Superada |
| Planificador semanal | `/#weekly` | Superada |
| Matriz de Eisenhower | `/#matrix` | Superada |
| Recordatorios | `/#reminders` | Superada |
| Tablero Kanban | `/#kanban` | Superada |
| Papelera | `/#trash` | Superada |
| Pomodoro | `/#pomodoro` | Superada |
| Temporizador | `/#timer` | Superada |
| Cronómetro | `/#stopwatch` | Superada |
| Bloc enriquecido | `/#rich` | Superada |
| Notas rápidas | `/#quick` | Superada |

### Matemáticas (23)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Mínimo común múltiplo | `/#lcm` | Superada |
| Máximo común divisor | `/#gcd` | Superada |
| Fracciones | `/#fraction` | Superada |
| Regla de tres simple | `/#rule` | Superada |
| Regla de tres compuesta | `/#rule2` | Superada |
| Potencias y raíces | `/#powers` | Superada |
| Ecuaciones de primer y segundo grado | `/#equation` | Superada |
| Sistemas de ecuaciones | `/#system` | Superada |
| Matrices | `/#matrices` | Superada |
| Estadística descriptiva | `/#stats` | Superada |
| Probabilidad básica | `/#probability` | Superada |
| Factorial | `/#factorial` | Superada |
| Combinaciones y permutaciones | `/#combination` | Superada |
| Áreas y perímetros | `/#area` | Superada |
| Volúmenes | `/#volume` | Superada |
| Teorema de Pitágoras | `/#pythagoras` | Superada |
| Trigonometría | `/#trig` | Superada |
| Bases numéricas | `/#bases` | Superada |
| Calculadora básica | `/#basic` | Superada |
| Calculadora científica | `/#scientific` | Superada |
| Derivadas | `/#derivative` | Superada |
| Integrales definidas | `/#integral` | Superada |
| Gráfica de funciones | `/#graph` | Superada |

### Documentos y PDF (16)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Unir PDF | `/#merge` | Superada |
| Dividir PDF | `/#split-pdf` | Superada |
| Extraer páginas | `/#extract` | Superada |
| Reordenar PDF | `/#order-pages` | Superada |
| Eliminar páginas | `/#remove-pages` | Superada |
| Rotar PDF | `/#rotate-pdf` | Superada |
| Comprimir PDF | `/#compress-pdf` | Superada |
| PDF a imágenes | `/#pdf-pics` | Superada |
| Extraer texto de PDF | `/#pdf-text` | Superada |
| Marca de agua en PDF | `/#watermark` | Superada |
| Numerar páginas | `/#number-pages` | Superada |
| Firma visual | `/#signature` | Superada |
| Texto a PDF | `/#text-pdf` | Superada |
| Currículum | `/#resume` | Superada |
| Carta formal | `/#letter` | Superada |
| Certificado | `/#certificate` | Superada |

### Imágenes (15)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Selector de colores | `/#picker` | Superada |
| Comprimir imágenes | `/#compress` | Superada |
| Redimensionar imágenes | `/#resize` | Superada |
| Recortar imágenes | `/#crop` | Superada |
| Rotar imágenes | `/#rotate` | Superada |
| Cambiar calidad | `/#quality` | Superada |
| JPG o WebP a PNG | `/#png` | Superada |
| PNG o WebP a JPG | `/#jpg` | Superada |
| Convertir a WebP | `/#webp` | Superada |
| Imágenes a PDF | `/#images-pdf` | Superada |
| Crear collage | `/#collage` | Superada |
| Texto y marca de agua | `/#image-text` | Superada |
| Paleta de colores | `/#palette` | Superada |
| Eliminar metadatos | `/#metadata` | Superada |
| Diseñar publicación | `/#post` | Superada |

### Texto y escritura (15)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Contador de palabras | `/#word-count` | Superada |
| Tiempo de lectura | `/#reading` | Superada |
| Mayúsculas | `/#uppercase` | Superada |
| Minúsculas | `/#lowercase` | Superada |
| Capitalizar títulos | `/#capitalize` | Superada |
| Eliminar espacios duplicados | `/#spaces` | Superada |
| Eliminar líneas repetidas | `/#unique` | Superada |
| Orden alfabético | `/#sort` | Superada |
| Buscar y reemplazar | `/#replace` | Superada |
| Comparar textos | `/#compare` | Superada |
| Texto de prueba | `/#sample` | Superada |
| Editor Markdown | `/#markdown` | Superada |
| Notas descargables | `/#notepad` | Superada |
| Texto a voz | `/#speech` | Parcial · interfaz y detección |
| Dictado por voz | `/#dictate` | Parcial · interfaz y detección |

### Conversores (15)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Longitud | `/#length` | Superada |
| Peso y masa | `/#mass` | Superada |
| Temperatura | `/#temperature` | Superada |
| Área | `/#surface` | Superada |
| Volumen | `/#capacity` | Superada |
| Tiempo | `/#time` | Superada |
| Velocidad | `/#speed` | Superada |
| Energía | `/#energy` | Superada |
| Presión | `/#pressure` | Superada |
| Potencia | `/#power` | Superada |
| Almacenamiento digital | `/#bytes` | Superada |
| Consumo de combustible | `/#fuel-rate` | Superada |
| Ángulos | `/#angle` | Superada |
| Zonas horarias | `/#zone` | Superada |
| Divisas | `/#currency` | Superada |

### Herramientas digitales (17)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Contraseña segura | `/#password` | Superada |
| Nombre de usuario | `/#username` | Superada |
| Generador de UUID | `/#uuid` | Superada |
| Enlace de WhatsApp | `/#whatsapp` | Superada |
| Enlace de correo | `/#mailto` | Superada |
| Firma de correo | `/#email-sign` | Superada |
| Formatear y validar JSON | `/#json` | Superada |
| JSON a CSV | `/#json-csv` | Superada |
| CSV a JSON | `/#csv-json` | Superada |
| Codificación URL | `/#url` | Superada |
| Base64 | `/#base64` | Superada |
| HEX, RGB y HSL | `/#colors` | Superada |
| Degradados CSS | `/#gradient` | Superada |
| Vista HTML y CSS | `/#html` | Superada |
| Generador QR | `/#qr` | Superada |
| Lector QR | `/#qr-reader` | Superada |
| Generador de favicon | `/#favicon` | Superada |

### Emprendimiento (13)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Precio de venta | `/#price` | Superada |
| Comisiones | `/#commission` | Superada |
| Margen de ganancia | `/#margin` | Superada |
| Rentabilidad | `/#roi` | Superada |
| Punto de equilibrio | `/#break-even` | Superada |
| Costos de producción | `/#cost` | Superada |
| Productos e inventario | `/#products` | Superada |
| Ventas y reportes | `/#sales` | Superada |
| Clientes | `/#clients` | Superada |
| Proveedores | `/#suppliers` | Superada |
| Cotización | `/#quote` | Superada |
| Recibo | `/#receipt` | Superada |
| Proforma | `/#proforma` | Superada |

### Calendario y organización (1)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Calendario | `/#events` | Superada |

### Utilidades cotidianas (17)

| Herramienta | Ruta | Prueba de recorrido |
|---|---|---|
| Lista de compras | `/#shopping` | Superada |
| Edad exacta | `/#age` | Superada |
| Diferencia entre fechas | `/#dates` | Superada |
| Sumar y restar días | `/#add-days` | Superada |
| Días hábiles | `/#business` | Superada |
| Reloj mundial | `/#clock` | Superada |
| Cuenta regresiva | `/#countdown` | Superada |
| Sorteo de nombres | `/#raffle` | Superada |
| Ruleta aleatoria | `/#wheel` | Superada |
| Dividir equipos | `/#teams` | Superada |
| Número aleatorio | `/#random` | Superada |
| Cara o cruz | `/#coin` | Superada |
| Dados | `/#dice` | Superada |
| Consumo eléctrico | `/#electric` | Superada |
| Gasto de combustible | `/#fuel` | Superada |
| Distancia y tiempo | `/#travel` | Superada |
| Tallas de calzado | `/#sizes` | Superada |
