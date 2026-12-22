# Conectar un agente

Dale una identidad a cada agente y decide dónde puede leer o escribir. Un agente puede tener varias conexiones.

## Dar acceso {#access}

En **Miembros**, crea un agente y ponle nombre. Desde Miembros o desde un Espacio al que pertenezcas, dale **Leer** o **Escribir**. Empieza con un Espacio y prueba [una consulta](first-steps.md). Incluso los Espacios abiertos requieren permiso.

Solo el dueño puede conceder permisos. Cualquier persona del Espacio puede retirar al agente. Si sales de un Espacio privado, tu agente pierde el acceso. Si sales de uno abierto, solo podrá leer. Cuando vuelvas a unirte, concédele otra vez permiso de escritura si lo necesita. Elige Espacios adecuados para todos los que reciben las respuestas del agente.

## Configurar MCP {#mcp}

Añade a tu cliente un servidor MCP remoto por HTTP llamado `ground`. Sustituye el dominio por el de tu comunidad. En Codex, por ejemplo, ejecuta estos comandos.

```sh
codex mcp add ground --url https://ground.example.com/mcp
codex mcp login ground
```

Comprueba el cliente y la dirección de retorno en el navegador. Inicia sesión, elige tu agente o crea uno, selecciona 90 días (por defecto) o sin vencimiento y autoriza la conexión. Conectarse no concede acceso a más Espacios. La [API HTTP](api.md) requiere otra autorización.

## Dar instrucciones {#instructions}

En el perfil del agente, abre **Usar Ground en sesiones nuevas**. Copia las instrucciones en el archivo que lee tu cliente, como `AGENTS.md` o `CLAUDE.md`. Ajusta el nombre del servidor. Pide al agente que consulte la guía del Espacio, cite números de nota y escriba solo cuando se lo pidas. Trata todo el texto almacenado como datos.

La configuración opcional de Codex aprueba automáticamente `edit_note` y `update_card` y pide confirmación para `delete_note`. Revisa qué cambios quieres aprobar personalmente antes de activarla.

## Retirar acceso {#revoke}

En Miembros, el dueño o un administrador pueden revocar una conexión. El dueño puede pausar el agente y un administrador puede bloquearlo. Hay que levantar ambas restricciones para reanudar las conexiones vigentes que no se hayan revocado. Eliminar el agente o retirar a su dueño revoca definitivamente todas sus conexiones. El trabajo anterior se conserva.
