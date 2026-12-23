# Instalación

Instala Ground en tu equipo con Docker Compose y crea la primera cuenta de administrador.

## Requisitos {#requirements}

- Docker con Docker Compose
- Git
- OpenSSL

Compose incluye PostgreSQL 18. Si vas a compartir la instalación, elige la [dirección pública](server.md) antes de registrar una llave de acceso.

## Descargar Ground {#download}

Para probar el [orden de las tarjetas](notes-and-boards.md#order), clona la rama de desarrollo en una carpeta aparte. El código de `main` puede cambiar antes de la próxima beta. Para instalar la beta publicada, sigue la [guía de la 0.3](https://ground.taecontrol.com/es/docs/0.3/installation).

```sh
git clone --branch main https://github.com/taecontrol/ground.git ground-preview
cd ground-preview
```

Con la configuración predeterminada de Compose, esta copia empieza sin notas y necesita el puerto 8000 libre. Si ya tienes Ground en marcha en ese puerto, prueba la vista previa en otro equipo.

## Iniciar los servicios {#start}

En una copia nueva, genera la clave para cifrar las cookies. Conserva la misma clave entre reinicios. Si ya existe `.env`, revisa su [configuración](configuration.md) antes de continuar.

```sh
test -e .env || echo "APP_KEY=base64:$(openssl rand -base64 32)" > .env
docker compose up --build -d
docker compose ps
```

Espera a que Postgres esté listo y Ground esté en ejecución. Ground aplica las migraciones al arrancar.

## Crear la primera cuenta {#account}

Para una prueba local, abre [localhost:8000](http://localhost:8000). En un servidor compartido, abre la dirección HTTPS de `APP_URL`. Elige **Empezar**. Deja la pestaña abierta. Tienes una hora para aprobar la solicitud. En la carpeta del proyecto, sustituye `7KQ-M4P` por la referencia que ves en el navegador y apruébala.

```sh
docker compose exec ground ground setup:approve 7KQ-M4P
```

Solo el navegador que pidió el código puede completar la configuración. Vuelve a esa pestaña, ponle un nombre a tu comunidad, escribe tu nombre y correo y crea una llave de acceso. Ya eres administrador.

Quien opera el servidor puede leer todos los datos, incluso los de los Espacios privados. Cuéntaselo al equipo antes de [invitar a alguien](members.md).

La búsqueda por significado viene desactivada. Antes de [elegir un proveedor y activarla](configuration.md), revisa qué notas y consultas recibirá ese proveedor.
