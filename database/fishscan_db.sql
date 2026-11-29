-- ============================================================================
--  FishScan — database schema
--  MySQL / MariaDB (XAMPP)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS fishscan_db
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE fishscan_db;


DROP TABLE IF EXISTS scan_history;
DROP TABLE IF EXISTS species;

CREATE TABLE species (
  id             TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  class_index    TINYINT UNSIGNED NOT NULL COMMENT '0-9, order in labels.txt',
  local_name     VARCHAR(60)  NOT NULL COMMENT 'as written in labels.txt',
  english_name   VARCHAR(80)  NOT NULL,
  scientific_name VARCHAR(100) NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_species_class_index (class_index)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO species (class_index, local_name, english_name, scientific_name) VALUES
  (0, 'Bangus',         'Milkfish',                  'Chanos chanos'),
  (1, 'Dalagang bukid', 'Redbelly yellowtail fusilier','Caesio cuning'),
  (2, 'Budboron',       'Shortfin scad',              'Decapterus macrosoma'),
  (3, 'Pakol',          'Yellowmargin triggerfish',   'Pseudobalistes flavimarginatus'),
  (4, 'Tulay',          'Yellowstripe scad',          'Selaroides leptolepis'),
  (5, 'Bilong-bilong',  'Moonfish',                   'Mene maculata'),
  (6, 'Barilis',        'Yellowfin tuna',             'Thunnus albacares'),
  (7, 'Tulingan',       'Mackerel tuna',              'Euthynnus affinis'),
  (8, 'Hiwas',          'Moonfish',                   'Mene maculata'),
  (9, 'Tilapia',        'Nile tilapia',               'Oreochromis niloticus');

CREATE TABLE scan_history (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  species_id      TINYINT UNSIGNED NOT NULL,
  confidence      DECIMAL(5,2) NOT NULL COMMENT 'model confidence in percent 0.00-100.00',
  top_predictions JSON NULL COMMENT 'runner-up predictions, [{"index":0,"probability":0.87}]',
  image_file      VARCHAR(160) NULL COMMENT 'file name inside api/uploads/',
  note            VARCHAR(255) NULL COMMENT 'user note / correction',
  status          ENUM('active','archived') NOT NULL DEFAULT 'active',
  archived_at     DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_status_created (status, created_at),
  KEY idx_species (species_id),
  CONSTRAINT fk_scan_history_species
    FOREIGN KEY (species_id) REFERENCES species (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample rows so the History screen has something to show right away.
INSERT INTO scan_history (species_id, confidence, top_predictions, image_file, note, status, archived_at, created_at, updated_at) VALUES
  (10, 96.40, '[{"index":4,"probability":0.021},{"index":2,"probability":0.010}]', NULL,
   'Sample record - delete me', 'active', NULL,
   NOW() - INTERVAL 10 MINUTE, NOW() - INTERVAL 10 MINUTE),
  (1,  88.10, '[{"index":6,"probability":0.055},{"index":7,"probability":0.031}]', NULL,
   'Sample record - delete me', 'active', NULL,
   NOW() - INTERVAL 2 HOUR, NOW() - INTERVAL 2 HOUR),
  (6,  73.25, '[{"index":7,"probability":0.200},{"index":2,"probability":0.040}]', NULL,
   'Sample archived record', 'archived', NOW() - INTERVAL 1 DAY,
   NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY);
