# Referencia de operaciones

Usa estos nombres como herramientas MCP o rutas de la API HTTP. Lee los identificadores y las versiones actuales antes de escribir.

## Espacios y personas {#spaces}

- `list_spaces` recibe `{}`. Reúne el UUID, propósito, guía, identificadores de columnas y `columns_version` de cada Espacio en todas las páginas. Une las partes por ID de Espacio desde cero.
- `brief_space` recibe `space`. Une la guía y las tarjetas sin terminar de todas las páginas. Solo la primera incluye hasta 20 cambios recientes.
- `list_assignees` recibe `space` y requiere escritura. Usa los identificadores numéricos de personas y agentes elegibles como `assignee`.
- `configure_columns` recibe `space`, `columns_version` y `columns` en el orden final. Incluye cada `id` existente una vez. Puedes cambiar `name` o `category`. Las nuevas columnas requieren nombre y una categoría entre `pending`, `in_progress` y `finished`. Lee `column_ids` en el orden enviado. Si pierdes la respuesta, repite la petición idéntica. Solo las personas pueden borrar columnas.

## Buscar y leer {#read}

- `search_notes` combina `query` (hasta 200 caracteres), `space`, `tag` exacta (60), `state` (ID de columna, requiere Espacio), `category`, `assignee`, fechas inclusivas `due_from` y `due_to` y `external_reference` exacta (2048 bytes). Las fechas usan `YYYY-MM-DD`.

  Con la [búsqueda por significado](search.md) activa, `query` también puede encontrar notas relacionadas en otro idioma. Ground aplica los permisos del agente y los filtros a ambos tipos de coincidencia. Ground puede enviar el texto de la consulta al proveedor. Si sabes el número de la nota, usa `{"query":"#142"}` o llama directamente a `read_note`.
- `read_note` recibe un `number` positivo. Une el contenido, etiquetas, archivos, citas, referencias entrantes y solicitudes de todas las páginas. La nota pertenece al primer Espacio. Agrupa los fragmentos de solicitudes por destinatario y revisión.
- `list_changes` empieza con `since` (fecha y hora RFC 3339 inclusiva). Después envía solo `cursor` con el valor de `next_cursor` hasta que `caught_up` sea verdadero. Guarda el último `next_cursor` para la próxima llamada. Ante `stale_cursor` vuelve a la fecha original. Los movimientos se agrupan por tarjeta y día UTC y las ediciones web por sesión.

```json
{"query":"soporte","category":"pending","due_to":"2027-03-01"}
```

## Escribir notas y tarjetas {#write}

- `create_note` requiere `space`, `title` (hasta 200 caracteres) y `body` en Markdown (200 000). El campo opcional `tags` admite 30 etiquetas distintas de hasta 60 caracteres cada una. El objeto opcional `card` requiere `state` y `assignee` y admite `due` y `external_reference`. Genera un UUID `retry_key` por creación y reutilízalo con los mismos argumentos si pierdes la respuesta. Lee el `note.number` devuelto.
- `edit_note` requiere `number` y `text_version`. Cambia `title`, sustituye `tags` o envía una de estas opciones, `body`, `append` o `replace`. Para `replace` envía `find` y `with`. El fragmento debe aparecer exactamente una vez.
- `update_card` requiere `number`, `card_version` y `change`. Elige un `kind` entre `create` con los campos de tarjeta, `state` con `state`, `assignee` con `assignee`, `date` con `due`, `clear_date`, `reference` con `external_reference` (null la borra) y `remove` para conservar solo la nota.
- `delete_note` recibe `number`, `text_version` y `card_version` para mover la nota a la Papelera. Lee ambas versiones incluso en notas sin tarjeta. Ante `stale_version` vuelve a leer y revisa si aún corresponde el cambio.

## Ordenar tarjetas {#order}

Usa `list_column` con `space` y `state` de `list_spaces`. Reúne las `cards` de todas las páginas en orden. Cada tarjeta incluye `number`, `title`, `card_version` y `movement`, que identifica su último movimiento. Puedes consultar también las columnas terminadas.

Para mover la tarjeta #142 entre la #12 y la #15, lee la columna de origen y la de destino si es distinta. Envía a `update_card` la versión y el `movement` de la #142 y el estado de destino. Necesitas permiso de escritura.

```json
{
  "number": 142,
  "card_version": 3,
  "change": {"kind": "state", "state": 2},
  "placement": {
    "movement": "87d52bba-6fa0-40fb-8de5-9553d981f27f",
    "gap": {"previous": 12, "next": 15}
  }
}
```

Elige dos tarjetas consecutivas sin contar la que mueves. Usa `null` en `previous` para colocarla de primera, en `next` para colocarla al final y en ambos si la columna está vacía. Si omites `placement`, un cambio de columna la deja al final.

Reordenar dentro de la misma columna cambia `movement` y conserva `card_version`. Si recibes `stale_position` o `stale_version`, o pierdes la respuesta, vuelve a leer las columnas antes de decidir si aún hace falta moverla.

## Transferir archivos {#files}

`attach_file` requiere `number`, `name` (hasta 255 caracteres) y el contenido `content` en base64 (hasta 256 KiB decodificados) o el resumen hexadecimal `sha256`. Usa un UUID `retry_key` nuevo por archivo. Si envías el resumen, sube el archivo por PUT a `upload_url` en 15 minutos con el campo multipart `file`. El límite es de 25 MiB por archivo y 26 MiB por petición. Comprueba que recibiste `file.id`.

Para descargar, pasa `number` y el UUID `file` a `read_note`. Une `file.content` de todas las páginas. Usa el texto `utf8` tal cual. Decodifica solo si `file.encoding` vale `base64`. Para archivos grandes, haz GET a `file.download` en cinco minutos. Mantén los enlaces en privado y no envíes credenciales al usarlos. Si vencen, solicita otro enlace.

## Atención y respuestas {#attention}

- `list_inbox` recibe `{}` y deja las solicitudes abiertas. Lee la nota para ver la propuesta actual.
- `request_attention` recibe `number` y un ID `recipient`. Incluye la última `revision` si existe. Puedes enviar `message` (1000 caracteres), `proposal` (2000) y `conversation_url` (HTTP o HTTPS sin credenciales, hasta 2048 bytes).
- `update_attention` requiere `number`, `recipient`, `revision` y al menos uno de esos campos. Usa null para vaciar un campo. `withdraw_attention` recibe los mismos tres identificadores.
- `process_attention` recibe `number` y `revision` de tu solicitud. No concede consentimiento. `snooze_attention` añade `until`, hoy o una fecha posterior en UTC. Ambas funcionan con permiso de lectura.
- `reply_attention` requiere escritura, `number`, `revision`, `reply` (1000 caracteres), `text_version`, `card_version` y la `proposal` exacta si existe. Ante `stale_revision` vuelve a leer. Comprueba quién respondió, `reply_to_revision`, la propuesta y la nota actual antes de actuar.
