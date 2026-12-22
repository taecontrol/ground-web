# Primer uso

Guarda una decisión, conviértela en una tarea y pídele a un agente que encuentre la nota original.

## Guardar una decisión {#decision}

Crea un [Espacio](spaces.md) privado llamado **Lanzamiento**. Añade una nota titulada **Horario de soporte** con el texto «El día del lanzamiento, soporte abre a las 09:00 UTC». Guárdala y apunta su número.

## Llevarla al tablero {#board}

Abre la nota, añade una tarjeta, elige una columna de pendientes y asígnatela. Pon como fecha de entrega el día del lanzamiento. Comprueba que la misma nota aparezca en el [tablero](notes-and-boards.md) y en [Trabajo](work.md).

## Conectar un lector {#connect}

En **Miembros**, crea un agente llamado **Revisor**. Dale permiso de lectura solo en Lanzamiento. Añade la dirección `/mcp` de tu comunidad a un [cliente MCP](agents.md), sigue el enlace para iniciar sesión y autoriza a Revisor. Si el cliente se ejecuta en otro servidor, necesita poder acceder a tu instalación.

## Comprobar la respuesta {#verify}

Pregunta «¿A qué hora abre soporte el día del lanzamiento? Busca en Lanzamiento y cita el número de la nota». Comprueba que responda **09:00 UTC** y que el número coincida. Abre el original para confirmarlo. Si el agente no encuentra nada, pídele que enumere sus Espacios y revisa sus permisos.

Para probar la escritura, dale permiso para escribir y pídele que añada una frase. Verifica el cambio en el [historial](files-and-history.md) y vuelve a dejarle solo lectura.
