# Cuenta y llaves de acceso

Entra con una llave de acceso guardada en tu dispositivo o gestor de contraseñas. No hay contraseña ni enlace de recuperación por correo.

## Preferencias {#preferences}

Elige español o inglés y un tema claro, oscuro o el del sistema. Abre Tu cuenta para gestionar llaves, [notificaciones](devices.md), tu [webhook](webhooks.md) personal o tu [pertenencia a la comunidad](members.md).

## Añadir o quitar una llave {#keys}

Elige **Añadir llave de acceso**, confirma tu identidad y selecciona este dispositivo u otro. Ponle un nombre de hasta 60 caracteres. En el otro dispositivo, abre el enlace privado o escanea el código QR. El enlace funciona una vez durante 15 minutos. Crear otro cancela el anterior.

Consulta los cambios recientes en el historial de seguridad. Revisa las fechas de creación y último uso antes de renombrar o quitar una llave. Añade otra antes de quitar la última. Al quitar una llave se cierran las sesiones de tus otros dispositivos.

## Recuperar el acceso {#recovery}

Prueba primero una llave sincronizada o el acceso desde otro dispositivo que ofrece tu navegador. Si perdiste todas las llaves, inicia la recuperación en la pantalla de acceso. Mantén abierta la pestaña y contacta por un canal de confianza a quien opera el servidor.

El operador debe verificar tu identidad y la solicitud antes de ejecutar el ejemplo con tu correo y la referencia actual. La aprobación permite que el navegador que la solicitó sustituya tus llaves.

```sh
docker compose exec ground ground recovery:approve persona@example.com 7KQ-M4P
```

La solicitud vence en una hora. Termina de crear la llave en el navegador original. Los administradores de la comunidad no pueden aprobar la recuperación desde la web.
