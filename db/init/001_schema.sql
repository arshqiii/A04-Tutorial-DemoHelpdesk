CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS tickets (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  reporter_name VARCHAR(100) NOT NULL,
  priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  department_id INTEGER NOT NULL REFERENCES departments(id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO departments (name)
VALUES
  ('Academic Services'),
  ('Facilities'),
  ('IT Support')
ON CONFLICT (name) DO NOTHING;

INSERT INTO tickets (title, description, reporter_name, priority, status, department_id)
SELECT
  'Projector in Room A203 is blurry',
  'The image is dim and difficult to read during class.',
  'Nadia',
  'high',
  'open',
  d.id
FROM departments d
WHERE d.name = 'Facilities'
  AND NOT EXISTS (
    SELECT 1 FROM tickets WHERE title = 'Projector in Room A203 is blurry'
  );

INSERT INTO tickets (title, description, reporter_name, priority, status, department_id)
SELECT
  'Campus Wi-Fi keeps disconnecting',
  'Connection drops every 10-15 minutes in the library area.',
  'Rafi',
  'medium',
  'in_progress',
  d.id
FROM departments d
WHERE d.name = 'IT Support'
  AND NOT EXISTS (
    SELECT 1 FROM tickets WHERE title = 'Campus Wi-Fi keeps disconnecting'
  );

INSERT INTO tickets (title, description, reporter_name, priority, status, department_id)
SELECT
  'Student letter request still pending',
  'Requested a signed letter three days ago and it is still not ready.',
  'Salsa',
  'low',
  'resolved',
  d.id
FROM departments d
WHERE d.name = 'Academic Services'
  AND NOT EXISTS (
    SELECT 1 FROM tickets WHERE title = 'Student letter request still pending'
  );
