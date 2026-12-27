# Mantenimiento de Mayner Labs

- Trabaja en el checkout existente de maynercinho/maylab. No modifiques EcuaConecta. Respeta los cambios locales ajenos.
- Lee README.md e IMPLEMENTACION.md antes de editar. Mantén las URL de herramientas y el archivo original de Blobs. Cualquier evolución de datos requiere compatibilidad y pruebas de migración no destructiva.
- Conserva la propiedad de las sesiones, las claves fuera del frontend y la caché limitada a estáticos. No registres datos sensibles. Evita servicios que exijan pagos.
- Implementa cambios por módulos. Actualiza el inventario y añade pruebas de resultados, errores, móvil y privacidad según corresponda. Ejecuta npm test, npm run build y npm run test:browser. Revisa consola y desplazamiento horizontal.
- Para las actualizaciones que el propietario pida publicar, haz commits progresivos, comprueba el estado remoto y sube a main sin forzar ni descartar cambios. Verifica el sitio en https://maylabs.netlify.app/ mediante recursos públicos y comunica cualquier bloqueo. Nunca des por publicado un cambio solo porque GitHub haya aceptado el push.
