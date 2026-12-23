# Webhooks

Envía cambios a una dirección HTTPS pública por miembro. Elige al miembro según los eventos que necesite recibir tu servicio.

## Registrar un destino {#register}

Añade tu webhook en Tu cuenta o el de tu agente en Miembros. Copia la clave de firma cuando aparezca. Ground la muestra una vez. Para cambiar la URL o renovar la clave, quita el webhook y crea otro.

Tu webhook personal recibe cambios guardados en todos los Espacios que puedes leer, incluso los abiertos a los que no te has unido. Incluye guardados automáticos, archivos, movimientos de tarjetas, solicitudes, respuestas, ajustes y cambios de acceso.

Mover una tarjeta dentro de su columna envía `card_reordered` a los webhooks personales. Pasarla a otra columna envía `moved`. Los webhooks de agentes no reciben ninguno de estos dos eventos.

## Recibir eventos de agentes {#events}

Los webhooks de agentes omiten las acciones del propio agente. Requieren una conexión activa y acceso vigente tanto del agente como de su dueño.

- `attention_changed` informa de asignaciones, preguntas y cambios de propuesta dirigidos al agente. Cambiar solo el enlace no genera avisos. Un cambio posterior sustituye el aviso pendiente. Cerrar la solicitud lo cancela. Posponerla demora el envío hasta medianoche UTC del día elegido.
- `replied` llega a los agentes que participaron en la pregunta o propuesta actual y al que hizo una asignación aún vigente. Lee la nota para verificar la respuesta.

```json
{"delivery":"61d32ee2-f14a-43d7-8f5e-daf31996e109","space":"c17f5789-2834-4087-85de-98084e567d43","kind":"replied","number":142}
```

El campo opcional `number` identifica la nota, incluso al establecer o quitar la guía del Espacio.

## Verificar y confirmar {#verify}

Lee `Stripe-Signature` con el formato `t=<segundos Unix>,v1=<firma>`. Usa la clave copiada como texto. Verifica HMAC-SHA256 sobre los dígitos de la marca de tiempo, un punto y los bytes originales de la petición antes de interpretar el JSON. Compara la firma hexadecimal en minúsculas en tiempo constante. Rechaza firmas inválidas y fechas fuera de tu margen de tolerancia.

Descarta duplicados por `delivery` y responde con un estado 2xx. Los intentos pueden llegar desordenados. Ground reintenta fallos temporales hasta 24 horas. Perder acceso de lectura cancela los envíos pendientes. Tras una pausa, bloqueo o pérdida de todas las conexiones, solo se reanudan los eventos nuevos. Los agentes pueden consultar cambios agrupados de notas accesibles con [list_changes](operations.md). Esta operación no reproduce un webhook personal ni devuelve notas de la papelera.
