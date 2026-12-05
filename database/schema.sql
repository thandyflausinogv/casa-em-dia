CREATE TABLE IF NOT EXISTS usuarios (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS perfis (
  id_perfil BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  nome VARCHAR(100) NOT NULL,
  perfil ENUM('usuario', 'admin') NOT NULL DEFAULT 'usuario',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS profissionais (
  id_profissional BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  telefone VARCHAR(30) NOT NULL,
  especialidade VARCHAR(80) NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS servicos (
  id_servico BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  descricao VARCHAR(500) NOT NULL,
  preco_base DECIMAL(10,2) NOT NULL CHECK (preco_base >= 0),
  duracao_estimada SMALLINT UNSIGNED NOT NULL CHECK (duracao_estimada BETWEEN 15 AND 480),
  ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS profissional_servicos (
  id_profissional BIGINT UNSIGNED NOT NULL,
  id_servico BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id_profissional, id_servico),
  FOREIGN KEY (id_profissional) REFERENCES profissionais(id_profissional) ON DELETE CASCADE,
  FOREIGN KEY (id_servico) REFERENCES servicos(id_servico) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS agendamentos (
  id_agendamento BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_profissional BIGINT UNSIGNED NOT NULL,
  id_servico BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  data_agendamento DATE NOT NULL,
  horario TIME NOT NULL,
  duracao_minutos SMALLINT UNSIGNED NOT NULL,
  status ENUM('pendente', 'confirmado', 'concluido', 'cancelado') NOT NULL DEFAULT 'pendente',
  INDEX (id_profissional, data_agendamento),
  INDEX (user_id, data_agendamento),
  UNIQUE (id_agendamento, user_id),
  FOREIGN KEY (id_profissional) REFERENCES profissionais(id_profissional),
  FOREIGN KEY (id_servico) REFERENCES servicos(id_servico),
  FOREIGN KEY (user_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS avaliacoes (
  id_avaliacao BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_agendamento BIGINT UNSIGNED NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  nota TINYINT UNSIGNED NOT NULL CHECK (nota BETWEEN 1 AND 5),
  comentario VARCHAR(500) NOT NULL DEFAULT '',
  FOREIGN KEY (id_agendamento, user_id) REFERENCES agendamentos(id_agendamento, user_id)
) ENGINE=InnoDB;
