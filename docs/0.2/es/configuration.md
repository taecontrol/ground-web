# Configuración

Compose lee el archivo .env de la carpeta del proyecto. Solo llegan al contenedor las variables incluidas en environment.

## Dirección y clave {#application}

- `APP_KEY` es obligatoria. Genérala una sola vez durante la [instalación](installation.md) y guarda una copia protegida.
- `APP_URL` usa `http://localhost:8000` por defecto. Indica la dirección exacta que abre el equipo, con HTTPS y el puerto si es distinto del habitual.

## Proxy de confianza {#trusted-proxy}

`TRUSTED_PROXIES` viene vacío. Indica las direcciones IP o las redes en formato CIDR de los proxies que se conectan a Ground, separadas por comas. Usa `*` solo si nadie más puede conectarse directamente a la aplicación.

```dotenv
APP_URL=https://ground.example.com
TRUSTED_PROXIES=10.0.0.4,10.0.1.0/24
```

Sustituye los valores del ejemplo, configura [HTTPS](server.md) y ejecuta `docker compose up -d` para aplicar los cambios.

## Base de datos y archivos {#storage}

Compose establece `DATABASE_URL=postgres://ground:ground@postgres/ground` en la red interna. Para usar una base externa, modifica la definición del servicio y su dependencia de `postgres`. Conserva la base y `/app/storage`. Cambiar la conexión no traslada los datos existentes.

## Opciones de búsqueda {#embeddings}

Esta beta busca por palabras. Deja `SEMANTIC_SEARCH_ENABLED=false`. Compose también pasa `AI_EMBEDDINGS_PROVIDER` (por defecto `openrouter`), `OPENROUTER_API_KEY`, `LOCAL_EMBEDDINGS_URL` y `LOCAL_EMBEDDINGS_MODEL` (vacíos por defecto). El proveedor `openrouter` requiere una clave de API y solicita `data_collection=deny`. El proveedor `local` requiere la URL del servicio local de vectores y el nombre del modelo. Ninguno está conectado a la búsqueda de notas en esta revisión.

## Ejecución sin Compose {#environment}

El repositorio incluye `.env.example` con los ajustes de desarrollo. La imagen de Docker establece `APP_ENV=production`, `APP_DEBUG=false`, `SERVER_HOST=0.0.0.0` y `SERVER_PORT=8000`.

- La aplicación y los registros usan `APP_NAME=Ground`, `APP_ENV=local`, `APP_DEBUG=true`, `LOG_CHANNEL=stderr` y `LOG_LEVEL=info`. Desactiva la depuración en servidores compartidos.
- El almacenamiento usa `DB_CONNECTION=postgres`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database` y `FILESYSTEM_DISK=local`. El ejemplo usa `INERTIA_SSR=false`.
- Las sesiones usan `SESSION_LIFETIME=43200` y `SESSION_MAX_LIFETIME=129600` en minutos, con `SESSION_ENCRYPT=false`. Ground limita la inactividad a 30 días y la duración total a 90 días.
