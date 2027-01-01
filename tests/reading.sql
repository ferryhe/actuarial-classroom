-- Synthetic data for an empty, disposable PostgreSQL database.
BEGIN;
CREATE SCHEMA life_reading;
CREATE TABLE life_reading.documents (id bigint PRIMARY KEY, metadata jsonb NOT NULL, active boolean NOT NULL);
CREATE TABLE life_reading.passages (
    doc bigint REFERENCES life_reading.documents, seq integer, kind text, heading text, page integer, body text,
    terms tsvector GENERATED ALWAYS AS (to_tsvector('simple', body)) STORED,
    PRIMARY KEY (doc, seq)
);
INSERT INTO life_reading.documents
SELECT id, jsonb_build_object(
    'id', id, 'title', '示例生命表 ' || id, 'english', 'Life table', 'url', 'https://example.org/' || id,
    'chapterTitle', '生存模型', 'summary', '示例死亡率', 'keywords', ARRAY['死亡率'],
    'englishKeywords', ARRAY['mortality'], 'concepts', ARRAY['生命表'], 'category', 'Life',
    'position', 'Table', 'guide', '比较死亡率', 'chapter', 1, 'chapters', ARRAY[1,4],
    'tags', ARRAY['Life'], 'kind', '文章', 'source', 'example.org', 'level', '首读', 'group', id
), id <> 8 FROM (VALUES (7), (8), (9)) AS docs(id);
INSERT INTO life_reading.passages (doc, seq, kind, heading, page, body) VALUES
    (7, 1, 'table', '男性死亡率', 2, E'age | qx\n40 | 0.001\n80 | 0.05'),
    (9, 1, 'markdown', '术语', 3, 'Mortality rate');
COMMIT;
