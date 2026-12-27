# Mayner Labs 2.0

Herramientas inteligentes para tu día a día. Proyecto de Mayner Cervantes en [maylabs.netlify.app](https://maylabs.netlify.app/).

## Desarrollo y validación

Usa Node 22.13 o posterior de la rama 22, o Node 24. Desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

El servidor local de Vite conecta la misma API a un almacén de pruebas en `.netlify/local-blobs`. No usa los datos de Netlify. El modo visitante funciona sin clave. Para probar el propietario, inyecta una variable de proceso `MAYLAB_KEY` de desarrollo con al menos 20 caracteres. No copies la clave de producción.

```sh
npm test
npm run build
npm run test:browser
```

La última prueba requiere Chromium instalado en `/usr/bin/chromium` o la variable `CHROMIUM` apuntando al ejecutable. Sirve el resultado real de `dist` con la política CSP de Netlify, un almacén temporal y una sesión de prueba aislada. Las divisas necesitan acceso a Frankfurter al menos una vez. Consulta [IMPLEMENTACION.md](IMPLEMENTACION.md) para el alcance y las limitaciones.

## Estructura

- `src/main.js` monta el panel, la búsqueda y la navegación por fragmentos. Cada URL termina en un identificador estable, por ejemplo `/#needed`.
- `src/ui.js` ofrece el registro de herramientas, campos y salida. Los módulos llaman a `add` para las vistas y a `calc` para los formularios de cálculo.
- `src/records.js` organiza registros, calendario, finanzas y productividad. `src/store.js` separa IndexedDB de visitantes y propietario. `schema.mjs` comparte validaciones con el servidor.
- `functions/lab.mjs` conecta `service.mjs` a Netlify Blobs con consistencia fuerte. No hay base SQL ni cuentas de terceros.
- `scripts/sw.mjs` genera el Service Worker al compilar. Solo incluye archivos estáticos del paquete. La aplicación ofrece activar la nueva versión cuando está lista. Las bibliotecas pesadas se ejecutan bajo demanda.

## Privacidad y copias

Las herramientas públicas se usan sin registro. Los registros de visitantes persisten en el perfil del navegador, incluso tras cerrar la pestaña. En dispositivos compartidos utiliza un perfil independiente. Favoritos y recientes se guardan en ese perfil. La apertura de herramientas se contabiliza por identificador, sin enviar sus entradas ni resultados. El buzón transmite los mensajes enviados expresamente. El dictado puede requerir un servicio del navegador. El conversor de divisas consulta tasas públicas sin mandar el importe.

El acceso de propietario en **Mi espacio** emplea la clave ya configurada en Netlify y una cookie de sesión de 12 horas. Los registros se guardan por módulo bajo `v2/owner/` en `maylab-v1`, con escrituras condicionales por ETag. El registro original `workspace` queda intacto. Al leer por primera vez notas, tareas y dinero se adaptan los datos anteriores. Una lista nueva vacía también prevalece sobre el original. Los prompts antiguos solo se incluyen en la descarga privada del propietario.

El navegador cifra la copia privada local con AES-GCM usando material de clave entregado exclusivamente durante una sesión autenticada. Con una sesión abierta se conservan cambios aunque falle la conexión. Una recarga sin red abre el modo visitante. Para recuperar el espacio privado se necesita conexión y sesión válida. Cambiar la clave puede impedir recuperar cambios locales aún no sincronizados. Revisa el indicador y descarga una copia antes de cambiar de dispositivo o clave.

En **Mi espacio**, descarga el JSON privado antes de restaurar. La restauración acepta copias v2 del mismo modo y reemplaza los módulos incluidos, uno por uno. No reescribe el histórico v1, las estadísticas ni el buzón. Los conflictos conservan la versión local para descargar antes de elegir la remota. Guarda las copias fuera de Git y de dispositivos compartidos.

## Publicación

La rama de producción es `main`. El sitio Netlify existente debe mantener su conexión a GitHub, dominio, variable de funciones `MAYLAB_KEY` y almacén. `netlify.toml` ejecuta las pruebas y la compilación y publica `dist`. No se necesita SQL ni cambio de dominio. Los límites y cobros del plan de Netlify se consultan en el propio proveedor. Las peticiones de escritura se validan con un máximo técnico de 4 MB por módulo.
