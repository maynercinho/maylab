# Mayner Labs

Biblioteca de prompts en español con un espacio privado para notas, movimientos en USD y tareas. Un solo propietario. Los visitantes pueden buscar y copiar las publicaciones. Guardar un prompt almacena texto, sin ejecutarlo ni modificar la aplicación.

## Activación en Netlify

1. Desde Netlify, selecciona **Add new project → Import an existing project → GitHub** y elige **maynercinho/maylab** con rama **main**. Si ya conectaste este repositorio, abre su proyecto.
2. Mantén la base vacía. El archivo netlify.toml configura Node 22, comando npm test, carpeta public y funciones en functions.
3. En **Environment variables** añade **MAYLAB_KEY**. Genera una contraseña aleatoria exclusiva de al menos 20 caracteres y guárdala en tu gestor. Configúrala para las funciones de producción. Evita compartirla o ponerla en GitHub. Las vistas previas no necesitan acceso a los datos.
4. Despliega el proyecto o vuelve a desplegar después de cambiar la clave. Usa la URL HTTPS de producción. No arrastres solo la carpeta public a Netlify, ya que necesitas instalar las dependencias y desplegar la función.

## Uso desde el teléfono

Entra con la clave y pulsa **Nuevo prompt**. Escribe o pega el texto, o carga un archivo TXT o Markdown de hasta 200 000 caracteres. Escribe el título y la categoría. Deja desmarcada la opción de publicación para que sea privado. Pulsa **Guardar prompt** y espera la confirmación. Puedes editar, retirar publicaciones, copiar y eliminar. Recarga la página para ver cambios de otros dispositivos.

La sesión dura 12 horas. Cierra sesión en dispositivos compartidos. Para recuperar el acceso, cambia MAYLAB_KEY en Netlify y vuelve a desplegar el mismo proyecto. Las sesiones anteriores dejarán de ser válidas.

## Almacenamiento

Netlify Blobs crea automáticamente el espacio privado maylab-v1 del sitio durante la primera escritura. Sin SQL ni claves de Supabase. La versión inicial permite hasta 4 MB de datos combinados por espacio. Hay límites y posibles cargos del plan de Netlify. Conserva el mismo proyecto para mantener los datos. Descarga periódicamente una copia JSON privada. No subas esa copia a GitHub. Esta versión no importa automáticamente registros locales de la versión anterior.

## Pruebas

Con Node 22 o superior, ejecuta `npm ci` y `npm test`. Se usa el servidor local de Netlify Blobs con datos temporales.
