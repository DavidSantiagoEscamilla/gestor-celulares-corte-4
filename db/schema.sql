CREATE TABLE IF NOT EXISTS usuarios (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username varchar(40) UNIQUE NOT NULL,
  password text NOT NULL,
  nombre varchar(100) NOT NULL,
  email varchar(254) UNIQUE NOT NULL,
  rol varchar(10) NOT NULL DEFAULT 'usuario' CHECK (rol IN ('admin','usuario'))
);
CREATE TABLE IF NOT EXISTS celulares (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id integer NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  marca varchar(60) NOT NULL,
  modelo varchar(100) NOT NULL,
  almacenamiento integer NOT NULL CHECK (almacenamiento BETWEEN 1 AND 32768),
  precio bigint NOT NULL CHECK (precio BETWEEN 0 AND 1000000000)
);
CREATE INDEX IF NOT EXISTS celulares_usuario_idx ON celulares(usuario_id);
CREATE TABLE IF NOT EXISTS sesiones (
  token_hash char(64) PRIMARY KEY,
  usuario_id integer NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vence timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS restablecimientos (
  token_hash char(64) PRIMARY KEY,
  usuario_id integer UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  vence timestamptz NOT NULL
);

-- Ficha oficial del ejercicio 11. Agregar columnas sin perder registros anteriores.
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS imei varchar(15) CHECK (imei ~ '^[0-9]{15}$');
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS pulgadas numeric(7,2);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS megapixeles numeric(7,2);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS ram numeric(7,2);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS velocidad_cpu numeric(7,2);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS almacenamiento_secundario integer;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS camaras integer;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS cantidad_sim integer;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS sistema_operativo varchar(100);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS operador varchar(100);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS tecnologia_banda varchar(100);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS marca_cpu varchar(100);
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS wifi boolean;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS bluetooth boolean;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS nfc boolean;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS huella boolean;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS ir boolean;
ALTER TABLE celulares ADD COLUMN IF NOT EXISTS resiste_agua boolean;
CREATE UNIQUE INDEX IF NOT EXISTS celulares_imei_usuario_idx ON celulares(usuario_id, imei) WHERE imei IS NOT NULL;
