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
