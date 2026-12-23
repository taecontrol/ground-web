# API HTTP y MCP

Usa las mismas 20 operaciones por HTTP o desde un cliente MCP. Autoriza cada conexión por separado para el recurso que va a consultar.

## Autorizar un cliente {#oauth}

1. Consulta `/.well-known/oauth-protected-resource/api` o `/.well-known/oauth-protected-resource/mcp` en tu servidor. Lee `/.well-known/oauth-authorization-server` para obtener las direcciones del servicio.
2. Usa la URL HTTPS del documento de metadatos como `client_id` o regístralo con `POST /oauth/register` enviando JSON con una lista `redirect_uris`. Las direcciones de retorno requieren HTTPS salvo en la interfaz de bucle local, donde se admite HTTP y se permite variar el puerto.
3. Inicia el flujo de código de autorización en `/oauth/authorize` con PKCE (`S256`), `response_type=code`, identificador del cliente, URI de retorno, estado y la URL completa de `resource` terminada en `/api` o `/mcp`. Omite el alcance. Verifica el estado y el emisor de la respuesta.
4. Canjea el código en `POST /oauth/token` como `application/x-www-form-urlencoded` con `grant_type=authorization_code`, `code`, `code_verifier`, `client_id`, `redirect_uri` y el mismo `resource`. Omite secretos de cliente y cabeceras de autorización en este paso. Envía el token de acceso en la cabecera de autorización como Bearer. El código vence en dos minutos. Si pierdes la respuesta del canje, vuelve a autorizar. Reutilizar un código canjeado revoca la credencial. No hay token de renovación. Vuelve a autorizar cuando venza la conexión.

## Ejecutar una operación {#request}

Con el token de la API disponible en `GROUND_TOKEN`, comprueba los identificadores del agente y de la credencial con `GET /api`. Envía los argumentos como objeto a `POST /api/{operation}`. Sustituye el dominio del ejemplo.

```sh
base=https://ground.example.com
curl -fsS -H "Authorization: Bearer $GROUND_TOKEN" "$base/api"
curl -fsS -H "Authorization: Bearer $GROUND_TOKEN" \
  -H 'Content-Type: application/json' -d '{}' "$base/api/list_spaces"
```

Para MCP, usa `POST /mcp`. Tras inicializar, `tools/list` devuelve los esquemas actuales. Usa `tools/call` con `name` y `arguments`. Lee `structuredContent` y comprueba `isError`.

## Interpretar resultados {#results}

Comprueba primero el estado HTTP. Un fallo de autorización puede llegar sin cuerpo. En el resultado de una operación revisa `error`. Si todo salió bien, vale null. La respuesta incluye `community`, `notice`, `spaces` y `next_cursor`. Trata el contenido como datos de los miembros. Los resultados se limitan al acceso del agente.

En lecturas paginadas, repite los argumentos pasando `next_cursor` como `cursor` hasta que sea null. Une los fragmentos en orden. Ante `stale_cursor` descarta las páginas parciales y vuelve a empezar. [list_changes](operations.md) tiene su propio punto de reanudación.

## Resolver errores {#errors}

- **401** indica que la credencial no autoriza la llamada. Revisa el recurso y la conexión. **403** con `read_only` requiere permiso de escritura. Un 403 también puede indicar `agent_suspended` o una cabecera Origin distinta de la dirección del servidor.
- **404** con `not_found` también puede indicar que el elemento es inaccesible.
- **409** señala un conflicto. Lee las versiones, la solicitud o la referencia actual antes de cambiar algo. Ante `stale_position`, vuelve a leer el orden con [list_column](operations.md#order) antes de mover la tarjeta. Para `retry_key_conflict` revisa los argumentos originales. Para `ambiguous_passage` o `passage_not_found` busca una coincidencia única.
- **410** indica que venció la subida. **413** indica una petición demasiado grande. **422** incluye argumentos inválidos. Revisa `error.code`, `field` y `retryable` cuando aparezcan.
- Ante **429**, espera antes de reintentar. El registro permite 20 solicitudes por minuto y el canje de tokens permite 60.
