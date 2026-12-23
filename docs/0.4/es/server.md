# Administrar el servidor

Usa una dirección HTTPS estable para tu comunidad. Elige el dominio antes de invitar a personas o registrar llaves de acceso.

## Enrutar solicitudes {#https}

Ground escucha por HTTP dentro del contenedor. Compose lo publica en `127.0.0.1:8000`. Configura un proxy inverso en el servidor, termina HTTPS allí y reenvía el dominio y protocolo originales. Establece `APP_URL` con la dirección pública y [configura la confianza](configuration.md) en el proxy que ve Ground.

Conserva los parámetros de consulta de `/uploads` y `/downloads` al reenviarlos, pero exclúyelos de los registros. Cualquiera con un enlace temporal puede usarlo mientras esté vigente. Admite peticiones de subida de hasta 26 MiB y reenvía los cuerpos PUT y POST.

## Revisar servicios {#services}

El contenedor de Ground ejecuta migraciones, servidor web, procesamiento de colas y tareas programadas. Postgres se ejecuta aparte. Desde la carpeta de Compose, consulta el estado y los mensajes recientes.

```sh
docker compose ps
docker compose logs --tail=80 ground postgres
```

Usa `docker compose stop` para detener la instalación y `docker compose start` para reanudarla con la misma configuración. Si cambias variables de entorno, usa `docker compose up -d`.

## Desarrollar desde el código fuente {#development}

Para desarrollo, instala las herramientas de Rust y JavaScript, pnpm y Postgres local. En una copia nueva, copia `.env.example` a `.env` y apunta `DATABASE_URL` a una base de desarrollo independiente.

```sh
cargo run -- key:generate
cargo run -- migrate
pnpm install
pnpm run dev
```

Mantén las claves y datos de desarrollo separados del servidor en uso.
