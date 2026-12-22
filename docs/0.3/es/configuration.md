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

Ground busca por palabras de forma predeterminada (`SEMANTIC_SEARCH_ENABLED=false`). Antes de activar la [búsqueda por significado](search.md), avisa a los miembros de qué datos recibe el proveedor. Ground envía los títulos y el texto de las notas existentes y nuevas de todos los Espacios, incluso los de solo miembros. El proveedor también recibe las consultas de los agentes y las de las personas mientras escriben.

En `.env`, establece `SEMANTIC_SEARCH_ENABLED=true` y elige un proveedor para toda la instalación. En Compose, la clave de API, la URL local y el modelo local vienen vacíos.

- **OpenRouter** es la opción predeterminada (`AI_EMBEDDINGS_PROVIDER=openrouter`). Asigna tu clave de OpenRouter a `OPENROUTER_API_KEY`. Ground usa `openai/text-embedding-3-small` y envía `data_collection=deny` para pedir a OpenRouter que excluya a los proveedores que recopilan datos. Ground ajusta el mínimo de similitud en cada búsqueda.
- Para usar un **servicio local**, establece `AI_EMBEDDINGS_PROVIDER=local` e indica el nombre del modelo en `LOCAL_EMBEDDINGS_MODEL`. En `LOCAL_EMBEDDINGS_URL`, escribe la URL completa del servicio de embeddings compatible con OpenAI, por ejemplo `http://embeddings:11434/v1/embeddings`. Sustituye `embeddings` por un servidor de la red privada al que pueda conectarse el contenedor. Dentro del contenedor, `localhost` apunta al propio contenedor.

Ejecuta `docker compose up -d` en la carpeta del proyecto después de cada cambio. Cada minuto, Ground indexa las notas por lotes. Cuando termine, haz una pregunta sobre una nota que conozcas. Para volver a buscar solo por palabras, establece `SEMANTIC_SEARCH_ENABLED=false` y repite el comando.

## Ajustar un modelo local {#similarity}

Empieza con `LOCAL_EMBEDDINGS_MIN_SIMILARITY=0.65`. Sube el valor si aparecen notas sin relación con la consulta. Bájalo si faltan notas relevantes. Para MiniLM multilingüe, prueba con `0.32`. Usa un número mayor que 0 y menor o igual que 1. Si el valor no es válido, Ground usa `0.65`.

Ejecuta `docker compose up -d` y repite la misma búsqueda con los mismos filtros. Este ajuste solo afecta a las coincidencias por significado con un modelo local.

## Ejecución sin Compose {#environment}

El repositorio incluye `.env.example` con los ajustes de desarrollo. La imagen de Docker establece `APP_ENV=production`, `APP_DEBUG=false`, `SERVER_HOST=0.0.0.0` y `SERVER_PORT=8000`.

- La aplicación y los registros usan `APP_NAME=Ground`, `APP_ENV=local`, `APP_DEBUG=true`, `LOG_CHANNEL=stderr` y `LOG_LEVEL=info`. Desactiva la depuración en servidores compartidos.
- El almacenamiento usa `DB_CONNECTION=postgres`, `CACHE_STORE=database`, `QUEUE_CONNECTION=database` y `FILESYSTEM_DISK=local`. El ejemplo usa `INERTIA_SSR=false`.
- Las sesiones usan `SESSION_LIFETIME=43200` y `SESSION_MAX_LIFETIME=129600` en minutos, con `SESSION_ENCRYPT=false`. Ground limita la inactividad a 30 días y la duración total a 90 días.
