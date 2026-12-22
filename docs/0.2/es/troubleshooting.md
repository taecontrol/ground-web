# Solución de problemas

Empieza por el paso que falló. Comprueba el estado del servidor antes de repetir una escritura o reiniciar una conexión.

## Ground no arranca {#startup}

Ejecuta `docker compose ps` y consulta los [registros del servicio](server.md). Comprueba que `.env` tenga la `APP_KEY` original, el puerto 8000 esté disponible y Postgres esté listo. Sin clave, Compose se detiene antes de arrancar.

## Falla el registro o el acceso {#login}

Usa el navegador que solicitó la aprobación. Si venció la solicitud, empieza con otra referencia. Las llaves requieren HTTPS o localhost. Si las redirecciones usan HTTP, revisa `APP_URL` y `TRUSTED_PROXIES`. Si perdiste las llaves, sigue la [recuperación de cuenta](account.md).

## Falta una nota o archivo {#missing}

Quita los filtros, revisa el Espacio y la papelera y compara los permisos del agente con los de su dueño. Lee la nota otra vez para obtener un enlace de descarga nuevo. Si la transferencia sigue fallando, comprueba que el proxy conserve los parámetros y permita ese tamaño.

## Parece que se perdió un cambio {#conflict}

Recarga la nota y consulta el [historial](files-and-history.md). Compara versiones antes de restaurar. Si dudas de que se creara una nota o adjunto, repite la petición exacta con su clave de reintento original. Si no tenía clave, comprueba primero qué se guardó.

## Una integración deja de responder {#integration}

En Miembros, revisa el vencimiento de la conexión, pausas, bloqueos y permisos. Confirma que el cliente use el [recurso OAuth](api.md) correcto. Para [webhooks](webhooks.md), verifica el destino, la clave de firma, el reloj del receptor y las respuestas 2xx. Un agente solo recibe eventos dirigidos a él.
